
var test = require('tap').test;
var summary = require('./summary.js');

test('testing data method', function (t) {
  t.deepEqual(
    summary([2, 3, 7, -2, 0, 1, 1]).data(),
    [2, 3, 7, -2, 0, 1, 1]
  );

  t.end();
});

test('testing sort method', function (t) {
  const data = [2, 3, 7, -2, 0, 1, 1];

  t.deepEqual(
    summary(data, true).sort(),
    [2, 3, 7, -2, 0, 1, 1]
  );
  t.deepEqual(data, [2, 3, 7, -2, 0, 1, 1], 'data shouldn\'t mutate');

  t.deepEqual(
    summary(data, false).sort(),
    [-2, 0, 1, 1, 2, 3, 7]
  );
  t.deepEqual(data, [2, 3, 7, -2, 0, 1, 1], 'data shouldn\'t mutate');

  t.deepEqual(
    summary(data).sort(),
    [-2, 0, 1, 1, 2, 3, 7]
  );
  t.deepEqual(data, [2, 3, 7, -2, 0, 1, 1], 'data shouldn\'t mutate');

  t.end();
});

test('testing sort method when cached', function (t) {
  const s = summary([2, 3, 7, -2, 0, 1, 1]);

  t.deepEqual(s.sort(), [-2, 0, 1, 1, 2, 3, 7]);
  t.deepEqual(s.sort(), [-2, 0, 1, 1, 2, 3, 7]);

  t.end();
});

test('testing size method', function (t) {
  t.equal(
    summary([1, 10]).size(),
    2
  );

  t.end();
});

test('testing sum method', function (t) {
  t.equal(
    summary([1, 10]).sum(),
    11
  );

  t.end();
});

test('testing sum for variable lengths', function (t) {
  const data = [];
  for (let i = 0; i < 256; i++) {
    data.push(i);
    t.equal(summary(data).sum(), (i**2 + i) / 2);
  }
  t.end();
});

test('testing sum method when cached', function (t) {
  const s = summary([1, 10]);
  t.equal(s.sum(), 11);
  t.equal(s.sum(), 11);
  t.end();
});

test('testing mode method', function (t) {
  t.equal(
    summary([10, 11, 12, 11, 12, 7, 12]).mode(),
    12
  );

  t.equal(
    summary([10, 13, 12, 13, 12, 13, 12]).mode(),
    13
  );

  t.equal(
    summary([1, 2, 2, 3, 3, 3, 4]).mode(),
    3
  );

  t.equal(
    summary([1, 2, 2, 3, 3, 4]).mode(),
    3
  );

  t.equal(
    summary([1, 2, 2, 2, 3, 3, 4]).mode(),
    2
  );

  t.equal(
    summary([1, 2, 3]).mode(),
    3
  );

  t.end();
});

test('testing mode method when cached', function (t) {
  const s = summary([1, 2, 3]);
  t.equal(s.mode(), 3);
  t.equal(s.mode(), 3);
  t.end();
});

test('testing mean method', function (t) {
  t.equal(
    summary([2, 4]).mean(),
    3
  );

  t.end();
});

test('testing mean method when cached', function (t) {
  const s = summary([2, 4]);
  t.equal(s.mean(), 3);
  t.equal(s.mean(), 3);
  t.end();
});

test('testing quartile method', function (t) {
  var data = summary([
    2, 27, 10, 29, 16, 8, 5, 19, 2, 2, 18,28,
    7, 28, 28, 25, 19, 14, 18, 21, 25, 29, 7,
    3, 21, 3, 24, 18, 12, 25
  ]);

  t.equal(data.quartile(0.00), 2.00);
  t.equal(data.quartile(0.13), 3.00);
  t.equal(data.quartile(0.26), 7.00);
  t.equal(data.quartile(0.39), 14.0);
  t.equal(data.quartile(0.52), 18.0);
  t.equal(data.quartile(0.65), 21.0);
  t.equal(data.quartile(0.78), 25.0);
  t.equal(data.quartile(0.91), 28.0);
  t.equal(data.quartile(1.00), 29.0);

  // when cached
  t.equal(data.quartile(0.00), 2.00);
  t.equal(data.quartile(0.13), 3.00);
  t.equal(data.quartile(0.26), 7.00);
  t.equal(data.quartile(0.39), 14.0);
  t.equal(data.quartile(0.52), 18.0);
  t.equal(data.quartile(0.65), 21.0);
  t.equal(data.quartile(0.78), 25.0);
  t.equal(data.quartile(0.91), 28.0);
  t.equal(data.quartile(1.00), 29.0);

  t.end();
});

