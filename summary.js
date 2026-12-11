'use strict';

function isArray(x) {
  return Array.isArray(x) || ArrayBuffer.isView(x) && !(x instanceof DataView);
}

function Summary(data, sorted) {
  if (!(this instanceof Summary)) return new Summary(data, sorted);

  if (!isArray(data)) {
    throw TypeError('data must be an array');
  }

  this._data = data;
  this._sorted = sorted ? data : null;
  this._length = data.length;

  this._cache_sum = null;
  this._cache_mode = null;
  this._cache_mean = null;
  this._cache_quartiles = {};
  this._cache_variance = null;
  this._cache_sd = null;
  this._cache_max = null;
  this._cache_min = null;
}
module.exports = Summary;

//
// Not all values are in lazy calculated since that wouldn't do any good
//
Summary.prototype.data = function() {
  return this._data;
};

Summary.prototype.sort = function() {
  if (this._sorted === null) {
    this._sorted = this._data.slice(0).sort(function (a, b) { return a - b; });
  }

  return this._sorted;
};

Summary.prototype.size = function () {
  return this._length;
};

//
// Always lazy calculated functions
//
Summary.prototype.sum = function () {
  if (this._cache_sum === null) {
    // Numerically stable sum
    // https://en.m.wikipedia.org/wiki/Pairwise_summation
    const partials = [];
    for (let i = 0; i < this._length; i++) {
      partials.push(this._data[i]);
      for (let j = i; j % 2 == 1; j = j >> 1) {
        const p = partials.pop();
        const q = partials.pop();
        partials.push(p + q);
      }
    }

    let total = 0.0;
    for (let i = 0; i < partials.length; i++) {
      total += partials[i];
    }
    this._cache_sum = total;
  }
  return this._cache_sum;
};

Summary.prototype.mode = function () {
  if (this._cache_mode === null) {
    const data = this.sort();

    let modeValue = NaN;
    let modeCount = 0;
    let currValue = data[0];
    let currCount = 1;

    // Count the amount of repeat and update mode variables
    for (let i = 1; i < this._length; i++) {
      if (data[i] === currValue) {
        currCount += 1;
      } else {
        if (currCount >= modeCount) {
          modeCount = currCount;
          modeValue = currValue;
        }

        currValue = data[i];
        currCount = 1;
      }
    }

    // Check the last count
    if (currCount >= modeCount) {
      modeCount = currCount;
      modeValue = currValue;
    }

    this._cache_mode = modeValue;
  }

  return this._cache_mode;
};

Summary.prototype.mean = function () {
  if (this._cache_mean === null) {
    // Numerically stable mean algorithm
    let mean = 0;
    for (let i = 0; i < this._length; i++) {
        mean += (this._data[i] - mean) / (i+1);
    }
    this._cache_mean = mean;
  }

  return this._cache_mean;
};

Summary.prototype.quartile = function (prob) {
  if (!this._cache_quartiles.hasOwnProperty(prob)) {
    const data = this.sort();
    const product = prob * this.size();
    const ceil = Math.ceil(product);

    if (ceil === product) {
      if (ceil === 0) {
        this._cache_quartiles[prob] = data[0];
      } else if (ceil === data.length) {
        this._cache_quartiles[prob] = data[data.length - 1];
      } else {
        this._cache_quartiles[prob] = (data[ceil - 1] + data[ceil]) / 2;
      }
    } else {
      this._cache_quartiles[prob] = data[ceil - 1];
    }
  }

  return this._cache_quartiles[prob];
};

Summary.prototype.median = function () {
  return this.quartile(0.5);
};

Summary.prototype.variance = function () {
  if (this._cache_variance === null) {
    // Numerically stable variance algorithm
    const mean = this.mean();
    let biasedVariance = 0;
    for (let i = 0; i < this._length; i++) {
      const diff = this._data[i] - mean;
      biasedVariance += (diff * diff - biasedVariance) / (i+1);
    }

    // Debias the variance
    const debiasTerm = ((this._length) / (this._length - 1));
    this._cache_variance = biasedVariance * debiasTerm;
  }

  return this._cache_variance;
};

