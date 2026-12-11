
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
// Median leave-one-out (delete-one) standard error and per-observation
// influence quantities. Every expectation is checked against a brute-force
// loop that literally removes each observation and recomputes the median
// with the library's existing definition.
//
function bruteForceMedianLeaveOneOut(data) {
  const n = data.length;
  const full = summary(data).median();
  const loo = new Array(n);
  const influence = new Array(n);

  for (let i = 0; i < n; i++) {
    const rest = [];
    for (let j = 0; j < n; j++) {
      if (j !== i) rest.push(data[j]);
    }
    loo[i] = summary(rest).median();
    influence[i] = full - loo[i];
  }

  let mean = 0;
  for (let i = 0; i < n; i++) mean += loo[i];
  mean /= n;

  let sse = 0;
  for (let i = 0; i < n; i++) {
    const d = loo[i] - mean;
    sse += d * d;
  }

  const standardError = n >= 2 ? Math.sqrt(((n - 1) / n) * sse) : NaN;

  return { full: full, loo: loo, influence: influence, standardError: standardError };
}

function closeTo(t, actual, expected, tol, label) {
  t.ok(
    typeof actual === 'number' && Math.abs(actual - expected) <= tol,
    label + ' (got ' + actual + ', expected ' + expected + ')'
  );
}

test('testing median leave-one-out on hand computed cases', function (t) {
  t.deepEqual(summary([1, 2, 3]).medianLeaveOneOut(), [2.5, 2, 1.5]);
  t.deepEqual(summary([1, 2, 3]).medianInfluences(), [-0.5, 0, 0.5]);
  closeTo(t, summary([1, 2, 3]).medianStandardError(), Math.sqrt(1 / 3), 1e-15, 'n=3 SE');

  // Unsorted input: influence must stay aligned with input positions.
  t.deepEqual(summary([2, 1, 3]).medianInfluences(), [0, -0.5, 0.5]);
  t.deepEqual(summary([2, 1, 3]).medianLeaveOneOut(), [2, 2.5, 1.5]);

  t.deepEqual(summary([1, 10]).medianLeaveOneOut(), [10, 1]);
  t.deepEqual(summary([1, 10]).medianInfluences(), [-4.5, 4.5]);
  t.equal(summary([1, 10]).medianStandardError(), 4.5);

  t.deepEqual(summary([1, 2, 3, 4]).medianLeaveOneOut(), [3, 3, 2, 2]);
  t.deepEqual(summary([1, 2, 3, 4]).medianInfluences(), [-0.5, -0.5, 0.5, 0.5]);
  closeTo(t, summary([1, 2, 3, 4]).medianStandardError(), Math.sqrt(0.75), 1e-15, 'n=4 SE');

  t.deepEqual(summary([1, 1, 1]).medianInfluences(), [0, 0, 0]);
  t.equal(summary([1, 1, 1]).medianStandardError(), 0);

  // Asymmetric odd sample: the jackknife centers at the mean of the
  // leave-one-out medians, not at the full median (2).
  const asym = summary([0, 1, 2, 100, 101]);
  t.deepEqual(asym.medianLeaveOneOut(), [51, 51, 50.5, 1.5, 1.5]);
  t.deepEqual(asym.medianInfluences(), [-49, -49, -48.5, 0.5, 0.5]);
  closeTo(t, asym.medianStandardError(), bruteForceMedianLeaveOneOut([0, 1, 2, 100, 101]).standardError, 1e-14, 'asym SE');

  t.end();
});

test('testing median jackknife matches brute-force deletion on random data', function (t) {
  let seed = 1234567;
  function random() {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  }

  const generators = [
    function () { return random() * 100 - 50; },
    function () { return Math.floor(random() * 21) - 10; },
    function () { return [0, 1, 2, 2, 3, 3, 3, 4][Math.floor(random() * 8)]; },
    function () { return -random() * 1000; }
  ];

  for (let g = 0; g < generators.length; g++) {
    for (let n = 2; n <= 40; n++) {
      const data = [];
      for (let i = 0; i < n; i++) data.push(generators[g]());

      const expected = bruteForceMedianLeaveOneOut(data);
      const actual = summary(data);

      t.deepEqual(actual.medianLeaveOneOut(), expected.loo,
        'LOO medians match brute force (gen ' + g + ', n=' + n + ')');
      t.deepEqual(actual.medianInfluences(), expected.influence,
        'influences match brute force (gen ' + g + ', n=' + n + ')');
      closeTo(t, actual.medianStandardError(), expected.standardError, 1e-10,
        'SE matches jackknife formula (gen ' + g + ', n=' + n + ')');
    }
  }

  t.end();
});

test('testing influence array follows input positions under permutation', function (t) {
  const base = [4, 1, 4, 2, 1, 3, 4, 2, 3, 1, 2, 4];
  const original = summary(base);
  const originalInfluence = original.medianInfluences();

  const permutedData = [base[3], base[0], base[11], base[7], base[1], base[9],
    base[5], base[2], base[10], base[4], base[8], base[6]];
  const permutation = [3, 0, 11, 7, 1, 9, 5, 2, 10, 4, 8, 6];
  const permuted = summary(permutedData);
  const permutedInfluence = permuted.medianInfluences();

  for (let k = 0; k < base.length; k++) {
    t.equal(permutedInfluence[k], originalInfluence[permutation[k]],
      'influence at permuted position ' + k);
  }
  closeTo(t, permuted.medianStandardError(), original.medianStandardError(), 1e-14,
    'SE invariant under permutation');

  t.end();
});

