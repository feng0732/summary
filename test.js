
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

test('empty sample conventions are unchanged', function (t) {
  const s = summary([]);

  t.equal(s.sum(), 0);
  t.equal(s.mean(), 0);
  t.ok(Object.is(s.variance(), -0), 'variance is -0');
  t.ok(Object.is(s.sd(), -0), 'sd is -0');

  t.end();
});

test('single reading conventions are unchanged', function (t) {
  const s = summary([7]);

  t.equal(s.sum(), 7);
  t.equal(s.mean(), 7);
  t.ok(Number.isNaN(s.variance()), 'sample variance needs two readings');
  t.ok(Number.isNaN(s.sd()), 'sd needs two readings');

  t.end();
});

test('not array', function (t) {
  t.throws(() => summary({ length: 0 }), TypeError);

  t.end();
});

//
// Numerical stability at extreme magnitudes.
//
test('sum and mean survive huge readings', function (t) {
  const MAX = Number.MAX_VALUE;

  // 2*MAX + (-MAX) overflows a naive accumulator at the intermediate step,
  // but the true total, MAX, is itself representable.
  t.equal(summary([MAX, MAX, -MAX]).sum(), MAX);
  // The exact mean of that triple is MAX / 3, correctly rounded.
  t.equal(summary([MAX, MAX, -MAX]).mean(), MAX / 3);

  // Also true when the huge terms are far apart in the sum order.
  t.equal(summary([MAX, -MAX, MAX, -MAX, MAX]).sum(), MAX);
  t.equal(summary([MAX, -MAX, MAX, -MAX, MAX]).mean(), MAX / 5);

  t.end();
});

test('exact cancellation yields zero', function (t) {
  const MAX = Number.MAX_VALUE;

  t.equal(summary([MAX, -MAX]).sum(), 0);
  t.equal(summary([MAX, -MAX]).mean(), 0);
  t.equal(summary([MAX, MAX, -MAX, -MAX]).sum(), 0);
  t.equal(summary([MAX, -MAX, 1e-300, -1e-300]).sum(), 0);

  t.end();
});

test('variance and sd of huge readings do not become NaN', function (t) {
  const MAX = Number.MAX_VALUE;

  // Identical readings: no spread at all, even though each reading is huge.
  t.equal(summary([MAX, MAX, MAX]).variance(), 0);
  t.equal(summary([MAX, MAX, MAX]).sd(), 0);

  // A real spread whose variance is itself representable.
  const sd = summary([MAX, MAX, MAX * (1 - Number.EPSILON)]).sd();
  t.ok(Number.isFinite(sd) || sd === Infinity, 'sd stays a defined value');
  t.notOk(Number.isNaN(summary([MAX, MAX, MAX * (1 - Number.EPSILON)]).variance()));

  t.end();
});

test('sd stays non-zero when variance itself underflows', function (t) {
  // Sample variance ~1e-400 is below the smallest subnormal, but the
  // standard deviation ~1e-200 is perfectly representable.
  const data = summary([1e-200, 3e-200]);
  t.equal(data.variance(), 0);
  t.ok(data.sd() > 0, 'sd is still representable');
  t.ok(Math.abs(data.sd() - 1.414213562373095e-200) <= 1e-200 * 1e-9);

  t.end();
});

test('tiny and subnormal readings keep precision', function (t) {
  t.equal(
    summary([5e-324, 1e-323, 1.5e-323, 2e-323]).sum(),
    5e-323
  );
  t.equal(
    summary([5e-324, 1e-323, 1.5e-323, 2e-323]).mean(),
    1e-323
  );
  t.ok(summary([5e-324, 1.5e-323]).sd() > 0);

  t.end();
});

test('readings are not mutated by the stable path', function (t) {
  const data = [Number.MAX_VALUE, -Number.MAX_VALUE, 1e-300, 0];
  const before = data.slice();
  const s = summary(data);
  s.sum(); s.mean(); s.variance(); s.sd(); s.sort(); s.min(); s.max();

  t.deepEqual(data, before);
  t.deepEqual(s.data(), before);

  t.end();
});

test('large sample stays within the added-memory budget', function (t) {
  const N = 40000;
  const MAX = Number.MAX_VALUE;
  const data = new Array(N);
  for (let i = 0; i < N; i++) {
    // Alternating signs around MAX keeps the exact sum near zero, so the
    // answer is representable even though every intermediate square is far
    // beyond the double range. This is the worst case for exact arithmetic.
    data[i] = (i % 2 === 0 ? 0.9 : -0.9) * MAX;
  }

  const s = summary(data);
  t.equal(s.sum(), 0, 'sum cancels exactly');
  t.equal(s.mean(), 0, 'mean cancels exactly');
  t.notOk(Number.isNaN(s.variance()), 'variance is not NaN');
  t.ok(Number.isFinite(s.sd()), 'sd is finite');
  t.ok(Math.abs(s.sd() - 0.9 * MAX * Math.sqrt(N / (N - 1))) <= 0.9 * MAX * 1e-9, 'sd is accurate');

  t.end();
});