Summary.prototype.sd = function () {
  if (this._cache_sd === null) {
    this._cache_sd = Math.sqrt(this.variance());
  }

  return this._cache_sd;
};

Summary.prototype.max = function () {
  if (this._cache_max === null) {
    this._cache_max = this.sort()[this._length - 1];
  }

  return this._cache_max;
};

Summary.prototype.min = function () {
  if (this._cache_min === null) {
    this._cache_min = this.sort()[0];
  }

  return this._cache_min;
};

//
// Double-double arithmetic
//
// A double-double is a pair [hi, lo] of doubles whose exact value is hi + lo,
// with |lo| <= ulp(hi) / 2. It carries about 106 bits (32 decimal digits) of
// precision, which keeps the within/between decomposition accurate even when
// the readings share a large common offset.
//
const SPLITTER = 134217729;              // 2^27 + 1
const SPLIT_SCALE_DOWN = 7.888609052210118e-31;  // 2^-100
const SPLIT_SCALE_UP = 1.2676506002282294e+30;   // 2^100

function split(a) {
  // Veltkamp split. Scale first when `a` is large enough that SPLITTER * a
  // could overflow; scaling by a power of two is exact.
  let x = a;
  let up = 1;
  if (Math.abs(a) > 1e290) {
    x = a * SPLIT_SCALE_DOWN;
    up = SPLIT_SCALE_UP;
  }

  const c = SPLITTER * x;
  const hi = c - (c - x);
  const lo = x - hi;

  if (up === 1) return [hi, lo];
  return [hi * up, lo * up];
}

function quickTwoSum(a, b) {
  const s = a + b;
  const e = b - (s - a);
  return [s, e];
}

function twoSum(a, b) {
  const s = a + b;
  const v = s - a;
  const e = (a - (s - v)) + (b - v);
  return [s, e];
}

function twoProd(a, b) {
  const p = a * b;
  if (!isFinite(p)) return [p, 0];

  const as = split(a);
  const bs = split(b);
  const e = ((as[0] * bs[0] - p) + as[0] * bs[1] + as[1] * bs[0]) +
    as[1] * bs[1];
  return [p, e];
}

function ddAdd(x, y) {
  const s = twoSum(x[0], y[0]);
  const t = twoSum(x[1], y[1]);
  let r = quickTwoSum(s[0], s[1] + t[0]);
  r = quickTwoSum(r[0], r[1] + t[1]);
  return r;
}

function ddSub(x, y) {
  return ddAdd(x, [-y[0], -y[1]]);
}

function ddMul(x, y) {
  const p = twoProd(x[0], y[0]);
  if (!isFinite(p[0])) return [p[0], 0];

  const e = p[1] + (x[0] * y[1] + x[1] * y[0]) + x[1] * y[1];
  return quickTwoSum(p[0], e);
}

function ddDiv(x, y) {
  if (!isFinite(x[0]) || !isFinite(x[1]) ||
      !isFinite(y[0]) || !isFinite(y[1]) || y[0] === 0) {
    return [x[0] / y[0], 0];
  }

  const q1 = x[0] / y[0];
  if (!isFinite(q1)) return [q1, 0];

  let r = ddSub(x, ddMul([q1, 0], y));
  const q2 = r[0] / y[0];
  r = ddSub(r, ddMul([q2, 0], y));
  const q3 = r[0] / y[0];

  return ddAdd(quickTwoSum(q1, q2), [q3, 0]);
}

function ddToNumber(x) {
  return x[0] + x[1];
}

function isFiniteNumber(x) {
  return typeof x === 'number' && isFinite(x);
}

