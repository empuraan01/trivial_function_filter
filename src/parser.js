/**
 * Code parsing utilities for extracting structure and metrics from Python code
 */

/**
 * Extract basic metrics from code
 */
export function extractMetrics(code) {
  if (!code || typeof code !== 'string') {
    return {
      totalLines: 0,
      codeLines: 0,
      commentLines: 0,
      docstringLines: 0,
      blankLines: 0,
      statementCount: 0,
      maxNestingDepth: 0,
    };
  }

  const lines = code.split('\n');
  let codeLines = 0;
  let commentLines = 0;
  let docstringLines = 0;
  let blankLines = 0;
  let inDocstring = false;
  let docstringDelimiter = null;

  for (const line of lines) {
    const trimmed = line.trim();
    
    if (trimmed === '') {
      blankLines++;
      continue;
    }

    // Check for docstring start/end
    if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
      const delimiter = trimmed.startsWith('"""') ? '"""' : "'''";
      if (!inDocstring) {
        inDocstring = true;
        docstringDelimiter = delimiter;
        docstringLines++;
        // Check if docstring ends on same line
        if (trimmed.slice(3).includes(delimiter)) {
          inDocstring = false;
        }
      } else if (inDocstring && trimmed.includes(docstringDelimiter)) {
        inDocstring = false;
        docstringLines++;
      } else {
        docstringLines++;
      }
      continue;
    }

    if (inDocstring) {
      docstringLines++;
      continue;
    }

    if (trimmed.startsWith('#')) {
      commentLines++;
      continue;
    }

    codeLines++;
  }

  const statementCount = countStatements(code);
  const maxNestingDepth = calculateMaxNestingDepth(code);

  return {
    totalLines: lines.length,
    codeLines,
    commentLines,
    docstringLines,
    blankLines,
    statementCount,
    maxNestingDepth,
  };
}

/**
 * Count meaningful statements in code
 * Approximation based on Python syntax
 */
function countStatements(code) {
  const lines = code.split('\n');
  let count = 0;
  let inDocstring = false;
  let docstringDelimiter = null;

  for (const line of lines) {
    const trimmed = line.trim();
    
    // Skip empty lines and comments
    if (trimmed === '' || trimmed.startsWith('#')) continue;

    // Handle docstrings
    if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
      const delimiter = trimmed.startsWith('"""') ? '"""' : "'''";
      if (!inDocstring) {
        inDocstring = true;
        docstringDelimiter = delimiter;
        if (trimmed.slice(3).includes(delimiter)) {
          inDocstring = false;
        }
      } else if (trimmed.includes(docstringDelimiter)) {
        inDocstring = false;
      }
      continue;
    }

    if (inDocstring) continue;

    // Count meaningful statements
    // Skip decorator lines, function/class definitions, and pass statements
    if (trimmed.startsWith('@')) continue;
    if (trimmed.startsWith('def ')) continue;
    if (trimmed.startsWith('class ')) continue;
    if (trimmed.startsWith('async def ')) continue;
    if (trimmed === 'pass') continue;
    if (trimmed.endsWith(':') && !trimmed.includes('=')) continue; // control flow headers

    count++;
  }

  return count;
}

/**
 * Calculate maximum nesting depth
 */
function calculateMaxNestingDepth(code) {
  const lines = code.split('\n');
  let maxDepth = 0;
  let currentDepth = 0;
  let baseIndent = null;
  let inDocstring = false;
  let docstringDelimiter = null;

  for (const line of lines) {
    const trimmed = line.trim();
    
    // Skip empty lines
    if (trimmed === '') continue;

    // Handle docstrings
    if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
      const delimiter = trimmed.startsWith('"""') ? '"""' : "'''";
      if (!inDocstring) {
        inDocstring = true;
        docstringDelimiter = delimiter;
        if (trimmed.slice(3).includes(delimiter)) {
          inDocstring = false;
        }
      } else if (trimmed.includes(docstringDelimiter)) {
        inDocstring = false;
      }
      continue;
    }

    if (inDocstring) continue;

    // Calculate indentation
    const indent = line.length - line.trimStart().length;
    
    // Set base indent from first non-empty line
    if (baseIndent === null && trimmed !== '') {
      baseIndent = indent;
    }

    if (baseIndent !== null) {
      const relativeIndent = indent - baseIndent;
      const depth = Math.floor(relativeIndent / 4); // Assuming 4-space indentation
      
      if (trimmed.endsWith(':') && !trimmed.startsWith('#')) {
        currentDepth = depth + 1;
        maxDepth = Math.max(maxDepth, currentDepth);
      } else {
        currentDepth = depth;
        maxDepth = Math.max(maxDepth, currentDepth);
      }
    }
  }

  return maxDepth;
}

/**
 * Calculate cyclomatic complexity (approximation)
 * Counts decision points: if, elif, for, while, except, and, or, case
 */
