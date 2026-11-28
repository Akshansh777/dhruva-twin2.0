/**
 * Model A: Isolation Forest (Pure TypeScript Implementation)
 * 
 * Plain-English Explanation:
 * An Isolation Forest detects anomalies based on the concept of isolation rather than distance or density.
 * Because anomalies are rare and quantitatively distinct, they require fewer random partitioning splits
 * to isolate into individual leaf nodes compared to normal cluster points.
 * 
 * - Normal points: Reside deep inside the decision trees (long path length).
 * - Anomalous points: Get isolated near the top of the trees (short path length).
 * 
 * The average path length over an ensemble of random trees is normalized using the average path length of
 * an unsuccessful search in a Binary Search Tree (BST), producing an anomaly score bounded in [0, 1].
 */

export interface IsolationTreeNode {
  splitFeature?: number;
  splitValue?: number;
  left?: IsolationTreeNode;
  right?: IsolationTreeNode;
  size?: number; // Leaf node sample count
}

export interface FeatureContribution {
  featureIndex: number;
  featureName: string;
  observedValue: number;
  baselineMean: number;
  baselineStd: number;
  zScore: number;
  relativeImportancePct: number;
}

export type AnomalySeverity = 'NORMAL' | 'WATCH' | 'WARNING' | 'CRITICAL';

export interface AnomalyAssessment {
  assetId: string;
  rawScore: number;       // Anomaly score in [0, 1]
  severity: AnomalySeverity;
  isPersistentAlert: boolean;
  consecutiveAlertTicks: number;
  contributions: FeatureContribution[];
  topContributors: string[];
}

/**
 * Euler-Mascheroni constant for BST average path length
 */
const EULER_MASCHERONI = 0.5772156649;

/**
 * Average path length of an unsuccessful search in a Binary Search Tree (BST)
 * c(n) = 2 * (ln(n - 1) + 0.5772156649) - (2 * (n - 1) / n)
 */
export function cFactor(n: number): number {
  if (n <= 1) return 1;
  if (n === 2) return 1;
  return 2 * (Math.log(n - 1) + EULER_MASCHERONI) - (2 * (n - 1)) / n;
}

export class IsolationTree {
  public root: IsolationTreeNode;

  constructor(data: number[][], currentHeight: number, maxHeight: number) {
    this.root = this.buildTree(data, currentHeight, maxHeight);
  }

  private buildTree(data: number[][], currentHeight: number, maxHeight: number): IsolationTreeNode {
    const numSamples = data.length;
    if (currentHeight >= maxHeight || numSamples <= 1) {
      return { size: numSamples };
    }

    const numFeatures = data[0].length;
    // Pick random feature
    const splitFeature = Math.floor(Math.random() * numFeatures);

    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < numSamples; i++) {
      const val = data[i][splitFeature];
      if (val < min) min = val;
      if (val > max) max = val;
    }

    // If all feature values are identical, terminate as leaf
    if (min === max) {
      return { size: numSamples };
    }

    // Pick uniform random split value
    const splitValue = min + Math.random() * (max - min);

    const leftData: number[][] = [];
    const rightData: number[][] = [];

    for (let i = 0; i < numSamples; i++) {
      if (data[i][splitFeature] < splitValue) {
        leftData.push(data[i]);
      } else {
        rightData.push(data[i]);
      }
    }

    return {
      splitFeature,
      splitValue,
      left: this.buildTree(leftData, currentHeight + 1, maxHeight),
      right: this.buildTree(rightData, currentHeight + 1, maxHeight),
    };
  }

  /**
   * Calculate path length h(x) of sample x through this tree
   */
  public pathLength(x: number[], node: IsolationTreeNode, currentPath: number): number {
    if (!node.left || !node.right || node.size !== undefined) {
      // Leaf node adjustment: add expected path length of remaining sub-cluster
      const size = node.size || 1;
      return currentPath + (size > 1 ? cFactor(size) : 0);
    }

    const feature = node.splitFeature!;
    const value = node.splitValue!;

    if (x[feature] < value) {
      return this.pathLength(x, node.left, currentPath + 1);
    } else {
      return this.pathLength(x, node.right, currentPath + 1);
    }
  }
}

export class IsolationForest {
  private trees: IsolationTree[] = [];
  private numTrees: number;
  private subSampleSize: number;
  private baselineMeans: number[] = [];
  private baselineStds: number[] = [];
  private featureLabels: string[] = [];

  // Persistence buffer for consecutive alert ticks
  private consecutiveElevatedTicks: number = 0;
  private persistenceThresholdTicks: number = 3;

  constructor(numTrees: number = 40, subSampleSize: number = 256, persistenceThresholdTicks: number = 3) {
    this.numTrees = numTrees;
    this.subSampleSize = subSampleSize;
    this.persistenceThresholdTicks = persistenceThresholdTicks;
  }