//
// GroupedSummary
//
// An online, mergeable grouped summary. It stores one (count, mean, summed
// squared deviation) triple per group and never retains individual readings,
// so its footprint depends only on the number of groups.
//
// For group g with n_g readings and mean mu_g, and with grand mean mu over all
// N readings:
//
//   within  = sum_g sum_i (x_gi - mu_g)^2
//   between = sum_g n_g (mu_g - mu)^2
//   total   = sum_g sum_i (x_gi - mu)^2 = within + between
//
// The variances divide each sum of squares by N - 1, matching `variance()` on
// a `Summary` over the whole (ungrouped) data set. They therefore add up:
// withinVariance() + betweenVariance() === totalVariance().
//
function GroupedSummary(groups, values) {
  if (!(this instanceof GroupedSummary)) {
    return new GroupedSummary(groups, values);
  }

  this._groups = new Map();
  this._size = 0;
  this._cache = null;

  if (groups === undefined) return;

  if (groups instanceof GroupedSummary) {
    this.merge(groups);
    return;
  }

  if (values !== undefined) {
    // Two parallel arrays: group identities and readings.
    if (!isArray(groups) || !isArray(values)) {
      throw TypeError('groups and values must be arrays');
    }
    if (groups.length !== values.length) {
      throw RangeError('groups and values must have the same length');
    }
    for (let i = 0; i < groups.length; i++) {
      this.add(groups[i], values[i]);
    }
    return;
  }

  // An iterable of [group, value] pairs.
  if (typeof groups === 'string' || !groups[Symbol.iterator]) {
    throw TypeError('expected an iterable of [group, value] pairs');
  }
  for (const pair of groups) {
    if (!pair || pair.length < 2) {
      throw TypeError('expected an iterable of [group, value] pairs');
    }
    this.add(pair[0], pair[1]);
  }
}
module.exports.GroupedSummary = GroupedSummary;

function addObservation(state, value) {
  // Welford update in double-double arithmetic. `value` is treated as an
  // exact double, so a common offset never enters as a difference of large
  // nearly equal squares.
  const x = [value, 0];
  const n = state.size + 1;
  const delta = ddSub(x, state.mean);
  const mean = ddAdd(state.mean, ddDiv(delta, [n, 0]));
  const delta2 = ddSub(x, mean);

  state.mean = mean;
  state.m2 = ddAdd(state.m2, ddMul(delta, delta2));
  state.size = n;
}

function mergeStates(a, b) {
  if (b.size === 0) return;
  if (a.size === 0) {
    a.size = b.size;
    a.mean = [b.mean[0], b.mean[1]];
    a.m2 = [b.m2[0], b.m2[1]];
    return;
  }

  // Chan et al. pairwise update:
  //   n   = na + nb
  //   mu  = mua + (mub - mua) * nb / n
  //   M2  = M2a + M2b + (mub - mua)^2 * na * nb / n
  const n = a.size + b.size;
  const delta = ddSub(b.mean, a.mean);
  const mean = ddAdd(a.mean, ddMul(delta, ddDiv([b.size, 0], [n, 0])));
  const cross = ddMul(
    ddMul(delta, delta),
    ddDiv(ddMul([a.size, 0], [b.size, 0]), [n, 0])
  );

  a.size = n;
  a.mean = mean;
  a.m2 = ddAdd(ddAdd(a.m2, b.m2), cross);
}

GroupedSummary.prototype.add = function (group, value) {
  if (!isFiniteNumber(value)) {
    throw TypeError('value must be a finite number');
  }

  let state = this._groups.get(group);
  if (state === undefined) {
    state = { size: 0, mean: [0, 0], m2: [0, 0] };
    this._groups.set(group, state);
  }

  addObservation(state, value);
  this._size += 1;
  this._cache = null;
  return this;
};

GroupedSummary.prototype.addAll = function (groups, values) {
  if (!isArray(groups) || !isArray(values)) {
    throw TypeError('groups and values must be arrays');
  }
  if (groups.length !== values.length) {
    throw RangeError('groups and values must have the same length');
  }
  for (let i = 0; i < groups.length; i++) {
    this.add(groups[i], values[i]);
  }
  return this;
};

GroupedSummary.prototype.merge = function (other) {
  if (!(other instanceof GroupedSummary)) {
    throw TypeError('can only merge another GroupedSummary');
  }

  // Snapshot so that merging a summary into itself duplicates its readings
  // instead of aliasing the states being updated.
  const entries = Array.from(other._groups);
  const otherSize = other._size;

  for (const [group, source] of entries) {
    const target = this._groups.get(group);
    if (target === undefined) {
      this._groups.set(group, {
        size: source.size,
        mean: [source.mean[0], source.mean[1]],
        m2: [source.m2[0], source.m2[1]]
      });
    } else {
      mergeStates(target, source);
    }
  }

  this._size += otherSize;
  this._cache = null;
  return this;
};