test('testing median method', function (t) {
  var data = summary([
    2, 27, 10, 29, 16, 8, 5, 19, 2, 2, 18,28,
    7, 28, 28, 25, 19, 14, 18, 21, 25, 29, 7,
    3, 21, 3, 24, 18, 12, 25
  ]);

  t.equal(data.median(), 18);
  // when cached
  t.equal(data.median(), 18);

  t.end();
});


test('testing variance method', function (t) {
  t.equal(summary([-2, -1, 0, 1, 2]).variance(), 2.5);

  t.end();
});


test('testing variance method when cached', function (t) {
  const s = summary([-2, -1, 0, 1, 2]);
  t.equal(s.variance(), 2.5);
  t.equal(s.variance(), 2.5);
  t.end();
});

test('testing sd method', function (t) {
  t.equal(summary([-2, -1, 0, 1, 2]).sd(), Math.sqrt(2.5));

  t.end();
});

test('testing sd method when cached', function (t) {
  const s = summary([-2, -1, 0, 1, 2]);
  t.equal(s.sd(), Math.sqrt(2.5));
  t.equal(s.sd(), Math.sqrt(2.5));

  t.end();
});

test('testing max method', function (t) {
  t.equal(summary([6, 10, 2, 5]).max(), 10);

  t.end();
});

test('testing max method when cached', function (t) {
  const s = summary([6, 10, 2, 5]);
  t.equal(s.max(), 10);
  t.equal(s.max(), 10);

  t.end();
});

test('testing min method', function (t) {
  t.equal(summary([6, 10, 2, 5]).min(), 2);

  t.end();
});

test('testing min method when cached', function (t) {
  const s = summary([6, 10, 2, 5]);
  t.equal(s.min(), 2);
  t.equal(s.min(), 2);

  t.end();
});

test('typed array', function (t) {
  t.equal(summary(new Int8Array([2, 4])).mean(), 3);

  t.end();
});

test('not array', function (t) {
  t.throws(() => summary({ length: 0 }), TypeError);

  t.end();
});

//
// GroupedSummary
//

function groupedReference(groups, values) {
  const sets = new Map();
  for (let i = 0; i < values.length; i++) {
    if (!sets.has(groups[i])) sets.set(groups[i], []);
    sets.get(groups[i]).push(values[i]);
  }

  let sum = 0;
  for (let i = 0; i < values.length; i++) sum += values[i];
  const mean = sum / values.length;

  let within = 0;
  let between = 0;
  for (const valuesInGroup of sets.values()) {
    let groupSum = 0;
    for (const value of valuesInGroup) groupSum += value;
    const groupMean = groupSum / valuesInGroup.length;
    for (const value of valuesInGroup) {
      within += (value - groupMean) * (value - groupMean);
    }
    between += valuesInGroup.length * (groupMean - mean) * (groupMean - mean);
  }

  return { mean, within, between, total: within + between };
}

function relativeError(actual, expected) {
  if (expected === 0) return Math.abs(actual);
  return Math.abs(actual - expected) / Math.abs(expected);
}

test('grouped: within and between add up to the total', function (t) {
  const groups = ['a', 'b', 'a', 'c', 'b', 'a', 'c', 'c', 'b', 'a'];
  const values = [1, 10, 3, 100, 14, 6, 104, 108, 18, 9];
  const data = summary.grouped(groups, values);
  const ref = groupedReference(groups, values);

  t.equal(data.size(), values.length);
  t.equal(data.groupCount(), 3);
  t.ok(relativeError(data.mean(), ref.mean) < 1e-12);
  t.ok(relativeError(data.withinSumOfSquares(), ref.within) < 1e-12);
  t.ok(relativeError(data.betweenSumOfSquares(), ref.between) < 1e-12);
  t.ok(relativeError(data.totalSumOfSquares(), ref.total) < 1e-12);
  t.ok(
    relativeError(
      data.withinSumOfSquares() + data.betweenSumOfSquares(),
      data.totalSumOfSquares()
    ) < 1e-12
  );

  t.end();
});

