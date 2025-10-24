/**
 * Main analyzer that combines all analysis techniques
 */

import {
  extractMetrics,
  calculateCyclomaticComplexity,
  countReturnStatements,
  extractDocstring,
  isSimpleWrapper,
} from './parser.js';

import {
  matchesUtilityPattern,
  containsBusinessLogicKeywords,
  containsUtilityKeywords,
  matchesTrivialPattern,
  matchesImportantPattern,
} from './patterns.js';

import { computeImportanceScore } from './scorer.js';

/**
 * Analyze a single node from the codebase
 * @param {Object} node - Node object with id, label, code, and type
 * @returns {Object} - Analysis results including importance score
 */
export function analyzeNode(node) {
  const { id, label, code, type } = node;

  // Extract metrics from code
  const metrics = extractMetrics(code);
  
  // Add additional metrics
  metrics.cyclomaticComplexity = calculateCyclomaticComplexity(code);
  metrics.returnCount = countReturnStatements(code);
  
  // Extract docstring
  const docstring = extractDocstring(code);
  
  // Detect patterns
  const patterns = {
    matchesUtilityName: matchesUtilityPattern(label),
    matchesTrivialPattern: matchesTrivialPattern(code || ''),
    matchesImportantPattern: matchesImportantPattern(code || ''),
    hasBusinessLogicKeywords: containsBusinessLogicKeywords((code || '') + ' ' + (label || '')),
    hasUtilityKeywords: containsUtilityKeywords((code || '') + ' ' + (label || '')),
    isWrapper: isSimpleWrapper(code),
  };

  // Extract context information
  const context = {
    label,
    isPrivate: label && label.startsWith('_') && !label.startsWith('__'),
    isMagicMethod: label && label.startsWith('__') && label.endsWith('__'),
  };

  // Compute importance score
  const scoreResult = computeImportanceScore({
    metrics,
    patterns,
    context,
    type,
  });

  return {
    id,
    label,
    type,
    importance_score: scoreResult.score,
    analysis: {
      metrics,
      patterns,
      context,
      scoreExplanation: scoreResult.adjustments,
      docstring: docstring.substring(0, 200), // First 200 chars
    },
  };
}

/**
 * Analyze all nodes in the graph
 * @param {Array} nodes - Array of node objects
 * @returns {Array} - Array of analyzed nodes with importance scores
 */
export function analyzeGraph(nodes) {
  if (!Array.isArray(nodes)) {
    throw new Error('Expected nodes to be an array');
  }

  return nodes.map(node => analyzeNode(node));
}

/**
 * Filter nodes by importance threshold
 * @param {Array} analyzedNodes - Nodes with importance scores
 * @param {number} threshold - Minimum importance score (0-1)
 * @returns {Array} - Filtered nodes above threshold
 */
export function filterByImportance(analyzedNodes, threshold = 0.5) {
  return analyzedNodes.filter(node => node.importance_score >= threshold);
}

/**
 * Get statistics about the analysis
 * @param {Array} analyzedNodes - Nodes with importance scores
 * @returns {Object} - Statistics object
 */
export function getAnalysisStats(analyzedNodes) {
  const scores = analyzedNodes
    .map(n => n.importance_score)
    .filter(s => typeof s === 'number' && !isNaN(s));
  
  const types = {};
  const importanceLevels = {
    trivial: 0,
    low: 0,
    medium: 0,
    high: 0,
  };

  analyzedNodes.forEach(node => {
    // Count by type
    types[node.type] = (types[node.type] || 0) + 1;

    // Count by importance level
    const score = node.importance_score;
    if (typeof score !== 'number' || isNaN(score)) {
      // Skip invalid scores
    } else if (score >= 0.7) {
      importanceLevels.high++;
    } else if (score >= 0.5) {
      importanceLevels.medium++;
    } else if (score >= 0.3) {
      importanceLevels.low++;
    } else {
      importanceLevels.trivial++;
    }
  });

  return {
    totalNodes: analyzedNodes.length,
    typeDistribution: types,
    importanceLevels,
    scoreStats: scores.length > 0 ? {
      min: Math.min(...scores).toFixed(3),
      max: Math.max(...scores).toFixed(3),
      mean: (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(3),
      median: calculateMedian(scores).toFixed(3),
    } : {
      min: 'N/A',
      max: 'N/A',
      mean: 'N/A',
      median: 'N/A',
    },
  };
}

/**
 * Calculate median of an array of numbers
 */
function calculateMedian(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