GroupedSummary.prototype.size = function () {
  return this._size;
};

GroupedSummary.prototype.groupCount = function () {
  return this._groups.size;
};

GroupedSummary.prototype.has = function (group) {
  return this._groups.has(group);
};

GroupedSummary.prototype.groups = function () {
  const groups = [];
  for (const [group, state] of this._groups) {
    groups.push(this._snapshot(group, state));
  }

  // A deterministic order makes two differently merged summaries comparable
  // field for field, not just statistic by statistic.
  groups.sort(compareGroupSnapshots);
  return groups;
};

GroupedSummary.prototype.group = function (group) {
  const state = this._groups.get(group);
  if (state === undefined) return undefined;
  return this._snapshot(group, state);
};

GroupedSummary.prototype._snapshot = function (group, state) {
  return {
    group: group,
    size: state.size,
    mean: ddToNumber(state.mean),
    sumOfSquares: ddToNumber(state.m2),
    variance: state.size > 1
      ? ddToNumber(ddDiv(state.m2, [state.size - 1, 0]))
      : NaN
  };
};

function compareGroupSnapshots(a, b) {
  const ta = typeof a.group;
  const tb = typeof b.group;

  if (ta !== tb) return ta < tb ? -1 : 1;

  if (ta === 'number' || ta === 'string' || ta === 'boolean') {
    if (a.group < b.group) return -1;
    if (a.group > b.group) return 1;
    if (Object.is(a.group, b.group)) return 0;
  }

  const sa = String(a.group);
  const sb = String(b.group);
  if (sa < sb) return -1;
  if (sa > sb) return 1;
  return 0;
}

GroupedSummary.prototype._statistics = function () {
  if (this._cache !== null) return this._cache;

  const count = this._size;
  const entries = Array.from(this._groups);

  // Grand mean from the per-group means, in double-double arithmetic. An
  // empty summary reports the same zero mean as `Summary` on an empty array.
  let weighted = [0, 0];
  for (const [, state] of entries) {
    weighted = ddAdd(weighted, ddMul([state.size, 0], state.mean));
  }
  const mean = count === 0 ? [0, 0] : ddDiv(weighted, [count, 0]);

  let within = [0, 0];
  let between = [0, 0];
  for (const [, state] of entries) {
    within = ddAdd(within, state.m2);

    const diff = ddSub(state.mean, mean);
    between = ddAdd(between, ddMul([state.size, 0], ddMul(diff, diff)));
  }

  const total = ddAdd(within, between);
  const denom = [count - 1, 0];

  this._cache = {
    size: count,
    groupCount: this._groups.size,
    mean: ddToNumber(mean),
    withinSumOfSquares: ddToNumber(within),
    betweenSumOfSquares: ddToNumber(between),
    totalSumOfSquares: ddToNumber(total),
    withinVariance: ddToNumber(ddDiv(within, denom)),
    betweenVariance: ddToNumber(ddDiv(between, denom)),
    totalVariance: ddToNumber(ddDiv(total, denom))
  };
  return this._cache;
};

GroupedSummary.prototype.mean = function () {
  return this._statistics().mean;
};

GroupedSummary.prototype.withinSumOfSquares = function () {
  return this._statistics().withinSumOfSquares;
};

GroupedSummary.prototype.betweenSumOfSquares = function () {
  return this._statistics().betweenSumOfSquares;
};

GroupedSummary.prototype.totalSumOfSquares = function () {
  return this._statistics().totalSumOfSquares;
};

GroupedSummary.prototype.withinVariance = function () {
  return this._statistics().withinVariance;
};

GroupedSummary.prototype.betweenVariance = function () {
  return this._statistics().betweenVariance;
};

