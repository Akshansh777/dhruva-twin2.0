/**
 * Feature Extraction Engine for Asset Telemetry
 * Calculates statistical time-domain and trend features over rolling windows.
 * Plain-English: Computes moments (mean, std, kurtosis), energy (RMS), and trends (slope, rate of change)
 * to convert raw sensor streams into informative health indicators for anomaly and degradation models.
 */

export interface FeatureVector {
  mean: number;
  std: number;
  rms: number;
  slope: number;        // Linear regression trend over window
  kurtosis: number;     // Spikiness indicator for bearing impact detection
  rateOfChange: number; // Delta per unit time
}

export interface AssetFeatures {
  assetId: string;
  timestamp: number;
  features: {
    vibration: FeatureVector;
    bearingTemp?: FeatureVector;
    load?: FeatureVector;
  };
  /** Flattened feature array used as input vector for ML models */
  rawVector: number[];
  featureLabels: string[];
}

/**
 * Calculates mean of an array
 */
export function calculateMean(values: number[]): number {
  if (values.length === 0) return 0;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return sum / values.length;
}

/**
 * Calculates standard deviation
 */
export function calculateStd(values: number[], mean?: number): number {
  if (values.length < 2) return 0;
  const m = mean !== undefined ? mean : calculateMean(values);
  const variance = values.reduce((acc, v) => acc + Math.pow(v - m, 2), 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Calculates Root Mean Square (RMS) - vital for ISO vibration severity
 */
export function calculateRMS(values: number[]): number {
  if (values.length === 0) return 0;
  const sumSquares = values.reduce((acc, v) => acc + v * v, 0);
  return Math.sqrt(sumSquares / values.length);
}

/**
 * Linear regression slope: m = (N*sum(xy) - sum(x)*sum(y)) / (N*sum(x^2) - (sum(x))^2)
 */
export function calculateSlope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;

  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumX2 += i * i;
  }

  const denominator = n * sumX2 - sumX * sumX;
  if (denominator === 0) return 0;
  return (n * sumXY - sumX * sumY) / denominator;
}

/**
 * Excess Kurtosis: measures the "tailedness" / spikiness of vibration signals.
 * Rolling element bearing fatigue produces high kurtosis due to periodic shock impacts.
 */
export function calculateKurtosis(values: number[], mean?: number, std?: number): number {
  const n = values.length;
  if (n < 4) return 0;
  const m = mean !== undefined ? mean : calculateMean(values);
  const s = std !== undefined ? std : calculateStd(values, m);

  if (s === 0) return 0;

  const fourthMoment = values.reduce((acc, v) => acc + Math.pow((v - m) / s, 4), 0) / n;
  // Excess kurtosis (normal distribution = 0)
  return fourthMoment - 3;
}

/**
 * Instantaneous rate of change between first and last window elements
 */
export function calculateRateOfChange(values: number[]): number {
  if (values.length < 2) return 0;
  return (values[values.length - 1] - values[0]) / values.length;
}

/**
 * Extracts full feature vector from a scalar history window
 */
export function extractScalarFeatures(values: number[]): FeatureVector {
  if (values.length === 0) {
    return { mean: 0, std: 0, rms: 0, slope: 0, kurtosis: 0, rateOfChange: 0 };
  }
  const mean = calculateMean(values);
  const std = calculateStd(values, mean);
  const rms = calculateRMS(values);
  const slope = calculateSlope(values);
  const kurtosis = calculateKurtosis(values, mean, std);
  const rateOfChange = calculateRateOfChange(values);

  return {
    mean: parseFloat(mean.toFixed(3)),
    std: parseFloat(std.toFixed(3)),
    rms: parseFloat(rms.toFixed(3)),
    slope: parseFloat(slope.toFixed(4)),
    kurtosis: parseFloat(kurtosis.toFixed(3)),
    rateOfChange: parseFloat(rateOfChange.toFixed(4)),
  };
}

/**
 * Extracts structured multi-sensor asset features and flattened array for ML ingestion
 */
export function extractAssetFeatures(
  assetId: string,
  vibrationHistory: number[],
  tempHistory?: number[],
  loadHistory?: number[],
  timestamp: number = Date.now()
): AssetFeatures {
  const vibFeatures = extractScalarFeatures(vibrationHistory);
  const tempFeatures = tempHistory && tempHistory.length > 0 ? extractScalarFeatures(tempHistory) : undefined;
  const loadFeatures = loadHistory && loadHistory.length > 0 ? extractScalarFeatures(loadHistory) : undefined;

  const rawVector: number[] = [
    vibFeatures.mean,
    vibFeatures.std,
    vibFeatures.rms,
    vibFeatures.slope,
    vibFeatures.kurtosis,
    vibFeatures.rateOfChange,
  ];

  const featureLabels: string[] = [
    'Vib Mean',
    'Vib Std',
    'Vib RMS',
    'Vib Slope',
    'Vib Kurtosis',
    'Vib RoC',
  ];

  if (tempFeatures) {
    rawVector.push(
      tempFeatures.mean,
      tempFeatures.std,
      tempFeatures.rms,
      tempFeatures.slope,
      tempFeatures.rateOfChange
    );
    featureLabels.push(
      'Temp Mean',
      'Temp Std',
      'Temp RMS',
      'Temp Slope',
      'Temp RoC'
    );
  }

  if (loadFeatures) {
    rawVector.push(loadFeatures.mean, loadFeatures.std);
    featureLabels.push('Load Mean', 'Load Std');
  }

  return {
    assetId,
    timestamp,
    features: {
      vibration: vibFeatures,
      bearingTemp: tempFeatures,
      load: loadFeatures,
    },
    rawVector,
    featureLabels,
  };
}