export function calculateCyclomaticComplexity(code) {
  if (!code || typeof code !== 'string') {
    return 1; // Base complexity
  }

  let complexity = 1; // Start with 1 for the function itself
  const lines = code.split('\n');
  let inDocstring = false;
  let docstringDelimiter = null;

  for (const line of lines) {
    const trimmed = line.trim();
    
    // Skip empty lines and comments
    if (trimmed === '' || trimmed.startsWith('#')) continue;

    // Handle docstrings
    if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
      const delimiter = trimmed.startsWith('"""') ? '"""' : "'''";
      if (!inDocstring) {
        inDocstring = true;
        docstringDelimiter = delimiter;
        if (trimmed.slice(3).includes(delimiter)) {
          inDocstring = false;
        }
      } else if (trimmed.includes(docstringDelimiter)) {
        inDocstring = false;
      }
      continue;
    }

    if (inDocstring) continue;

    // Count decision points
    if (/^\s*if\s+/.test(line)) complexity++;
    if (/^\s*elif\s+/.test(line)) complexity++;
    if (/^\s*for\s+/.test(line)) complexity++;
    if (/^\s*while\s+/.test(line)) complexity++;
    if (/^\s*except\s+/.test(line)) complexity++;
    if (/^\s*case\s+/.test(line)) complexity++; // Python 3.10+
    
    // Count logical operators (approximation)
    const andCount = (trimmed.match(/\sand\s/g) || []).length;
    const orCount = (trimmed.match(/\sor\s/g) || []).length;
    complexity += andCount + orCount;
  }

  return complexity;
}

/**
 * Count return statements
 */
export function countReturnStatements(code) {
  if (!code || typeof code !== 'string') {
    return 0;
  }

  const lines = code.split('\n');
  let count = 0;
  let inDocstring = false;
  let docstringDelimiter = null;

  for (const line of lines) {
    const trimmed = line.trim();
    
    // Handle docstrings
    if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
      const delimiter = trimmed.startsWith('"""') ? '"""' : "'''";
      if (!inDocstring) {
        inDocstring = true;
        docstringDelimiter = delimiter;
        if (trimmed.slice(3).includes(delimiter)) {
          inDocstring = false;
        }
      } else if (trimmed.includes(docstringDelimiter)) {
        inDocstring = false;
      }
      continue;
    }

    if (inDocstring) continue;
    if (trimmed.startsWith('#')) continue;

    if (/^\s*return\s+/.test(line) || trimmed === 'return') {
      count++;
    }
  }

  return count;
}

/**
 * Extract docstring from code
 */
export function extractDocstring(code) {
  if (!code || typeof code !== 'string') {
    return '';
  }

  const lines = code.split('\n');
  let docstring = '';
  let inDocstring = false;
  let docstringDelimiter = null;
  let foundFirst = false;

  for (const line of lines) {
    const trimmed = line.trim();
    
    // Skip until we find the first docstring
    if (!foundFirst && (trimmed.startsWith('"""') || trimmed.startsWith("'''"))) {
      foundFirst = true;
      const delimiter = trimmed.startsWith('"""') ? '"""' : "'''";
      docstringDelimiter = delimiter;
      inDocstring = true;
      
      // Check if single-line docstring
      if (trimmed.slice(3).includes(delimiter)) {
        docstring = trimmed.slice(3, trimmed.lastIndexOf(delimiter));
        break;
      }
      
      docstring += trimmed.slice(3) + '\n';
      continue;
    }

    if (inDocstring) {
      if (trimmed.includes(docstringDelimiter)) {
        docstring += trimmed.slice(0, trimmed.indexOf(docstringDelimiter));
        break;
      }
      docstring += line + '\n';
    }
  }

  return docstring.trim();
}

/**
 * Check if code is a simple wrapper (delegates to another function/method)
 */
export function isSimpleWrapper(code) {
  if (!code || typeof code !== 'string') {
    return false;
  }

  const metrics = extractMetrics(code);
  
  // Too many statements to be a simple wrapper
  if (metrics.statementCount > 2) {
    return false;
  }

  // Look for pattern: single function call that's returned
  const codeWithoutDocstring = removeDocstring(code);
  
  // Remove function/method definition line and extract body
  const lines = codeWithoutDocstring.split('\n');
  const bodyLines = [];
  let foundDef = false;
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (!foundDef && (trimmed.startsWith('def ') || trimmed.startsWith('async def '))) {
      foundDef = true;
      continue;
    }
    if (foundDef && trimmed !== '') {
      bodyLines.push(trimmed);
    }
  }
  
  const body = bodyLines.join('\n').trim();
  
  // Pattern: return some_function(...) or return obj.method(...)
  if (/^return\s+[\w\.]+\([^)]*\)\s*$/.test(body)) {
    return true;
  }

  // Pattern: result = some_function(...) \n return result
  if (/^\w+\s*=\s*[\w\.]+\([^)]*\)\s*\n\s*return\s+\w+\s*$/.test(body)) {
    return true;
  }

  return false;
}

/**
 * Remove docstring from code
 */
function removeDocstring(code) {
  const lines = code.split('\n');
  let result = [];
  let inDocstring = false;
  let docstringDelimiter = null;
  let foundFirst = false;

  for (const line of lines) {
    const trimmed = line.trim();
    
    if (!foundFirst && (trimmed.startsWith('"""') || trimmed.startsWith("'''"))) {
      foundFirst = true;
      const delimiter = trimmed.startsWith('"""') ? '"""' : "'''";
      docstringDelimiter = delimiter;
      inDocstring = true;
      
      if (trimmed.slice(3).includes(delimiter)) {
        inDocstring = false;
      }
      continue;
    }

    if (inDocstring) {
      if (trimmed.includes(docstringDelimiter)) {
        inDocstring = false;
      }
      continue;
    }

    result.push(line);
  }

  return result.join('\n');
}