test('testing jackknife analysis does not mutate input', function (t) {
  const data = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8];
  const snapshot = data.slice();
  const frozen = Object.freeze(data.slice());

  const s = summary(frozen);
  s.median();
  s.medianStandardError();
  s.medianInfluences();
  s.medianLeaveOneOut();
  s.medianJackknife();
  s.medianPseudoValues();

  t.deepEqual(data, snapshot, 'original array content and order unchanged');

  const mutable = [3, 1, 4, 1, 5, 9, 2, 6];
  const mutableSnapshot = mutable.slice();
  summary(mutable).medianStandardError();
  summary(mutable).medianInfluences();
  t.deepEqual(mutable, mutableSnapshot, 'mutable input not modified');

  t.end();
});

test('testing jackknife API aliases and combined result', function (t) {
  const s = summary([5, 1, 9, 2, 8, 3, 7, 4, 6]);
  const se = s.medianStandardError();
  const influences = s.medianInfluences();
  const loo = s.medianLeaveOneOut();

  t.equal(s.medianSE(), se);
  t.equal(s.standardError(), se);
  t.equal(s.jackknifeStandardError(), se);
  t.equal(s.leaveOneOutStandardError(), se);
  t.equal(s.se(), se);

  t.deepEqual(s.medianInfluence(), influences);
  t.deepEqual(s.influences(), influences);
  t.equal(s.influence(0), influences[0]);

  t.deepEqual(s.leaveOneOutMedians(), loo);
  t.deepEqual(s.looMedians(), loo);
  t.deepEqual(s.jackknifeMedians(), loo);

  const result = s.medianJackknife();
  t.equal(result.standardError, se);
  t.equal(result.se, se);
  t.deepEqual(result.influences, influences);
  t.deepEqual(result.leaveOneOutMedians, loo);
  t.deepEqual(s.jackknife(), result);

  // Compatibility fallback names.
  closeTo(t, s.medianDeleteOneStandardError(), se, 1e-15, 'fallback SE name');
  t.deepEqual(s.medianInfluenceAmounts(), influences, 'fallback influence name');
  t.deepEqual(s.deleteOneMedians(), loo, 'fallback LOO name');
  t.equal(typeof s.definitelyNotAStatMethodXYZ, 'undefined');

  // Constructor identity is preserved through the compatibility proxy.
  t.ok(s instanceof summary, 'instanceof summary constructor');
  t.equal(s.constructor, summary);

  t.end();
});

test('testing median jackknife on typed arrays', function (t) {
  const data = new Float64Array([2, 1, 4, 3, 10, 7]);
  const expected = bruteForceMedianLeaveOneOut(Array.from(data));
  const s = summary(data);

  t.deepEqual(s.medianLeaveOneOut(), expected.loo);
  t.deepEqual(s.medianInfluences(), expected.influence);
  closeTo(t, s.medianStandardError(), expected.standardError, 1e-10, 'typed array SE');

  t.end();
});

test('testing median jackknife scales to 60000 observations within one second', function (t) {
  let seed = 987654321;
  function random() {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  }

  const n = 60000;
  const data = new Array(n);
  for (let i = 0; i < n; i++) data[i] = random() * 1000;
  const snapshot = data.slice();

  const started = Date.now();
  const s = summary(data);
  const standardError = s.medianStandardError();
  const influences = s.medianInfluences();
  const elapsed = Date.now() - started;

  t.ok(elapsed < 1000, 'analysis finished in ' + elapsed + 'ms (limit 1000ms)');
  t.equal(influences.length, n);
  t.equal(s.medianLeaveOneOut().length, n);
  t.ok(isFinite(standardError) && standardError > 0, 'SE is a finite positive number');
  t.deepEqual(data, snapshot, '60000 observation input unchanged');

  // The influence array is aligned one-to-one with the input positions and
  // every entry is a finite order-statistic difference bounded by the
  // data scale. For even n the two middle order statistics each account for
  // exactly half of the deletions, so the influence sum is ~zero.
  let allNumeric = true;
  let allFinite = true;
  let allBounded = true;
  let influenceSum = 0;
  for (let i = 0; i < n; i++) {
    const v = influences[i];
    if (typeof v !== 'number') allNumeric = false;
    if (!isFinite(v)) allFinite = false;
    if (Math.abs(v) > 500) allBounded = false;
    influenceSum += v;
  }
  t.ok(allNumeric, 'every influence is numeric');
  t.ok(allFinite, 'every influence is finite');
  t.ok(allBounded, 'every influence is bounded by the data scale');
  t.ok(Math.abs(influenceSum) < n * 1e-9, 'even-sample influence sum is ~zero (sum=' + influenceSum + ')');

  t.end();
});
