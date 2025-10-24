# Usage Examples

This document provides practical examples of using the Trivial Function Filter.

## Example 1: Basic Analysis

Analyze the default input file and get scored output:

```bash
node src/index.js
```

**Output**: `analysis-with-code-scored.json` with importance scores added to each node.

## Example 2: View Samples

See examples of important vs trivial functions identified:

```bash
node src/index.js --show-samples
```

**Console Output**:
```
=== Sample Results ===

Top 5 Most Important:
1. [1.0] Method: __init__
   Factors: Long code (+0.15), Very many statements (+0.15), High complexity (+0.15)
2. [1.0] Method: add_api_websocket_route
   Factors: Substantial code (+0.10), Very many statements (+0.15), Business logic keywords (+0.20)

Top 5 Most Trivial:
1. [0.0] Function: isoformat
   Factors: Very short code (-0.15), Single statement (-0.10), Utility name pattern (-0.15)
2. [0.0] Method: __repr__
   Factors: Very short code (-0.15), Single statement (-0.10), Magic method (-0.10)
```

## Example 3: Filter to Important Functions Only

Get only functions with high importance (≥ 0.7):

```bash
node src/index.js --format filtered --threshold 0.7 -o important-functions.json
```

**Result**: `important-functions.json` containing only 209 important nodes.

## Example 4: Separate Trivial from Important

Split output into two lists:

```bash
node src/index.js --format separated --threshold 0.5 -o separated.json
```

**Output Structure**:
```json
{
  "important": [
    {"id": "...", "label": "add_api_route", "score": 0.95},
    {"id": "...", "label": "build_middleware_stack", "score": 1.0}
  ],
  "trivial": [
    {"id": "...", "label": "isoformat", "score": 0.0},
    {"id": "...", "label": "__repr__", "score": 0.0}
  ]
}
```

## Example 5: Include Detailed Analysis

Get full analysis details for each function:

```bash
node src/index.js --include-analysis -o detailed-analysis.json
```

**Output Node Structure**:
```json
{
  "id": "code:fastapi/routing.py:add_api_route:123",
  "label": "add_api_route",
  "type": "Method",
  "importance_score": 0.95,
  "analysis": {
    "metrics": {
      "codeLines": 15,
      "statementCount": 8,
      "cyclomaticComplexity": 3,
      "returnCount": 1
    },
    "patterns": {
      "matchesUtilityName": false,
      "hasBusinessLogicKeywords": true,
      "matchesImportantPattern": true
    },
    "scoreExplanation": [
      "Long code (+0.15)",
      "Very many statements (+0.15)",
      "Business logic keywords (+0.20)"
    ]
  }
}
```

## Example 6: Custom Threshold

Use a more aggressive threshold to filter more functions:

```bash
node src/index.js --format filtered --threshold 0.8 -o highly-important.json
```

**Result**: Filters to only the most critical functions.

## Example 7: Analyze Custom File

Analyze a different JSON file:

```bash
node src/index.js -i my-codebase-analysis.json -o my-results.json
```

## Example 8: Programmatic Usage

Use the analyzer in your own JavaScript code:

```javascript
import { analyzeGraph, filterByImportance } from './src/analyzer.js';
import fs from 'fs';

// Read input
const data = JSON.parse(fs.readFileSync('analysis-with-code.json'));
const nodes = data.analysisData.graphNodes;

// Analyze
const analyzed = analyzeGraph(nodes);

// Filter to important functions only
const important = filterByImportance(analyzed, 0.7);

// Find trivial functions for review
const trivial = analyzed.filter(n => n.importance_score < 0.3);

console.log(`Found ${trivial.length} trivial functions:`);
trivial.forEach(node => {
  console.log(`- ${node.label} (${node.type}): ${node.importance_score}`);
});
```

## Example 9: Integration with Code Review

Use in a code review pipeline:

```bash
#!/bin/bash

# Analyze codebase
node src/index.js -i codebase-snapshot.json -o analyzed.json

# Extract trivial functions for review
node -e "
const data = require('./analyzed.json');
const trivial = data.analysisData.graphNodes
  .filter(n => n.importance_score < 0.2 && n.type !== 'File')
  .map(n => n.id);
console.log('Trivial functions to review:');
trivial.forEach(id => console.log(id));
" > trivial-functions.txt

# Review candidates for removal or simplification
cat trivial-functions.txt
```

