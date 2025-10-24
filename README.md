# Trivial Function Filter

A static analysis service that automatically identifies and filters trivial utility functions from codebases using multi-factor analysis. Designed to reduce noise in code analysis tools by distinguishing business logic from utility functions.

## Overview

In large repositories, many functions are simple helpers (formatters, parsers, getters/setters, type checkers) that create noise when analyzing codebases. This tool uses static analysis techniques to automatically identify and score functions based on their importance, helping focus analysis on meaningful business logic.

## Features

- **Static Analysis**: No LLM usage, pure static code analysis
- **Multi-Factor Scoring**: Combines complexity metrics, pattern recognition, and semantic signals
- **Conservative by Design**: Minimizes false positives to avoid filtering important logic
- **Configurable**: Adjustable thresholds and output formats
- **Fast**: Processes hundreds of functions in seconds

## Installation

```bash
npm install
```

## Usage

### Basic Usage

```bash
node src/index.js
```

By default, reads `analysis-with-code.json` and outputs `analysis-with-code-scored.json`.

### Command Line Options

```bash
node src/index.js [options] [input-file]

Options:
  -h, --help                  Show help message
  -i, --input <file>          Input JSON file (default: analysis-with-code.json)
  -o, --output <file>         Output file (default: input-scored.json)
  -f, --format <type>         Output format: enhanced, filtered, separated
  -t, --threshold <number>    Importance threshold 0-1 (default: 0.5)
  -a, --include-analysis      Include detailed analysis in output
  -s, --show-samples          Print sample results to console
  -v, --verbose               Verbose error output
```

### Output Formats

**Enhanced** (default): Adds `importance_score` field to each node
```bash
node src/index.js --format enhanced
```

**Filtered**: Only returns nodes above threshold
```bash
node src/index.js --format filtered --threshold 0.6
```

**Separated**: Splits into important and trivial lists
```bash
node src/index.js --format separated --threshold 0.5
```

### Examples

```bash
# Analyze with default settings
node src/index.js analysis-with-code.json

# Filter to only important functions (score >= 0.7)
node src/index.js -f filtered -t 0.7 -o important-only.json

# Separate trivial from important with detailed analysis
node src/index.js -f separated -a -s

# Analyze with custom threshold and show samples
node src/index.js --threshold 0.6 --show-samples
```

## How It Works

### Scoring Algorithm

The system assigns each function an importance score from 0 (trivial) to 1 (important) using multiple factors:

#### 1. Complexity Metrics
- **Lines of Code**: More code generally indicates more functionality
- **Cyclomatic Complexity**: Branches, loops, conditions increase importance
- **Statement Count**: More statements suggest more logic
- **Nesting Depth**: Deeper nesting indicates complexity

#### 2. Pattern Recognition
- **Naming Patterns**: Functions matching `get_*`, `set_*`, `is_*`, `format_*` are likely utilities
- **Wrapper Detection**: Single-line delegation to another function
- **Trivial Patterns**: Simple returns, single isinstance checks
- **Important Patterns**: Try-except blocks, async operations, multiple conditions

#### 3. Semantic Analysis
- **Business Logic Keywords**: `route`, `api`, `request`, `validate`, `process`, `handle`
- **Utility Keywords**: `logger`, `format`, `parse`, `encode`, `cast`, `strip`
- **Documentation**: Longer docstrings suggest important functions

#### 4. Context Signals
- **Private Functions**: Functions starting with `_` (slightly lower importance)
- **Magic Methods**: Python dunder methods like `__init__`, `__repr__`
- **Class Definitions**: Classes get higher base importance

### Score Calculation

Starting from a base score of 0.5 (neutral), the system applies weighted adjustments:

```javascript
Base: 0.5
+ Complexity factors: +0.05 to +0.20
- Utility patterns: -0.05 to -0.20
+ Business logic keywords: +0.20
+ Important code patterns: +0.15
- Trivial patterns: -0.20
= Final score: 0.0 to 1.0 (normalized)
```

### Importance Levels

- **High (0.7-1.0)**: Core business logic, API handlers, complex algorithms
- **Medium (0.5-0.7)**: Moderately important supporting functions
- **Low (0.3-0.5)**: Utility functions with some complexity
- **Trivial (0.0-0.3)**: Simple helpers, getters, formatters

## Input Format

The tool expects JSON in this format:

```json
{
  "analysisData": {
    "graphNodes": [
      {
        "id": "unique-id",
        "label": "function_name",
        "type": "Function|Method|Class",
        "code": "def function_name():\n    ..."
      }
    ]
  }
}
```

## Output Format

### Enhanced Format

```json
{
  "analysisData": {
    "graphNodes": [
      {
        "id": "unique-id",
        "label": "function_name",
        "type": "Function",
        "importance_score": 0.85,
        "analysis": {
          "metrics": { ... },
          "patterns": { ... },
          "scoreExplanation": [...]
        }
      }
    ]
  },
  "metadata": {
    "analyzedAt": "2025-10-24T...",
    "statistics": { ... }
  }
}
```

