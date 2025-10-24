/**
 * Pattern definitions for identifying utility vs business logic functions
 */

// Naming patterns that suggest trivial utility functions
export const UTILITY_NAME_PATTERNS = [
  /^get_?\w+$/i,           // getters: get_value, getValue
  /^set_?\w+$/i,           // setters: set_value, setValue
  /^is_?\w+$/i,            // boolean checks: is_valid, isValid
  /^has_?\w+$/i,           // has checks: has_value, hasValue
  /^check_?\w+$/i,         // simple checks: check_type
  /^validate_?\w+$/i,      // validators (may be more complex, handle carefully)
  /^format_?\w+$/i,        // formatters: format_date, formatString
  /^parse_?\w+$/i,         // parsers: parse_json, parseData
  /^to_?\w+$/i,            // converters: to_string, toJson
  /^from_?\w+$/i,          // converters: from_json, fromDict
  /^convert_?\w+$/i,       // converters: convert_to_int
  /^build_?\w+$/i,         // builders (context-dependent)
  /^create_?\w+$/i,        // creators (context-dependent)
  /^make_?\w+$/i,          // makers (context-dependent)
  /^_[a-z_]+$/,            // private/internal: _helper, _internal_func
  /^__[a-z_]+__$/,         // dunder methods (Python magic methods)
  /wrapper$/i,             // wrapper functions
  /helper$/i,              // helper functions
  /util$/i,                // utility functions
];

// Keywords that suggest utility/helper code
export const UTILITY_KEYWORDS = [
  'logger', 'log', 'debug', 'print', 'dump',
  'serialize', 'deserialize', 'encode', 'decode',
  'cast', 'coerce', 'sanitize', 'escape',
  'strip', 'trim', 'clean', 'normalize',
  'join', 'split', 'concat', 'merge',
  'map', 'filter', 'reduce', 'transform',
  'wrap', 'unwrap', 'flatten',
  'capitalize', 'lowercase', 'uppercase',
  'isinstance', 'type', 'typeof',
];

// Keywords that suggest business logic
export const BUSINESS_LOGIC_KEYWORDS = [
  // FastAPI/Web framework specific
  'route', 'endpoint', 'api', 'request', 'response',
  'dependency', 'inject', 'middleware', 'handler',
  'authenticate', 'authorize', 'permission',
  'validate', 'validation', 'schema',
  'serialize', 'deserialize', 'model',
  // Business operations
  'process', 'execute', 'perform', 'handle',
  'calculate', 'compute', 'aggregate',
  'save', 'update', 'delete', 'create',
  'query', 'fetch', 'retrieve', 'load',
  'send', 'receive', 'publish', 'subscribe',
  'transform', 'convert', 'migrate',
  'render', 'generate', 'build',
  // Domain-specific
  'user', 'session', 'token', 'auth',
  'order', 'payment', 'transaction',
  'document', 'record', 'entity',
];

// Code patterns that suggest trivial functions
export const TRIVIAL_CODE_PATTERNS = [
  // Simple return statement
  /^\s*return\s+[\w\.\[\]]+\s*$/m,
  // Simple assignment and return
  /^\s*\w+\s*=\s*.+\s*\n\s*return\s+\w+\s*$/m,
  // Single isinstance check
  /^\s*return\s+isinstance\s*\(.+\)\s*$/m,
  // Single type check
  /^\s*return\s+type\s*\(.+\)\s*$/m,
  // Simple attribute access
  /^\s*return\s+self\.\w+\s*$/m,
  // Simple pass-through
  /^\s*return\s+\w+\([^)]*\)\s*$/m,
];

// Patterns that suggest non-trivial/important code
export const IMPORTANT_CODE_PATTERNS = [
  // Multiple statements (more than just docstring + return)
  /\n\s*\w+.*\n\s*\w+.*\n\s*\w+/,
  // Try-except blocks
  /try\s*:/,
  // Multiple conditions
  /if\s+.+:\s*\n.+\n\s*elif/,
  // Loops
  /for\s+\w+\s+in\s+/,
  /while\s+.+:/,
  // Async operations
  /async\s+def/,
  /await\s+/,
  // Decorators (multiple)
  /@\w+.*\n\s*@\w+/,
];

/**
 * Check if function name matches utility patterns
 */
export function matchesUtilityPattern(name) {
  return UTILITY_NAME_PATTERNS.some(pattern => pattern.test(name));
}

/**
 * Check if function name or code contains business logic keywords
 */
export function containsBusinessLogicKeywords(text) {
  const lowerText = text.toLowerCase();
  return BUSINESS_LOGIC_KEYWORDS.some(keyword => lowerText.includes(keyword));
}

/**
 * Check if code contains utility keywords
 */
export function containsUtilityKeywords(text) {
  const lowerText = text.toLowerCase();
  return UTILITY_KEYWORDS.some(keyword => lowerText.includes(keyword));
}

/**
 * Check if code matches trivial patterns
 */
export function matchesTrivialPattern(code) {
  return TRIVIAL_CODE_PATTERNS.some(pattern => pattern.test(code));
}

/**
 * Check if code matches important patterns
 */
export function matchesImportantPattern(code) {
  return IMPORTANT_CODE_PATTERNS.some(pattern => pattern.test(code));
}