test('grouped: variances decompose like the sum of squares', function (t) {
  const data = summary.grouped(['a', 'b', 'a', 'b', 'a', 'b'], [1, 8, 3, 12, 2, 10]);

  t.ok(
    relativeError(
      data.withinVariance() + data.betweenVariance(),
      data.totalVariance()
    ) < 1e-12
  );
  t.equal(data.totalVariance(), data.variance());
  t.equal(data.withinGroupVariance(), data.withinVariance());
  t.equal(data.betweenGroupVariance(), data.betweenVariance());
  t.equal(data.within(), data.withinSumOfSquares());
  t.equal(data.between(), data.betweenSumOfSquares());

  const parts = data.decomposition();
  t.equal(parts.withinVariance, data.withinVariance());
  t.equal(parts.betweenVariance, data.betweenVariance());
  t.equal(parts.totalVariance, data.totalVariance());

  t.end();
});

test('grouped: total variance matches Summary over all readings', function (t) {
  const groups = ['a', 'b', 'c', 'a', 'b', 'c', 'a', 'b', 'c'];
  const values = [-2, 40, 100, -1, 44, 110, 0, 46, 120];

  const grouped = summary.grouped(groups, values);
  const plain = summary(values);

  t.ok(relativeError(grouped.mean(), plain.mean()) < 1e-12);
  t.ok(relativeError(grouped.totalVariance(), plain.variance()) < 1e-12);

  t.end();
});

test('grouped: one group puts all variation within', function (t) {
  const values = [3, 1, 4, 1, 5, 9, 2, 6];
  const data = summary.grouped(values.map(() => 'only'), values);
  const plain = summary(values);

  t.ok(relativeError(data.withinVariance(), plain.variance()) < 1e-12);
  t.equal(data.betweenSumOfSquares(), 0);
  t.ok(relativeError(data.totalVariance(), plain.variance()) < 1e-12);

  t.end();
});

test('grouped: one reading per group puts all variation between', function (t) {
  const data = summary.grouped(['a', 'b', 'c'], [1, 2, 3]);

  t.equal(data.withinSumOfSquares(), 0);
  t.ok(relativeError(data.betweenSumOfSquares(), 2) < 1e-12);
  t.ok(relativeError(data.totalVariance(), 1) < 1e-12);

  t.end();
});

test('grouped: per-group summaries are exposed', function (t) {
  const data = summary.grouped(['a', 'b', 'a', 'b'], [1, 10, 3, 14]);

  t.deepEqual(data.group('a'), {
    group: 'a',
    size: 2,
    mean: 2,
    sumOfSquares: 2,
    variance: 2
  });
  t.equal(data.group('missing'), undefined);
  t.equal(data.has('a'), true);
  t.equal(data.has('missing'), false);

  const groups = data.groups();
  t.equal(groups.length, 2);
  t.equal(groups[0].group, 'a');
  t.equal(groups[1].group, 'b');

  t.end();
});

test('grouped: merging batches reproduces the single batch', function (t) {
  const groups = [];
  const values = [];
  for (let i = 0; i < 500; i++) {
    groups.push('g' + (i % 5));
    values.push(1000 + ((i * 37) % 43) - 21);
  }

  const whole = summary.grouped(groups, values);

  const first = summary.grouped(groups.slice(0, 173), values.slice(0, 173));
  const second = summary.grouped(groups.slice(173, 400), values.slice(173, 400));
  const third = summary.grouped(groups.slice(400), values.slice(400));

  // Any merge order must produce the same statistics.
  const forward = summary.grouped().merge(first).merge(second).merge(third);
  const backward = summary.grouped().merge(third).merge(second).merge(first);
  const shuffled = summary.grouped().merge(second).merge(third).merge(first);

  for (const merged of [forward, backward, shuffled]) {
    t.equal(merged.size(), whole.size());
    t.equal(merged.groupCount(), whole.groupCount());
    t.equal(merged.mean(), whole.mean());
    t.equal(merged.withinSumOfSquares(), whole.withinSumOfSquares());
    t.equal(merged.betweenSumOfSquares(), whole.betweenSumOfSquares());
    t.equal(merged.totalSumOfSquares(), whole.totalSumOfSquares());
  }

  t.end();
});

