export const GiB = 1024 ** 3;
export const GB = 1000 ** 3;
function checked(key, value, min, max, integer = false) {
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    throw new RangeError(key + ' must be ' + (integer ? 'a whole number' : 'a number') + ' from ' + min + ' to ' + max + '.');
  }
  return value;
}
export function estimate(x) {
  let weights;
  if (x.mode === 'actual') {
    const weightGiB = checked('Weight files (GiB)', x.weightGiB, .01, 20000);
    weights = weightGiB * GiB;
  } else if (x.mode === 'approx') {
    const totalB = checked('Total parameters (billions)', x.totalB, .01, 10000);
    const bits = checked('Effective weight bits per parameter', x.bits, .1, 64);
    weights = totalB * GB * bits / 8;
  } else {
    throw new RangeError('Choose a weight input method.');
  }
  const layers = checked('Attention layers', x.layers, 1, 1024, true);
  const kvHeads = checked('KV heads', x.kvHeads, 1, 1024, true);
  const headDim = checked('Head dimension', x.headDim, 1, 16384, true);
  const tokens = checked('Tokens per sequence', x.tokens, 1, 16_777_216, true);
  const sequences = checked('Concurrent sequences', x.sequences, 1, 4096, true);
  if (![2, 4].includes(x.keyBytes) || ![2, 4].includes(x.valueBytes)) {
    throw new RangeError('Choose a supported storage size for both K and V.');
  }
  const extra = checked('Extra VRAM allowance (GiB)', x.extraGiB, 0, 20000) * GiB;
  const budget = checked('VRAM budget (GiB)', x.budgetGiB, .01, 20000) * GiB;
  const kv = layers * kvHeads * headDim * tokens * sequences * (x.keyBytes + x.valueBytes);
  const total = weights + kv + extra;
  return {weights, kv, extra, total, budget, margin: budget - total};
}
