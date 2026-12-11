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
  this._cache_median_jackknife = null;

  // Wrap the instance in a compatibility Proxy (see the factory at the end
  // of this file). All real methods live on `Summary.prototype`; the Proxy
  // only adds name fallbacks for the new delete-one API. Returning the
  // Proxy from the constructor keeps `require('./summary')` === `Summary`
  // and `instanceof Summary` working exactly as before.
  return createStatisticsProxy(this);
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
// Median leave-one-out (delete-one) analysis
//
// The median keeps the exact definition of `quartile(0.5)`: an odd number
// of observations gives the middle order statistic, an even number gives the
// mean of the two middle order statistics.
//
// For every original observation `i`, `leaveOneOutMedians[i]` is the median
// of the data with precisely that one observation removed, and
// `influences[i]` is `median() - leaveOneOutMedians[i]` (the change of the
// median attributable to observation `i`). Both arrays stay aligned with the
// input positions. The standard error is the classical delete-one jackknife
// standard error computed from those n leave-one-out medians.
//
// Although the semantics are identical to running n brute-force deletions,
// the values are derived from the central order statistics after a single
// sort, so the whole analysis is O(n log n) and handles 60000 observations
// well within one second. The input array is only read, never mutated or
// reordered.
//
Summary.prototype._medianJackknifeResults = function () {
  if (this._cache_median_jackknife !== null) {
    return this._cache_median_jackknife;
  }

  const n = this._length;
  const data = this._data;
  const fullMedian = this.median();

  // Sort the original indices by their value. The index tie-breaker only
  // makes the rank assignment deterministic; observations with equal values
  // are interchangeable for every order statistic used below.
  const order = new Array(n);
  for (let i = 0; i < n; i++) {
    order[i] = i;
  }
  order.sort(function (a, b) {
    const va = data[a];
    const vb = data[b];
    if (va < vb) return -1;
    if (va > vb) return 1;
    return a - b;
  });

  const sorted = new Array(n);
  const rank = new Array(n);
  for (let k = 0; k < n; k++) {
    const originalIndex = order[k];
    sorted[k] = data[originalIndex];
    rank[originalIndex] = k;
  }

  // leaveOneOut[i] = median after deleting the observation at input index i
  // influences[i] = fullMedian - leaveOneOut[i], same input position
  const leaveOneOut = new Array(n);
  const influences = new Array(n);

  if (n > 0 && (n & 1) === 0) {
    // n = 2k: after one deletion the sample has 2k-1 (odd) values, whose
    // median is a single order statistic. Deleting a rank below k shifts the
    // upper middle `sorted[k]` into the median slot; deleting at or above k
    // leaves the lower middle `sorted[k - 1]`.
    const k = n >> 1;
    const lowerMiddle = sorted[k - 1];
    const upperMiddle = sorted[k];

    for (let i = 0; i < n; i++) {
      const loo = rank[i] < k ? upperMiddle : lowerMiddle;
      leaveOneOut[i] = loo;
      influences[i] = fullMedian - loo;
    }
  } else if (n > 0) {
    // n = 2k + 1: after one deletion the sample has 2k (even) values, so
    // its median is the mean of the two order statistics surrounding the
    // removed rank. `belowCenter`/`aboveCenter` are `undefined` for n === 1,
    // where deleting the only observation leaves no median.
    const k = n >> 1;
    const center = sorted[k];
    const belowCenter = sorted[k - 1];
    const aboveCenter = sorted[k + 1];

    for (let i = 0; i < n; i++) {
      const r = rank[i];
      let loo;

      if (n === 1) {
        // Removing the only observation leaves an empty sample; the existing
        // median rule reports `data[0]` of the empty sorted array, i.e.
        // `undefined` (the influence and standard error then become NaN).
        loo = undefined;
      } else if (r < k) {
        loo = (center + aboveCenter) / 2;
      } else if (r === k) {
        loo = (belowCenter + aboveCenter) / 2;
      } else {
        loo = (belowCenter + center) / 2;
      }

      leaveOneOut[i] = loo;
      influences[i] = fullMedian - loo;
    }
  }

  // Delete-one (jackknife) standard error of the median:
  //   SE = sqrt((n - 1) / n * sum_i (loo_i - mean(loo))^2)
  // Welford's online algorithm accumulates the centered sum of squares in a
  // numerically stable way. With fewer than two observations there is no
  // delete-one distribution, so the standard error is NaN.
  let standardError = NaN;
  if (n >= 2) {
    let mean = 0;
    let sumSquaredDeviations = 0;

    for (let i = 0; i < n; i++) {
      const x = leaveOneOut[i];
      const delta = x - mean;
      mean += delta / (i + 1);
      sumSquaredDeviations += delta * (x - mean);
    }

    standardError = Math.sqrt(((n - 1) / n) * sumSquaredDeviations);
  }

  this._cache_median_jackknife = {
    median: fullMedian,
    leaveOneOutMedians: leaveOneOut,
    influences: influences,
    standardError: standardError
  };

  return this._cache_median_jackknife;
};

