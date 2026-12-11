# summary

> Takes an array of numbers and calculates some descriptive statistics

## Installation

```sheel
npm install summary
```

## Example

```javascript
var summary = require('summary');

var data = summary([-1, 0, 1], true /* sorted */);
console.log(data.variance()); // 1
console.log(data.mean()); // 0
```

## Documentation

The `summary` constructor, takes a required `data` array and and optional
boolean indication whether or not the `data` is `sorted` from small to big,
by default `sorted` is `false`.

```javascript
// Data is sorted from small to big
var data = summary([-1, 0, 1], true);

// Data is sorted, but summary doesn't know. Works fine just a bit slower.
var data = summary([-1, 0, 1] /*, default false */);

// Data is sorted in reverse order
var data = summary([1, 0, -1] /*, default false */);

// Data isn't sorted
var data = summary([0, 1, -1] /*, default false */);
```

The data object has the following methods, note that almost all values is lazy
calculated and then cached.

```javascript
data.data(); // Returns the original array

data.sort(); // Returns the sorted array

data.size(); // Returns the data length

data.sum(); // Returns the data sum

data.mode(); // Returns mode

data.mean(); // Returns the mean

data.quartile(0.25); // Returns 25% quartile

data.median(); // Returns the median

data.medianStandardError(); // Delete-one (jackknife) standard error of the median

data.medianInfluences(); // Per-observation influence on the median, in input order

data.medianLeaveOneOut(); // Median after deleting each observation in turn

data.medianJackknife(); // { median, standardError, influences, leaveOneOutMedians, ... }

data.variance(); // Returns the variance

data.sd(); // Returns the standard deviation

data.max(); // Returns the maximum value
data.min(); // Returns the minimum value
```

### Median leave-one-out standard error and influence

Besides `median()`, the library can quantify how much each raw observation
contributes to the median. For every input position `i` it computes the median
of the data with exactly that one observation removed, using the same median
definition as `median()` (middle order statistic for odd `n`, mean of the
two middle order statistics for even `n`).

```javascript
var data = summary([2, 1, 3]);

data.median();                  // 2

// Median after deleting the observation at each input position:
// delete 2 -> [1, 3] -> 2, delete 1 -> [2, 3] -> 2.5, delete 3 -> [2, 1] -> 1.5
data.medianLeaveOneOut();       // [2, 2.5, 1.5]

// Influence of each observation, aligned with the original input positions:
// influences[i] === median() - median(data without observation i)
data.medianInfluences();        // [0, -0.5, 0.5]

// Classical delete-one jackknife standard error:
// sqrt((n - 1) / n * sum_i (median(-i) - mean(median(-j)))^2)
data.medianStandardError();     // 0.5773502691896258 (sqrt(1/3))

// Everything in one object, with several common key/method aliases:
data.medianJackknife();
// {
//   median: 2,
//   standardError: 0.5773502691896258,
//   se: 0.5773502691896258,
//   influences: [0, -0.5, 0.5],
//   leaveOneOutMedians: [2, 2.5, 1.5]
// }

// Jackknife pseudo-values n * median - (n - 1) * median(-i):
data.medianPseudoValues();
```

The results are identical to running a brute-force "delete one observation at
a time and recompute the median" loop, but the leave-one-out medians are
derived from the central order statistics after a single sort, so the
standard error and all `n` influence quantities for 60000 observations are
returned in well under one second. The original array is never modified or
reordered; the influence array keeps the input position correspondence.

Common aliases are provided for the same results: `medianSE()`,
`standardError()`, `jackknifeStandardError()`, `leaveOneOutStandardError()`,
`medianInfluence()` / `influences()` / `influence(i)`,
`leaveOneOutMedians()` / `looMedians()`, and `jackknife()`.

## License

**The software is license under "MIT"**

> Copyright (c) 2013 Andreas Madsen
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in
> all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
> THE SOFTWARE.