## Example 10: Compare Thresholds

Analyze with different thresholds to find the right balance:

```bash
# Conservative (keep more)
node src/index.js -f filtered -t 0.3 -o conservative.json

# Moderate (default)
node src/index.js -f filtered -t 0.5 -o moderate.json

# Aggressive (filter more)
node src/index.js -f filtered -t 0.7 -o aggressive.json

# Compare counts
echo "Conservative: $(node -e "console.log(require('./conservative.json').analysisData.graphNodes.length)")"
echo "Moderate: $(node -e "console.log(require('./moderate.json').analysisData.graphNodes.length)")"
echo "Aggressive: $(node -e "console.log(require('./aggressive.json').analysisData.graphNodes.length)")"
```

## Real-World Use Cases

### Use Case 1: Focusing Code Review

Focus human reviewers on important business logic:

```bash
node src/index.js --format filtered --threshold 0.7 \
  --include-analysis -o review-priority.json
```

Review the high-importance functions first.

### Use Case 2: Documentation Prioritization

Identify functions that need documentation:

```bash
node -e "
const data = require('./analysis-scored.json');
const needsDocs = data.analysisData.graphNodes
  .filter(n => n.importance_score >= 0.7 && n.analysis.metrics.docstringLines < 3)
  .map(n => ({label: n.label, score: n.importance_score}));
console.log('Important functions needing docs:', needsDocs);
"
```

### Use Case 3: Refactoring Candidates

Find complex functions that might need refactoring:

```bash
node -e "
const data = require('./analysis-scored.json');
const complex = data.analysisData.graphNodes
  .filter(n => n.analysis.metrics.cyclomaticComplexity > 10)
  .sort((a, b) => b.analysis.metrics.cyclomaticComplexity - a.analysis.metrics.cyclomaticComplexity)
  .slice(0, 10);
console.log('Most complex functions:');
complex.forEach(n => console.log(\`- \${n.label}: complexity \${n.analysis.metrics.cyclomaticComplexity}\`));
"
```

### Use Case 4: Test Coverage Planning

Identify important functions for test prioritization:

```bash
node src/index.js --format filtered --threshold 0.8 -o test-priority.json
```

Ensure these high-importance functions have comprehensive tests.

## Performance Tips

### For Large Codebases

If analyzing very large codebases (1000+ nodes):

```bash
# Process in batches
node -e "
const fs = require('fs');
const data = JSON.parse(fs.readFileSync('large-codebase.json'));
const batchSize = 100;
const nodes = data.analysisData.graphNodes;

for (let i = 0; i < nodes.length; i += batchSize) {
  const batch = nodes.slice(i, i + batchSize);
  fs.writeFileSync(\`batch-\${i}.json\`, JSON.stringify({analysisData: {graphNodes: batch}}));
}
"

# Analyze each batch
for file in batch-*.json; do
  node src/index.js -i "$file" -o "scored-$file"
done
```

### Memory Optimization

For memory-constrained environments, use filtered output:

```bash
# Don't include full analysis in output
node src/index.js --format filtered --threshold 0.5 -o filtered-only.json
```

## Testing Your Integration

Verify the tool works with your data:

```bash
# Run tests
npm test

# Analyze small sample
node src/index.js -i sample.json -o sample-results.json -s

# Check output
node -e "
const data = require('./sample-results.json');
console.log('Total nodes:', data.analysisData.graphNodes.length);
console.log('Statistics:', data.metadata.statistics);
"
```

## Troubleshooting

### Issue: NaN scores

**Solution**: Ensure input JSON has proper format with code field:
```bash
node -e "
const data = require('./input.json');
console.log('First node:', data.analysisData.graphNodes[0]);
"
```

### Issue: All functions scored as trivial

**Possible cause**: Code field might be empty or malformed
```bash
node -e "
const data = require('./input.json');
const noCode = data.analysisData.graphNodes.filter(n => !n.code || n.code.trim() === '');
console.log('Nodes without code:', noCode.length);
"
```

### Issue: Unexpected scores

**Debug with detailed analysis**:
```bash
node src/index.js --include-analysis -s
```

Review the `scoreExplanation` field to understand why a function got its score.

