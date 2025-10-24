/**
 * Score calculation and normalization for function importance
 */

/**
 * Compute importance score based on multiple factors
 * Returns a score between 0 (trivial) and 1 (important)
 * 
 * @param {Object} analysis - Analysis results containing metrics, patterns, and context
 * @returns {number} - Importance score between 0 and 1
 */
export function computeImportanceScore(analysis) {
  const {
    metrics,
    patterns,
    context,
    type,
  } = analysis;

  // Non-code nodes get neutral scores
  if (type === 'File' || type === 'Folder' || type === 'Workspace') {
    return {
      score: 0.5,
      adjustments: ['Non-executable node (neutral)'],
    };
  }

  // Classes get higher base importance
  if (type === 'Class') {
    return {
      score: 0.75,
      adjustments: ['Class definition (high base importance)'],
    };
  }

  // Start with base score
  let score = 0.5;
  let adjustments = [];

  // === COMPLEXITY FACTORS ===
  
  // Code lines factor (more code = more important, but with diminishing returns)
  if (metrics.codeLines <= 1) {
    score -= 0.15;
    adjustments.push('Very short code (-0.15)');
  } else if (metrics.codeLines <= 3) {
    score -= 0.05;
    adjustments.push('Short code (-0.05)');
  } else if (metrics.codeLines >= 20) {
    score += 0.15;
    adjustments.push('Long code (+0.15)');
  } else if (metrics.codeLines >= 10) {
    score += 0.10;
    adjustments.push('Substantial code (+0.10)');
  }

  // Statement count (more statements = more logic)
  if (metrics.statementCount <= 1) {
    score -= 0.10;
    adjustments.push('Single statement (-0.10)');
  } else if (metrics.statementCount >= 10) {
    score += 0.15;
    adjustments.push('Very many statements (+0.15)');
  } else if (metrics.statementCount >= 5) {
    score += 0.10;
    adjustments.push('Many statements (+0.10)');
  }

  // Cyclomatic complexity (higher complexity = more important)
  if (metrics.cyclomaticComplexity === 1) {
    score -= 0.10;
    adjustments.push('No branching (-0.10)');
  } else if (metrics.cyclomaticComplexity >= 10) {
    score += 0.20;
    adjustments.push('Very high complexity (+0.20)');
  } else if (metrics.cyclomaticComplexity >= 5) {
    score += 0.15;
    adjustments.push('High complexity (+0.15)');
  } else if (metrics.cyclomaticComplexity >= 2) {
    score += 0.05;
    adjustments.push('Some branching (+0.05)');
  }

  // Nesting depth (deeper nesting = more complex logic)
  if (metrics.maxNestingDepth === 0) {
    score -= 0.05;
    adjustments.push('No nesting (-0.05)');
  } else if (metrics.maxNestingDepth >= 3) {
    score += 0.10;
    adjustments.push('Deep nesting (+0.10)');
  }

  // === PATTERN FACTORS ===

  // Utility name patterns (strong indicator of utility function)
  if (patterns.matchesUtilityName) {
    score -= 0.15;
    adjustments.push('Utility name pattern (-0.15)');
  }

  // Trivial code patterns
  if (patterns.matchesTrivialPattern) {
    score -= 0.20;
    adjustments.push('Trivial code pattern (-0.20)');
  }

  // Important code patterns
  if (patterns.matchesImportantPattern) {
    score += 0.15;
    adjustments.push('Important code pattern (+0.15)');
  }

  // Simple wrapper detection
  if (patterns.isWrapper) {
    score -= 0.15;
    adjustments.push('Simple wrapper (-0.15)');
  }

  // Single return statement (often trivial)
  if (metrics.returnCount === 1 && metrics.statementCount <= 2) {
    score -= 0.10;
    adjustments.push('Single return, few statements (-0.10)');
  }

  // Multiple returns (more complex logic)
  if (metrics.returnCount >= 3) {
    score += 0.10;
    adjustments.push('Multiple returns (+0.10)');
  }

  // === SEMANTIC FACTORS ===

  // Business logic keywords
  if (patterns.hasBusinessLogicKeywords) {
    score += 0.20;
    adjustments.push('Business logic keywords (+0.20)');
  }

  // Utility keywords
  if (patterns.hasUtilityKeywords) {
    score -= 0.10;
    adjustments.push('Utility keywords (-0.10)');
  }

  // Docstring length (longer docs suggest important functions)
  if (metrics.docstringLines >= 15) {
    score += 0.15;
    adjustments.push('Extensive documentation (+0.15)');
  } else if (metrics.docstringLines >= 5) {
    score += 0.10;
    adjustments.push('Detailed documentation (+0.10)');
  }

  // === CONTEXT FACTORS ===

  // Internal/private functions (marked with _)
  if (context.isPrivate) {
    score -= 0.05;
    adjustments.push('Private function (-0.05)');
  }

  // Magic methods (dunder methods)
  if (context.isMagicMethod) {
    score -= 0.10;
    adjustments.push('Magic method (-0.10)');
  }

  // Decorator functions (often trivial wrappers)
  if (context.label && context.label.toLowerCase() === 'decorator') {
    score -= 0.15;
    adjustments.push('Decorator function (-0.15)');
  }

  // === CONSERVATIVE ADJUSTMENTS ===
  
  // If there's ANY complexity but utility patterns, be conservative
  if (patterns.matchesUtilityName && metrics.cyclomaticComplexity >= 3) {
    score += 0.10;
    adjustments.push('Utility name but complex logic (+0.10)');
  }

  // Very short but has branches - might be important logic
  if (metrics.codeLines <= 3 && metrics.cyclomaticComplexity >= 2) {
    score += 0.15;
    adjustments.push('Short but branching logic (+0.15)');
  }

  // Normalize score to [0, 1] range
  score = Math.max(0, Math.min(1, score));

  return {
    score: Number(score.toFixed(3)),
    adjustments,
  };
}

/**
 * Classify importance level based on score
 */
export function classifyImportance(score) {
  if (score >= 0.7) return 'high';
  if (score >= 0.5) return 'medium';
  if (score >= 0.3) return 'low';
  return 'trivial';
}

/**
 * Get human-readable explanation for score
 */
export function explainScore(score, adjustments) {
  const level = classifyImportance(score);
  const levelDescriptions = {
    high: 'Important business logic or core functionality',
    medium: 'Moderately important, likely business-relevant',
    low: 'Utility function with some complexity',
    trivial: 'Simple utility or helper function',
  };

  return {
    level,
    description: levelDescriptions[level],
    score,
    adjustments,
  };
}