GroupedSummary.prototype.totalVariance = function () {
  return this._statistics().totalVariance;
};

GroupedSummary.prototype.variance = function () {
  return this._statistics().totalVariance;
};

GroupedSummary.prototype.sd = function () {
  return Math.sqrt(this._statistics().totalVariance);
};

// Explicit “within/between group” names for callers that spell the split out,
// plus the short `within`/`between` pair and one combined accessor.
GroupedSummary.prototype.withinGroupSumOfSquares =
  GroupedSummary.prototype.withinSumOfSquares;
GroupedSummary.prototype.betweenGroupSumOfSquares =
  GroupedSummary.prototype.betweenSumOfSquares;
GroupedSummary.prototype.withinGroupVariance =
  GroupedSummary.prototype.withinVariance;
GroupedSummary.prototype.betweenGroupVariance =
  GroupedSummary.prototype.betweenVariance;
GroupedSummary.prototype.within =
  GroupedSummary.prototype.withinSumOfSquares;
GroupedSummary.prototype.between =
  GroupedSummary.prototype.betweenSumOfSquares;

GroupedSummary.prototype.decomposition = function () {
  const stats = this._statistics();
  return {
    size: stats.size,
    groupCount: stats.groupCount,
    mean: stats.mean,
    withinSumOfSquares: stats.withinSumOfSquares,
    betweenSumOfSquares: stats.betweenSumOfSquares,
    totalSumOfSquares: stats.totalSumOfSquares,
    withinVariance: stats.withinVariance,
    betweenVariance: stats.betweenVariance,
    totalVariance: stats.totalVariance
  };
};

// Everything needed to persist a batch, and nothing proportional to the
// number of readings it has already absorbed.
GroupedSummary.prototype.toJSON = function () {
  const groups = Array.from(this._groups, ([group, state]) => ({
    group: group,
    size: state.size,
    mean: [state.mean[0], state.mean[1]],
    m2: [state.m2[0], state.m2[1]]
  }));

  groups.sort(function (a, b) {
    return compareGroupSnapshots(a, b);
  });

  return {
    version: 1,
    size: this._size,
    groups: groups
  };
};

GroupedSummary.fromJSON = function (json) {
  if (!json || typeof json !== 'object' || json.version !== 1 ||
      !Array.isArray(json.groups)) {
    throw TypeError('not a serialized grouped summary');
  }

  const summary = new GroupedSummary();
  let total = 0;

  for (const entry of json.groups) {
    if (!entry || !isFiniteNumber(entry.size) ||
        entry.size < 1 || entry.size % 1 !== 0 ||
        !Array.isArray(entry.mean) || entry.mean.length !== 2 ||
        !isFiniteNumber(entry.mean[0]) || !isFiniteNumber(entry.mean[1]) ||
        !Array.isArray(entry.m2) || entry.m2.length !== 2 ||
        !isFiniteNumber(entry.m2[0]) || !isFiniteNumber(entry.m2[1])) {
      throw TypeError('not a serialized grouped summary');
    }
    if (summary._groups.has(entry.group)) {
      throw TypeError('duplicate group in serialized grouped summary');
    }

    summary._groups.set(entry.group, {
      size: entry.size,
      mean: [entry.mean[0], entry.mean[1]],
      m2: [entry.m2[0], entry.m2[1]]
    });
    total += entry.size;
  }

  if (json.size !== undefined && json.size !== total) {
    throw TypeError('serialized grouped summary has an inconsistent size');
  }

  summary._size = total;
  summary._cache = null;
  return summary;
};

// `summary.grouped()` builds an empty mergeable grouped summary.
// `summary.grouped(pairs)` accepts [group, value] pairs, `summary.grouped(groups,
// values)` accepts parallel arrays, and `summary.grouped(other)` copies another
// grouped summary.
Summary.grouped = function (groups, values) {
  return new GroupedSummary(groups, values);
};

// Restore a grouped summary from the payload produced by its `toJSON()`. The
// name is explicit so it cannot be confused with a serialized plain `Summary`.
Summary.groupedFromJSON = function (json) {
  return GroupedSummary.fromJSON(json);
};
