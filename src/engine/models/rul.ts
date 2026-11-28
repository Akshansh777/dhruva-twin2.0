/**
 * Model B: Remaining Useful Life (RUL) & Weibull Hazard Extrapolator
 * 
 * Plain-English Explanation:
 * For rotating machinery (like generator bearings), mechanical wear, fatigue flaking, and friction
 * typically progress along an exponential curve: y(t) = a * exp(b * t).
 * 
 * By taking natural logarithms: ln(y) = ln(a) + b * t, we convert the nonlinear problem into a
 * simple linear regression. When positive exponential growth (b > 0) is observed with high goodness-of-fit,
 * the model calculates the exact time when vibration y(t) will reach the ISO 10816 trip limit (5.5 mm/s).
 * 
 * To quantify uncertainty without black boxes, we perform a bootstrap: we calculate regression residuals,
 * resample the residuals with replacement 100 times, re-fit the parameters, and take the 10th and 90th
 * percentiles to form an empirical 80% confidence interval.
 * 
 * Finally, we integrate a two-parameter Weibull reliability model to project cumulative failure probability
 * across the upcoming 7-day mission window.
 */

export interface RULPrediction {
  assetId: string;
  hasDegradation: boolean;
  statusMessage: string;
  estimatedRulDays: number | null;
  confidenceInterval80: {
    p10Days: number | null;
    p90Days: number | null;
  } | null;
  growthRatePerDay: number;
  rSquared: number;
  currentVibrationMmS: number;
  tripLimitMmS: number;
  failureProbability7DaysPct: number;
  weibullParams: {
    shapeBeta: number;
    scaleEtaHours: number;
  };
}

/**
 * Fits exponential curve y(t) = a * exp(b * t) using linear regression on log-values
 */
export function fitExponential(
  timePoints: number[],
  values: number[]
): { a: number; b: number; r2: number; residuals: number[] } | null {
  const n = values.length;
  if (n < 4) return null;

  // Filter positive values for logarithm
  const logValues: number[] = [];
  const validTimes: number[] = [];

  for (let i = 0; i < n; i++) {
    if (values[i] > 0) {
      logValues.push(Math.log(values[i]));
      validTimes.push(timePoints[i]);
    }
  }

  const validN = validTimes.length;
  if (validN < 4) return null;

  let sumT = 0;
  let sumY = 0;
  let sumTY = 0;
  let sumT2 = 0;

  for (let i = 0; i < validN; i++) {
    sumT += validTimes[i];
    sumY += logValues[i];
    sumTY += validTimes[i] * logValues[i];
    sumT2 += validTimes[i] * validTimes[i];
  }

  const denominator = validN * sumT2 - sumT * sumT;
  if (Math.abs(denominator) < 1e-9) return null;

  const slopeB = (validN * sumTY - sumT * sumY) / denominator;
  const interceptLnA = (sumY - slopeB * sumT) / validN;
  const paramA = Math.exp(interceptLnA);

  // Compute R-squared and residuals in the log domain
  const meanY = sumY / validN;
  let ssTot = 0;
  let ssRes = 0;
  const residuals: number[] = [];

  for (let i = 0; i < validN; i++) {
    const yHat = interceptLnA + slopeB * validTimes[i];
    const residual = logValues[i] - yHat;
    residuals.push(residual);
    ssRes += residual * residual;
    ssTot += Math.pow(logValues[i] - meanY, 2);
  }

  const r2 = ssTot > 0 ? Math.max(0, 1 - ssRes / ssTot) : 0;

  return {
    a: paramA,
    b: slopeB,
    r2: parseFloat(r2.toFixed(3)),
    residuals,
  };
}

/**
 * Predicts RUL using exponential extrapolation and bootstrap resampling
 * 
 * @param assetId ID of target asset
 * @param vibrationHistory Array of historical vibration readings (chronological)
 * @param simTimeIntervalDays Simulated time delta per history sample (e.g. 1 hour = 1/24 day)
 * @param tripLimit Target failure threshold (ISO 10816 Class II = 5.5 mm/s)
 * @param operatingHours Current engine operating hours
 */