  /**
   * Fit Isolation Forest on baseline healthy dataset
   */
  public fit(trainingData: number[][], featureLabels: string[] = []) {
    this.featureLabels = featureLabels;
    const n = trainingData.length;
    if (n === 0) return;

    const numFeatures = trainingData[0].length;

    // Calculate baseline means and standard deviations for z-score feature contribution
    this.baselineMeans = new Array(numFeatures).fill(0);
    this.baselineStds = new Array(numFeatures).fill(0);

    for (let f = 0; f < numFeatures; f++) {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += trainingData[i][f];
      this.baselineMeans[f] = sum / n;

      let varianceSum = 0;
      for (let i = 0; i < n; i++) {
        varianceSum += Math.pow(trainingData[i][f] - this.baselineMeans[f], 2);
      }
      this.baselineStds[f] = Math.sqrt(varianceSum / n) || 1e-4;
    }

    const effectiveSampleSize = Math.min(n, this.subSampleSize);
    const maxHeight = Math.ceil(Math.log2(effectiveSampleSize));

    this.trees = [];
    for (let t = 0; t < this.numTrees; t++) {
      // Subsample with replacement
      const sample: number[][] = [];
      for (let s = 0; s < effectiveSampleSize; s++) {
        const randIdx = Math.floor(Math.random() * n);
        sample.push(trainingData[randIdx]);
      }
      this.trees.push(new IsolationTree(sample, 0, maxHeight));
    }
  }

  /**
   * Score a single feature vector in [0, 1]
   */
  public score(x: number[]): number {
    if (this.trees.length === 0) return 0;

    let totalPath = 0;
    for (const tree of this.trees) {
      totalPath += tree.pathLength(x, tree.root, 0);
    }
    const avgPath = totalPath / this.trees.length;
    const c = cFactor(this.subSampleSize);

    // Standard Isolation Forest anomaly score: s(x, n) = 2^(-E(h(x)) / c(n))
    return Math.pow(2, -avgPath / c);
  }

  /**
   * Compute ranked per-feature contributions using z-score relative to healthy baseline
   */
  public computeContributions(x: number[]): FeatureContribution[] {
    const contributions: FeatureContribution[] = [];
    let totalAbsZ = 0;

    for (let f = 0; f < x.length; f++) {
      const mean = this.baselineMeans[f] || 0;
      const std = this.baselineStds[f] || 1;
      const z = (x[f] - mean) / std;
      const absZ = Math.abs(z);
      totalAbsZ += absZ;

      contributions.push({
        featureIndex: f,
        featureName: this.featureLabels[f] || `Feature ${f}`,
        observedValue: parseFloat(x[f].toFixed(3)),
        baselineMean: parseFloat(mean.toFixed(3)),
        baselineStd: parseFloat(std.toFixed(3)),
        zScore: parseFloat(z.toFixed(2)),
        relativeImportancePct: 0, // Populated next
      });
    }

    // Normalize into relative percentage contributions
    if (totalAbsZ > 0) {
      for (const item of contributions) {
        item.relativeImportancePct = parseFloat(((Math.abs(item.zScore) / totalAbsZ) * 100).toFixed(1));
      }
    }

    // Rank descending by magnitude of z-score deviation
    contributions.sort((a, b) => Math.abs(b.zScore) - Math.abs(a.zScore));
    return contributions;
  }

  /**
   * Full assessment with persistence logic and severity tier mapping
   */
  public assess(assetId: string, x: number[]): AnomalyAssessment {
    const rawScore = parseFloat(this.score(x).toFixed(3));
    const contributions = this.computeContributions(x);

    // Persistence logic: threshold is 0.58
    if (rawScore >= 0.58) {
      this.consecutiveElevatedTicks++;
    } else {
      this.consecutiveElevatedTicks = Math.max(0, this.consecutiveElevatedTicks - 1);
    }

    const isPersistentAlert = this.consecutiveElevatedTicks >= this.persistenceThresholdTicks;

    // Severity Tiers: NORMAL / WATCH / WARNING / CRITICAL
    let severity: AnomalySeverity = 'NORMAL';
    if (rawScore >= 0.78 && isPersistentAlert) {
      severity = 'CRITICAL';
    } else if (rawScore >= 0.65 && isPersistentAlert) {
      severity = 'WARNING';
    } else if (rawScore >= 0.55 || this.consecutiveElevatedTicks >= 2) {
      severity = 'WATCH';
    } else {
      severity = 'NORMAL';
    }

    const topContributors = contributions
      .slice(0, 3)
      .filter((c) => Math.abs(c.zScore) > 1.2)
      .map((c) => `${c.featureName} (z=${c.zScore > 0 ? '+' : ''}${c.zScore})`);

    return {
      assetId,
      rawScore,
      severity,
      isPersistentAlert,
      consecutiveAlertTicks: this.consecutiveElevatedTicks,
      contributions,
      topContributors: topContributors.length > 0 ? topContributors : ['All metrics within baseline'],
    };
  }

  public resetPersistence() {
    this.consecutiveElevatedTicks = 0;
  }
}