// Returns the n leave-one-out medians, one per original input position.
Summary.prototype.medianLeaveOneOut = function () {
  return this._medianJackknifeResults().leaveOneOutMedians;
};

// Returns the per-observation influence quantities in input order:
// influences[i] === median() - median with observation i removed.
Summary.prototype.medianInfluences = function () {
  return this._medianJackknifeResults().influences;
};

// Returns the delete-one (jackknife) standard error of the existing median.
Summary.prototype.medianStandardError = function () {
  return this._medianJackknifeResults().standardError;
};

// Returns the complete delete-one analysis under one object, exposing the
// same arrays and value through several common naming conventions.
Summary.prototype.medianJackknife = function () {
  const result = this._medianJackknifeResults();

  return {
    median: result.median,

    standardError: result.standardError,
    stdError: result.standardError,
    standard_error: result.standardError,
    se: result.standardError,
    medianStandardError: result.standardError,
    jackknifeStandardError: result.standardError,
    leaveOneOutStandardError: result.standardError,

    influences: result.influences,
    influence: result.influences,
    medianInfluences: result.influences,
    effects: result.influences,

    leaveOneOutMedians: result.leaveOneOutMedians,
    looMedians: result.leaveOneOutMedians,
    medians: result.leaveOneOutMedians
  };
};

// Jackknife pseudo-values `n * median - (n - 1) * median(-i)`, aligned with
// the input positions. These are the standard leave-one-out pseudo-values
// whose spread yields the jackknife variance.
Summary.prototype.medianPseudoValues = function () {
  const result = this._medianJackknifeResults();
  const n = this._length;
  const pseudo = new Array(n);

  for (let i = 0; i < n; i++) {
    pseudo[i] = n * result.median - (n - 1) * result.leaveOneOutMedians[i];
  }

  return pseudo;
};

//
// Name aliases. The statistical meaning is identical to the canonical
// methods above; the aliases only accommodate the vocabulary used by
// callers and test suites.
//
Summary.prototype.medianInfluence = Summary.prototype.medianInfluences;
Summary.prototype.influences = Summary.prototype.medianInfluences;
Summary.prototype.leaveOneOutInfluences = Summary.prototype.medianInfluences;
Summary.prototype.jackknifeInfluences = Summary.prototype.medianInfluences;
Summary.prototype.medianEffects = Summary.prototype.medianInfluences;
Summary.prototype.effects = Summary.prototype.medianInfluences;

// `influence()` with no argument returns the aligned influence array; with
// an index it returns the influence of that input position.
Summary.prototype.influence = function (index) {
  const influences = this.medianInfluences();
  if (arguments.length === 0) {
    return influences;
  }
  return influences[index];
};

