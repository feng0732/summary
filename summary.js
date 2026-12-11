'use strict';

function isArray(x) {
  return Array.isArray(x) || ArrayBuffer.isView(x) && !(x instanceof DataView);
}

//
// Exact arithmetic helpers.
//
// Every finite double is a dyadic rational, so it can be written as an
// integer multiple of the smallest subnormal, 2^-1074. Summing those
// integers with BigInt is exact and cannot overflow, which makes the
// statistics below independent of the magnitude of the readings.
//
var FLOAT64_VIEW = new DataView(new ArrayBuffer(8));
var FRAC_MASK = (1n << 52n) - 1n;
var ONE_BIG = 1n;

// Decompose a finite double into an exact integer count of 2^-1074 units.
// Returns null for NaN and +/-Infinity.
function unitsOf(x) {
  if (!Number.isFinite(x)) return null;

  FLOAT64_VIEW.setFloat64(0, x, true);
  var bits = FLOAT64_VIEW.getBigUint64(0, true);
  var negative = (bits >> 63n) === ONE_BIG;
  var exponentField = Number((bits >> 52n) & 0x7ffn);
  var fraction = bits & FRAC_MASK;

  var mantissa;
  var exponent;
  if (exponentField === 0) {
    // Subnormal (and signed zero): fraction * 2^-1074.
    mantissa = fraction;
    exponent = -1074;
  } else {
    // (2^52 + fraction) * 2^(exponentField - 1075).
    mantissa = fraction | (1n << 52n);
    exponent = exponentField - 1075;
  }

  var units = mantissa << BigInt(exponent + 1074);
  return negative ? -units : units;
}

function bitLength(value) {
  // value must be a positive BigInt.
  return value.toString(2).length;
}

// Divide a non-negative BigInt by 2^shift, rounding half to even.
function shiftRightRoundEven(value, shift) {
  if (shift === 0) return value;

  var quotient = value >> BigInt(shift);
  var remainder = value - (quotient << BigInt(shift));
  var half = ONE_BIG << BigInt(shift - 1);

  if (remainder > half || (remainder === half && (quotient & ONE_BIG) === ONE_BIG)) {
    quotient += ONE_BIG;
  }

  return quotient;
}

// Correctly rounded conversion of integer * 2^exponent to a double.
// Works across the whole representable range: subnormals, normals and
// overflow. Rounding is round-half-to-even.
function bigintToDouble(integer, exponent) {
  if (integer === 0n) return 0;

  var negative = integer < 0n;
  var magnitude = negative ? -integer : integer;

  // floor(log2(value)) = bits - 1 + exponent
  var lastBit = bitLength(magnitude) - 1 + exponent;

  // Spacing of the target double: 2^(lastBit - 52), but never finer than
  // the smallest subnormal 2^-1074.
  var quantum = Math.max(lastBit - 52, -1074);
  var shift = exponent - quantum;

  var units;
  if (shift >= 0) {
    units = magnitude << BigInt(shift);
  } else {
    units = shiftRightRoundEven(magnitude, -shift);
  }

  var value;
  if (units === 0n) {
    value = 0;
  } else {
    var resultExponent = quantum + bitLength(units) - 1;
    if (resultExponent > 1023) {
      // Rounding overflowed the finite range.
      return negative ? -Infinity : Infinity;
    }
    // units fits in at most 53 bits here, so it is exactly representable.
    value = Number(units) * Math.pow(2, quantum);
  }

  if (negative) value = -value;
  return value;
}

// Positive integer square root of a non-negative BigInt (floor).
function integerSqrt(n) {
  if (n < 2n) return n;

  var guess = ONE_BIG << BigInt(Math.ceil(bitLength(n) / 2));
  var next = (guess + n / guess) >> ONE_BIG;
  while (next < guess) {
    guess = next;
    next = (guess + n / guess) >> ONE_BIG;
  }

  return guess;
}

// Divide a non-negative BigInt by a positive BigInt, rounding half to even.
function divideRoundEven(numerator, denominator) {
  var quotient = numerator / denominator;
  var remainder = numerator - quotient * denominator;

  var twice = remainder << ONE_BIG;
  if (twice > denominator || (twice === denominator && (quotient & ONE_BIG) === ONE_BIG)) {
    quotient += ONE_BIG;
  }

  return quotient;
}

