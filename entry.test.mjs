import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
test('serves the entry point, calculates and validates using form defaults', async () => {
  const types = {'/':'text/html','/app.mjs':'text/javascript','/estimate.mjs':'text/javascript','/styles.css':'text/css'};
  const server = createServer(async(req,res) => {
    if(!types[req.url]) {res.writeHead(404).end(); return;}
    const file = req.url === '/' ? '/index.html' : req.url;
    res.writeHead(200, {'content-type':types[req.url]}).end(await readFile(new URL('.'+file, import.meta.url)));
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  try {
    const base = 'http://127.0.0.1:'+server.address().port;
    const page = await fetch(base);
    assert.equal(page.status, 200);
    const html = await page.text();
    const module = html.match(/<script type="module" src="(.*?)"><\/script>/)[1];
    const fetched = await fetch(base+'/'+module);
    assert.equal(fetched.status,200);
    assert.equal((await fetch(base + '/styles.css')).status,200);
    assert.equal((await fetch(base + '/estimate.mjs')).status,200);
    assert.equal(html.match(/href="https:\/\/aimodelstart\.com\//g).length,1);
    const dom = new Map();
    for (const el of html.matchAll(/<([a-z]+)\b[^>]*?\bid="([^"]+)"[^>]*>(?:([^<]*)<\/\1>)?/g)) {
      const [,tag,id] = el;
      const value = el[0].match(/\bvalue="([^"]*)"/)?.[1] ??
        (tag === 'select' ? html.slice(el.index+el[0].length).match(/<option value="([^"]+)"/)?.[1] : '');
      dom.set(id, {value, handlers:{}, addEventListener(event, fn){this.handlers[event] = fn;}});
    }
    globalThis.document = {getElementById:id => {assert.ok(dom.has(id),id);return dom.get(id);}};
    const code = (await fetched.text()).replace("'./estimate.mjs'", JSON.stringify(new URL('./estimate.mjs', import.meta.url).href));
    await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
    assert.equal(dom.get('total').textContent,'6.69 GiB');
    assert.equal(dom.get('kv').textContent,'1.00 GiB');
    assert.equal(dom.get('weightGiB').disabled,true);
    dom.get('mode').value = 'actual';
    dom.get('mode').handlers.change();
    assert.equal(dom.get('bits').disabled,true);
    dom.get('planner').handlers.submit({preventDefault(){}});
    assert.equal(dom.get('total').textContent,'6.70 GiB');
    dom.get('tokens').value = '';
    dom.get('planner').handlers.submit({preventDefault(){}});
    assert.equal(dom.get('error').hidden,false);
    assert.equal(dom.get('results').hidden,true);
  } finally {
    delete globalThis.document;
    await new Promise(resolve => server.close(resolve));
  }
});
