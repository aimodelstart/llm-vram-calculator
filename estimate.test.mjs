import test from 'node:test';
import assert from 'node:assert/strict';
import {estimate, GiB} from './estimate.mjs';
const defaults = {mode:'approx',totalB:8,bits:4.5,layers:32,kvHeads:8,headDim:128,tokens:8192,sequences:1,keyBytes:2,valueBytes:2,extraGiB:1.5,budgetGiB:8};
test('default numbers in exact bytes', () => {
  const r = estimate(defaults);
  assert.equal(r.weights, 4_500_000_000);
  assert.equal(r.kv, GiB);
  assert.equal(r.extra, 1.5 * GiB);
  assert.equal(r.total, 4_500_000_000 + 2.5 * GiB);
  assert.equal(r.margin, 8 * GiB - r.total);
});
test('context, simultaneous requests and asymmetric cache sizes', () => {
  assert.equal(estimate({...defaults,tokens:4096,sequences:4}).kv, 2 * GiB);
  assert.equal(estimate({...defaults,keyBytes:4}).kv, 1.5 * GiB);
});
test('known weights do not need parameters or bits', () => {
  const r = estimate({...defaults,mode:'actual',weightGiB:7,totalB:NaN,bits:NaN,extraGiB:0});
  assert.equal(r.weights, 7 * GiB);
  assert.equal(r.margin, 0);
});
test('known excess', () => assert.equal(estimate({...defaults,mode:'actual',weightGiB:7}).margin, -1.5 * GiB));
test('reject invalid and out-of-domain data', () => {
  for(const [k,v] of Object.entries({mode:'other',totalB:Infinity,bits:0,layers:0,kvHeads:1.5,headDim:-1,tokens:17_000_000,sequences:0,keyBytes:1,valueBytes:NaN,extraGiB:-1,budgetGiB:0})){
    assert.throws(() => estimate({...defaults,[k]:v}), RangeError, k);
  }
  assert.throws(() => estimate({...defaults,mode:'actual',weightGiB:20001}), RangeError);
});