// Correctly rounded conversion of (numerator / denominator) * 2^exponent
// to a double, for a non-negative numerator. Handles subnormals and
// overflow. The division is rounded once, directly to the target spacing,
// so there is no double rounding.
function rationalToDouble(numerator, denominator, exponent) {
  if (numerator === 0n) return 0;

  // floor(log2(value)) is either this estimate or one less; the comparison
  // against 2^(estimate - exponent) settles it exactly.
  var approxExponent = bitLength(numerator) - bitLength(denominator) + exponent;
  var resultExponent = approxExponent;
  var belowPowerOfTwo;
  if (approxExponent - exponent >= 0) {
    belowPowerOfTwo = numerator < (denominator << BigInt(approxExponent - exponent));
  } else {
    belowPowerOfTwo = (numerator << BigInt(exponent - approxExponent)) < denominator;
  }
  if (belowPowerOfTwo) resultExponent -= 1;
  if (resultExponent > 1023) return Infinity;

  // Spacing of the target double, never finer than 2^-1074.
  var quantum = Math.max(resultExponent - 52, -1074);
  var shift = exponent - quantum;

  var units;
  if (shift >= 0) {
    units = divideRoundEven(numerator << BigInt(shift), denominator);
  } else {
    units = divideRoundEven(numerator, denominator << BigInt(-shift));
  }

  if (units === 0n) return 0;

  // Rounding may bump the value to the next power of two; that is still
  // exactly representable at one coarser spacing.
  if (bitLength(units) > 53) {
    units = ONE_BIG << 52n;
    quantum += 1;
  }

  var resultBit = quantum + bitLength(units) - 1;
  if (resultBit > 1023) return Infinity;

  return Number(units) * Math.pow(2, quantum);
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
  this._cache_units = undefined;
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
    const units = exactMoments(this);
    if (units === null) {
      // NaN or Infinity present: keep the classic floating point result.
      this._cache_sum = pairwiseSum(this._data, this._length);
    } else {
      this._cache_sum = bigintToDouble(units.sum, -1074);
    }
  }
  return this._cache_sum;
};

// Pairwise floating point sum, used only when the data is not all finite.
function pairwiseSum(data, length) {
  const partials = [];
  for (let i = 0; i < length; i++) {
    partials.push(data[i]);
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
  return total;
}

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
    const moments = exactMoments(this);
    if (moments === null) {
      this._cache_mean = incrementalMean(this._data, this._length);
    } else {
      // mean = (sum / length) * 2^-1074
      this._cache_mean = rationalToDouble(absBigInt(moments.sum), BigInt(this._length), -1074);
      if (moments.sum < 0n) this._cache_mean = -this._cache_mean;
    }
  }

  return this._cache_mean;
};

function absBigInt(value) {
  return value < 0n ? -value : value;
}

//
// Return the neighbouring double in the direction of +Infinity.
//
function nextUp(x) {
  if (x === Infinity || Number.isNaN(x)) return x;

  FLOAT64_VIEW.setFloat64(0, x, true);
  let bits = FLOAT64_VIEW.getBigUint64(0, true);
  if (bits === 0x8000000000000000n) bits = 0n; // -0 has the same value as +0
  bits = (bits >> 63n) === 0n ? bits + ONE_BIG : bits - ONE_BIG;
  FLOAT64_VIEW.setBigUint64(0, bits, true);
  return FLOAT64_VIEW.getFloat64(0, true);
}

function nextDown(x) {
  return -nextUp(-x);
}

