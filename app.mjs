import {estimate, GiB} from './estimate.mjs';
const by = id => document.getElementById(id);
const form = by('planner');
const inputs = ['weightGiB', 'totalB', 'bits', 'layers', 'kvHeads', 'headDim', 'tokens', 'sequences', 'keyBytes', 'valueBytes', 'extraGiB', 'budgetGiB'];
const digits = new Intl.NumberFormat('en', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const unit = bytes => (bytes > 0 && bytes / GiB < .005 ? '<0.01' : digits.format(bytes / GiB)) + ' GiB';

function syncMode() {
  const actual = by('mode').value === 'actual';
  by('actual-fields').hidden = !actual;
  by('approx-fields').hidden = actual;
  by('weightGiB').disabled = !actual;
  by('totalB').disabled = actual;
  by('bits').disabled = actual;
}

function showEstimate() {
  const numeric = Object.fromEntries(inputs.map(id => [id, by(id).value === '' ? NaN : Number(by(id).value)]));
  try {
    const result = estimate({mode: by('mode').value, ...numeric});
    for (const id of ['weights', 'kv', 'extra', 'total', 'budget']) by(id).textContent = unit(result[id]);
    const margin = result.margin;
    by('verdict').textContent = Math.abs(margin) < .005 * GiB
      ? 'At the entered budget to displayed precision. Measure on your runtime.'
      : (margin > 0 ? unit(margin) + ' below' : unit(-margin) + ' above') + ' the entered budget in this estimate. Not a fit guarantee.';
    by('error').hidden = true;
    by('results').hidden = false;
  } catch (e) {
    by('error').textContent = e instanceof RangeError ? e.message : 'Could not calculate the estimate.';
    by('results').hidden = true;
    by('error').hidden = false;
  }
}
by('mode').addEventListener('change', syncMode);
form.addEventListener('input', () => {by('results').hidden = true; by('error').hidden = true;});
form.addEventListener('invalid', () => {by('results').hidden = true;}, true);
form.addEventListener('submit', event => {
  event.preventDefault();
  showEstimate();
});
syncMode();
showEstimate();