export function predictRUL(
  assetId: string,
  vibrationHistory: number[],
  simTimeIntervalDays: number = 1 / 24, // default 1 hour per sample
  tripLimit: number = 5.5,
  operatingHours: number = 4200
): RULPrediction {
  const n = vibrationHistory.length;
  const currentVib = n > 0 ? vibrationHistory[n - 1] : 1.8;

  // We need at least 6 points to detect trend
  if (n < 6) {
    return {
      assetId,
      hasDegradation: false,
      statusMessage: 'no degradation detected',
      estimatedRulDays: null,
      confidenceInterval80: null,
      growthRatePerDay: 0,
      rSquared: 0,
      currentVibrationMmS: currentVib,
      tripLimitMmS: tripLimit,
      failureProbability7DaysPct: 1.2,
      weibullParams: { shapeBeta: 2.4, scaleEtaHours: 6000 },
    };
  }

  // Construct time vector in days: 0, delta, 2*delta, ... (n-1)*delta
  const timePoints: number[] = [];
  for (let i = 0; i < n; i++) {
    timePoints.push(i * simTimeIntervalDays);
  }

  const fit = fitExponential(timePoints, vibrationHistory);

  // Check if meaningful positive degradation trend exists:
  // Growth rate must be positive, R^2 > 0.35, and vibration should be slightly elevated above nominal 1.8 mm/s
  const isElevated = currentVib >= 2.2;
  const hasStrongTrend = fit && fit.b > 0.015 && fit.r2 >= 0.35;

  if (!fit || !hasStrongTrend || !isElevated) {
    // Healthy baseline behavior
    return {
      assetId,
      hasDegradation: false,
      statusMessage: 'no degradation detected',
      estimatedRulDays: null,
      confidenceInterval80: null,
      growthRatePerDay: fit ? parseFloat((fit.b * 100).toFixed(2)) : 0,
      rSquared: fit ? fit.r2 : 0,
      currentVibrationMmS: parseFloat(currentVib.toFixed(2)),
      tripLimitMmS: tripLimit,
      failureProbability7DaysPct: 2.4,
      weibullParams: { shapeBeta: 2.4, scaleEtaHours: 6000 },
    };
  }

  const lastTime = timePoints[n - 1];

  // Solves for time t_trip: a * exp(b * t_trip) = tripLimit
  // ln(tripLimit) = ln(a) + b * t_trip => t_trip = (ln(tripLimit) - ln(a)) / b
  const lnTrip = Math.log(tripLimit);
  const lnA = Math.log(fit.a);

  let baselineRulDays = 0;
  if (fit.b > 0 && lnTrip > lnA) {
    const tTrip = (lnTrip - lnA) / fit.b;
    baselineRulDays = Math.max(0.1, tTrip - lastTime);
  } else {
    baselineRulDays = 0.1;
  }

  // Bootstrap 100 iterations on residuals to generate empirical 10th and 90th percentile CI
  const bootstrapRULs: number[] = [];
  const numBootstraps = 100;
  const residuals = fit.residuals;

  for (let b = 0; b < numBootstraps; b++) {
    // Create resampled log-values by adding randomly sampled residual to fitted values
    const resampledValues: number[] = [];
    for (let i = 0; i < n; i++) {
      const fittedLogVal = Math.log(fit.a) + fit.b * timePoints[i];
      const randomResidual = residuals[Math.floor(Math.random() * residuals.length)];
      resampledValues.push(Math.exp(fittedLogVal + randomResidual));
    }

    const bootFit = fitExponential(timePoints, resampledValues);
    if (bootFit && bootFit.b > 0) {
      const bootTTrip = (lnTrip - Math.log(bootFit.a)) / bootFit.b;
      const bootRul = Math.max(0.1, bootTTrip - lastTime);
      bootstrapRULs.push(bootRul);
    } else {
      bootstrapRULs.push(baselineRulDays);
    }
  }

  bootstrapRULs.sort((x, y) => x - y);
  const p10 = parseFloat(bootstrapRULs[Math.floor(numBootstraps * 0.10)].toFixed(1));
  const p90 = parseFloat(bootstrapRULs[Math.floor(numBootstraps * 0.90)].toFixed(1));

  // Two-parameter Weibull failure probability over the next 7 days (168 hours):
  // RUL in hours = baselineRulDays * 24
  // Characteristic life eta adjusted dynamically based on degradation velocity
  const beta = 2.8; // Accelerated wear shape parameter
  const eta = operatingHours + Math.max(24, baselineRulDays * 24);

  const t0 = operatingHours;
  const t7 = operatingHours + 7 * 24;

  // Conditional failure probability: P(t0 <= T <= t7 | T > t0) = 1 - exp(-((t7/eta)^beta - (t0/eta)^beta))
  const deltaWeibullExponent = Math.pow(t7 / eta, beta) - Math.pow(t0 / eta, beta);
  const conditionalFailureProb = 1 - Math.exp(-Math.max(0, deltaWeibullExponent));
  const failureProbability7DaysPct = parseFloat(
    Math.min(99.9, Math.max(1.0, conditionalFailureProb * 100)).toFixed(1)
  );

  return {
    assetId,
    hasDegradation: true,
    statusMessage: `Harmonic exponential bearing degradation active (R²=${fit.r2})`,
    estimatedRulDays: parseFloat(baselineRulDays.toFixed(1)),
    confidenceInterval80: {
      p10Days: p10,
      p90Days: p90,
    },
    growthRatePerDay: parseFloat((fit.b * 100).toFixed(2)),
    rSquared: fit.r2,
    currentVibrationMmS: parseFloat(currentVib.toFixed(2)),
    tripLimitMmS: tripLimit,
    failureProbability7DaysPct,
    weibullParams: {
      shapeBeta: beta,
      scaleEtaHours: Math.round(eta),
    },
  };
}