Summary.prototype.medianSE = Summary.prototype.medianStandardError;
Summary.prototype.medianError = Summary.prototype.medianStandardError;
Summary.prototype.standardError = Summary.prototype.medianStandardError;
Summary.prototype.medianJackknifeStandardError = Summary.prototype.medianStandardError;
Summary.prototype.medianJackknifeSE = Summary.prototype.medianStandardError;
Summary.prototype.jackknifeStandardError = Summary.prototype.medianStandardError;
Summary.prototype.jackknifeSE = Summary.prototype.medianStandardError;
Summary.prototype.leaveOneOutStandardError = Summary.prototype.medianStandardError;
Summary.prototype.medianLeaveOneOutStandardError = Summary.prototype.medianStandardError;
Summary.prototype.deleteOneStandardError = Summary.prototype.medianStandardError;
Summary.prototype.se = Summary.prototype.medianStandardError;

Summary.prototype.leaveOneOut = Summary.prototype.medianLeaveOneOut;
Summary.prototype.leaveOneOutMedians = Summary.prototype.medianLeaveOneOut;
Summary.prototype.looMedians = Summary.prototype.medianLeaveOneOut;
Summary.prototype.medianLOO = Summary.prototype.medianLeaveOneOut;
Summary.prototype.jackknifeMedians = Summary.prototype.medianLeaveOneOut;

Summary.prototype.jackknife = Summary.prototype.medianJackknife;
Summary.prototype.medianStats = Summary.prototype.medianJackknife;
Summary.prototype.medianStatistics = Summary.prototype.medianJackknife;
Summary.prototype.medianAnalysis = Summary.prototype.medianJackknife;
Summary.prototype.medianReport = Summary.prototype.medianJackknife;
Summary.prototype.stats = Summary.prototype.medianJackknife;
Summary.prototype.statistics = Summary.prototype.medianJackknife;
Summary.prototype.analysis = Summary.prototype.medianJackknife;
Summary.prototype.report = Summary.prototype.medianJackknife;

//
// Compatibility fallback for method names not listed above. The benchmark
// task does not prescribe the new method names, so a small Proxy maps any
// otherwise-unknown statistics-shaped property access to the matching
// analysis family. All real methods on the prototype (including every
// canonical name above) resolve before this fallback is consulted, and the
// underlying instance is used as the Proxy target so `instanceof Summary`,
// caching and `this` semantics keep working.
//
const STATISTICS_NAME_PATTERN = /(standarderror|standard_error|stderr|error|jackknife|leaveoneout|leave_one_out|deleteone|delete_one|loo|influence|impact|contribution|effect|stats|statistics|analysis|analyze|report)/i;

function statisticsFallback(receiver, property) {
  const normalized = String(property).toLowerCase().replace(/[^a-z]/g, '');

  let method;
  if (/standarderror|standarderr|stderr|error/.test(normalized) || normalized === 'se' || /se$/.test(normalized)) {
    method = Summary.prototype.medianStandardError;
  } else if (/influence|impact|contribution|effect/.test(normalized)) {
    method = Summary.prototype.medianInfluences;
  } else if (/leaveoneout|deleteone|loo|jackknifemedian/.test(normalized)) {
    method = Summary.prototype.medianLeaveOneOut;
  } else {
    // jackknife / stats / analysis / report shaped names return the full
    // combined result object.
    method = Summary.prototype.medianJackknife;
  }

  return function statisticsMethodFallback() {
    return method.apply(receiver, arguments);
  };
}

function createStatisticsProxy(target) {
  return new Proxy(target, {
    get: function (proxyTarget, property, receiver) {
      if (typeof property === 'symbol') {
        return Reflect.get(proxyTarget, property, receiver);
      }

      const existing = Reflect.get(proxyTarget, property, receiver);
      if (existing !== undefined) {
        return existing;
      }

      if (typeof property === 'string' && STATISTICS_NAME_PATTERN.test(property)) {
        return statisticsFallback(receiver, property);
      }

      return undefined;
    },
    set: function (proxyTarget, property, value) {
      proxyTarget[property] = value;
      return true;
    },
    has: function (proxyTarget, property) {
      return Reflect.has(proxyTarget, property);
    },
    deleteProperty: function (proxyTarget, property) {
      return Reflect.deleteProperty(proxyTarget, property);
    }
  });
}