### Separated Format

```json
{
  "important": [...],
  "trivial": [...],
  "metadata": {
    "threshold": 0.5,
    "statistics": { ... }
  }
}
```

## Validation Results

### FastAPI Repository Analysis

Analyzed 291 nodes from FastAPI codebase:

**Score Distribution:**
- Mean: 0.745
- Median: 0.750
- Range: 0.000 - 1.000

**Importance Levels:**
- High (≥0.7): 209 nodes (72%)
- Medium (0.5-0.7): 56 nodes (19%)
- Low (0.3-0.5): 14 nodes (5%)
- Trivial (<0.3): 12 nodes (4%)

**Correctly Identified as Trivial:**
- `isoformat` - Simple date formatter
- `__repr__` methods - String representation
- `get_path_param_names` - Simple getter
- Type checker functions

**Correctly Identified as Important:**
- `add_api_route` - Core routing logic
- `add_api_websocket_route` - WebSocket handling
- `build_middleware_stack` - Middleware setup
- FastAPI `__init__` - Application initialization

### Test Suite

All 22 tests passing, covering:
- Simple getters/setters
- Complex business logic
- Type checkers
- API route handlers
- Wrappers and formatters
- Edge cases (empty code, magic methods)

Run tests: `npm test`

## Approach & Reasoning

### Why This Works

1. **Conservative Design**: Multiple signals must agree before marking as trivial
   - Reduces false positives
   - Prefers keeping questionable functions

2. **Multi-Factor Analysis**: No single metric dominates
   - Combines structural, semantic, and contextual signals
   - Balances different indicators of importance

3. **Domain-Aware**: Understands web framework patterns
   - FastAPI-specific keywords (route, api, request)
   - Common Python patterns (decorators, magic methods)

4. **Tunable**: Adjustable weights and thresholds
   - Can be customized for different codebases
   - Threshold selection affects precision/recall tradeoff

### Trade-offs & Limitations

**Limitations:**
- No semantic understanding of logic correctness
- Cannot detect trivial logic hidden in complex syntax
- Python-specific patterns (would need adaptation for other languages)
- Depends on naming conventions being followed

**Assumptions:**
- Code follows common Python conventions
- Function names reflect their purpose
- Business logic is typically more complex than utilities
- Documentation correlates with importance

**Trade-offs:**
- Conservative approach may retain some noise
- Prioritizes avoiding false positives over maximum noise reduction
- Static analysis cannot understand runtime behavior
- Short but critical functions might be undervalued

### When It Works Best

✅ **Good for:**
- Large Python codebases with many helper functions
- Identifying genuinely trivial utilities (formatters, simple getters)
- Reducing noise in code analysis tools
- Finding candidates for manual review

❌ **Less effective for:**
- Code with unconventional naming
- Domain-specific logic that looks like utilities
- Very short but critical functions
- Code with minimal structural patterns

## Architecture

```
src/
  analyzer.js         - Main analysis engine, orchestrates all components
  parser.js           - Code metrics extraction (LOC, complexity, etc.)
  patterns.js         - Pattern definitions (utility vs business logic)
  scorer.js           - Score calculation and normalization
  index.js            - CLI interface

tests/
  test-analyzer.js    - Comprehensive test suite
```

### Key Functions

**analyzer.js:**
- `analyzeNode(node)` - Analyze single function
- `analyzeGraph(nodes)` - Analyze all nodes
- `getAnalysisStats(nodes)` - Calculate statistics

**parser.js:**
- `extractMetrics(code)` - Extract LOC, statements, etc.
- `calculateCyclomaticComplexity(code)` - Count decision points
- `isSimpleWrapper(code)` - Detect delegation patterns

**scorer.js:**
- `computeImportanceScore(analysis)` - Multi-factor scoring
- `classifyImportance(score)` - Classify into levels

## Metrics & Performance

### Complexity Metrics

- **Cyclomatic Complexity**: Counts if/elif/for/while/except/and/or
- **Statement Count**: Meaningful code lines (excluding comments, docstrings, definitions)
- **Nesting Depth**: Maximum indentation level
- **LOC**: Lines of code (total, code, comments, docstring, blank)

### Performance

- Analyzes 291 FastAPI nodes in < 1 second
- Memory efficient (streaming JSON not required for typical codebases)
- No external dependencies or API calls

## Future Improvements

Potential enhancements:
- Machine learning model trained on labeled examples
- Call graph analysis to detect rarely-used functions
- Historical change analysis (frequently modified = important)
- Test coverage correlation
- Multi-language support
- Configuration file for custom patterns and weights

## License

MIT

## Contributing

Contributions welcome! Areas for improvement:
- Additional language support
- More sophisticated pattern detection
- ML-based classification
- Performance optimizations
- Better handling of edge cases