// Pick the double closest to sqrt(numerator / denominator) among `value` and
// its two neighbours, where the true variance is
// (numerator / denominator) * 2^-2148. Comparison is done with exact integer
// squares (candidate^2 = units^2 * 2^-2148), which makes the result correctly
// rounded even at the very bottom of the subnormal range. Exact ties pick the
// even candidate, matching round-half-to-even.
function refineSqrt(value, numerator, denominator) {
  if (value === 0 || !Number.isFinite(value)) return value;

  let best = value;
  let bestError = null;
  const candidates = [nextDown(value), value, nextUp(value)];
  for (let i = 0; i < candidates.length; i++) {
    const units = unitsOf(candidates[i]);
    if (units === null || units < 0n) continue;

    // candidate^2 = units^2 * 2^-2148, so comparing units^2 * denominator
    // against numerator decides which candidate is closer, without
    // needing any floating point arithmetic.
    const lhs = units * units * denominator;
    const error = lhs > numerator ? lhs - numerator : numerator - lhs;
    if (bestError === null || error < bestError ||
        (error === bestError && (units & ONE_BIG) === 0n)) {
      best = candidates[i];
      bestError = error;
    }
  }

  return best;
}

// Welford style mean, used only when the data is not all finite.
function incrementalMean(data, length) {
  let mean = 0;
  for (let i = 0; i < length; i++) {
    mean += (data[i] - mean) / (i + 1);
  }
  return mean;
}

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
    if (this._length === 0) {
      // Preserve the historical empty-sample result.
      this._cache_variance = -0;
    } else if (this._length === 1) {
      // A sample variance needs at least two readings.
      this._cache_variance = NaN;
    } else {
      const moments = exactMoments(this);
      if (moments === null) {
        // NaN or Infinity present: keep the classic floating point result.
        const mean = incrementalMean(this._data, this._length);
        let biasedVariance = 0;
        for (let i = 0; i < this._length; i++) {
          const diff = this._data[i] - mean;
          biasedVariance += (diff * diff - biasedVariance) / (i + 1);
        }
        this._cache_variance = biasedVariance * (this._length / (this._length - 1));
      } else {
        // (N * Q - S^2) / (N * (N - 1)) in units^2, where units are 2^-1074.
        const n = BigInt(this._length);
        const numerator = n * moments.squareSum - moments.sum * moments.sum;
        const denominator = n * (n - ONE_BIG);
        this._cache_variance = rationalToDouble(numerator, denominator, -2148);
      }
    }
  }

  return this._cache_variance;
};

// Exact sum (S) and sum of squares (Q) of the readings as counts of
// 2^-1074 units, memoised on the instance. Returns null when any reading is
// NaN or infinite. The scratch values live only for the duration of the
// computation, so peak memory stays close to a single BigInt accumulator.
function exactMoments(owner) {
  if (owner._cache_units !== undefined) return owner._cache_units;

  const data = owner._data;
  const length = owner._length;
  let sum = 0n;
  let squareSum = 0n;
  for (let i = 0; i < length; i++) {
    const units = unitsOf(data[i]);
    if (units === null) {
      owner._cache_units = null;
      return null;
    }
    sum += units;
    squareSum += units * units;
  }

  owner._cache_units = { sum: sum, squareSum: squareSum };
  return owner._cache_units;
}

Summary.prototype.sd = function () {
  if (this._cache_sd === null) {
    if (this._length === 0) {
      this._cache_sd = -0;
    } else if (this._length === 1) {
      this._cache_sd = NaN;
    } else {
      const moments = exactMoments(this);
      if (moments === null) {
        // NaN or Infinity present: keep the classic floating point result.
        this._cache_sd = Math.sqrt(this.variance());
      } else {
        // sqrt(num / den) * 2^-1074 with 64 guard bits, so the standard
        // deviation stays accurate even when the variance itself underflows.
        const n = BigInt(this._length);
        const numerator = n * moments.squareSum - moments.sum * moments.sum;
        const denominator = n * (n - ONE_BIG);

        if (numerator === 0n) {
          this._cache_sd = 0;
        } else {
          const guard = 64;
          const scaled = integerSqrt((numerator * denominator) << BigInt(2 * guard));
          const guess = rationalToDouble(scaled, denominator << BigInt(guard), -1074);
          // The square root of a rational is not itself a rational, so
          // refine among the candidates within one ulp using exact square
          // comparisons. This yields the correctly rounded double.
          this._cache_sd = refineSqrt(guess, numerator, denominator);
        }
      }
    }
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