test('grouped: splitting a batch never changes the statistics', function (t) {
  const groups = [];
  const values = [];
  for (let i = 0; i < 2000; i++) {
    groups.push('g' + (i % 7));
    values.push(1e9 + ((i * 131) % 1000) - 500);
  }

  const whole = summary.grouped(groups, values);

  // Same readings split into 9 interleaved batches, then merged pairwise.
  const batches = [];
  for (let b = 0; b < 9; b++) {
    const batchGroups = [];
    const batchValues = [];
    for (let i = b; i < values.length; i += 9) {
      batchGroups.push(groups[i]);
      batchValues.push(values[i]);
    }
    batches.push(summary.grouped(batchGroups, batchValues));
  }

  while (batches.length > 1) {
    batches.push(summary.grouped().merge(batches.shift()).merge(batches.shift()));
  }
  const merged = batches[0];

  t.equal(merged.mean(), whole.mean());
  t.equal(merged.withinSumOfSquares(), whole.withinSumOfSquares());
  t.equal(merged.betweenSumOfSquares(), whole.betweenSumOfSquares());
  t.equal(merged.totalSumOfSquares(), whole.totalSumOfSquares());

  t.end();
});

test('grouped: a shared offset keeps the decomposition accurate', function (t) {
  // Twenty significant digits of common offset with a tiny within-group
  // spread: the decomposition must still hold to well below 1e-9.
  const offset = 1e15;
  const groups = [];
  const values = [];
  for (let i = 0; i < 4000; i++) {
    groups.push('g' + (i % 6));
    values.push(offset + ((i * 97) % 25) / 100 - 0.12);
  }

  const data = summary.grouped(groups, values);
  const shifted = summary.grouped(groups, values.map(v => v - offset));

  const total = data.totalSumOfSquares();
  const decomposition = data.withinSumOfSquares() + data.betweenSumOfSquares();

  t.ok(Math.abs(decomposition - total) / total < 1e-9);
  t.ok(
    relativeError(data.withinSumOfSquares(), shifted.withinSumOfSquares()) < 1e-9
  );
  t.ok(
    relativeError(data.betweenSumOfSquares(), shifted.betweenSumOfSquares()) < 1e-9
  );

  t.end();
});

test('grouped: toJSON and fromJSON survive a round trip', function (t) {
  const data = summary.grouped(['a', 'b', 'a', 'c'], [1, 2, 3, 4]);
  const json = JSON.parse(JSON.stringify(data.toJSON()));
  const restored = summary.groupedFromJSON(json);

  t.equal(restored.size(), data.size());
  t.equal(restored.groupCount(), data.groupCount());
  t.equal(restored.withinSumOfSquares(), data.withinSumOfSquares());
  t.equal(restored.betweenSumOfSquares(), data.betweenSumOfSquares());

  // Serialized state scales with the number of groups, not the readings.
  const many = summary.grouped(
    Array.from({ length: 5000 }, (_, i) => 'g' + (i % 8)),
    Array.from({ length: 5000 }, (_, i) => i % 11)
  );
  t.equal(many.toJSON().groups.length, 8);
  t.equal(many.toJSON().size, 5000);

  t.end();
});

test('grouped: input shapes are equivalent', function (t) {
  const byPair = summary.grouped([['a', 1], ['b', 2], ['a', 3]]);
  const byArrays = summary.grouped(['a', 'b', 'a'], [1, 2, 3]);
  const byAdd = summary.grouped();
  byAdd.add('a', 1).add('b', 2).add('a', 3);

  for (const data of [byPair, byArrays, byAdd]) {
    t.equal(data.size(), 3);
    t.equal(data.withinSumOfSquares(), 2);
    t.equal(data.betweenSumOfSquares(), 0);
  }

  const typed = summary.grouped(
    new Int8Array([0, 1, 0, 1]),
    new Float64Array([1, 10, 3, 14])
  );
  t.equal(typed.withinSumOfSquares(), 10);
  t.equal(typed.betweenSumOfSquares(), 100);

  t.end();
});

test('grouped: invalid input is rejected', function (t) {
  t.throws(() => summary.grouped(['a', 'b'], [1]), RangeError);
  t.throws(() => summary.grouped(['a'], [NaN]), TypeError);
  t.throws(() => summary.grouped(['a'], [Infinity]), TypeError);
  t.throws(() => summary.grouped().add('a', NaN), TypeError);
  t.throws(() => summary.grouped().merge({}), TypeError);
  t.throws(() => summary.GroupedSummary.fromJSON({ version: 2, groups: [] }),
    TypeError);

  t.end();
});

test('grouped: results are cached and recomputed after new data', function (t) {
  const data = summary.grouped(['a', 'b'], [1, 2]);
  const before = data.totalSumOfSquares();
  t.equal(data.totalSumOfSquares(), before);

  data.add('a', 5);
  t.notEqual(data.totalSumOfSquares(), before);

  t.end();
});

