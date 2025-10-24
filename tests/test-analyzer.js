/**
 * Unit tests for the trivial function filter
 */

import { analyzeNode, getAnalysisStats } from '../src/analyzer.js';
import { computeImportanceScore } from '../src/scorer.js';

// Test counter
let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✓ ${message}`);
    passed++;
  } else {
    console.error(`✗ ${message}`);
    failed++;
  }
}

function assertRange(value, min, max, message) {
  assert(value >= min && value <= max, `${message} (${value} in range [${min}, ${max}])`);
}

console.log('Running Trivial Function Filter Tests...\n');

// Test 1: Simple getter function (trivial)
console.log('Test 1: Simple getter function');
const simpleGetter = {
  id: 'test1',
  label: 'get_value',
  type: 'Function',
  code: `
def get_value(self):
    return self.value
`,
};
const result1 = analyzeNode(simpleGetter);
assertRange(result1.importance_score, 0, 0.3, 'Simple getter should have low importance');
assert(result1.analysis.patterns.matchesUtilityName, 'Should match utility name pattern');

// Test 2: Complex business logic function (important)
console.log('\nTest 2: Complex business logic function');
const complexLogic = {
  id: 'test2',
  label: 'process_payment',
  type: 'Function',
  code: `
def process_payment(order, payment_method):
    """Process payment for an order"""
    if not validate_order(order):
        raise ValueError("Invalid order")
    
    if payment_method == "credit_card":
        result = charge_credit_card(order.total)
    elif payment_method == "paypal":
        result = process_paypal(order.total)
    else:
        raise ValueError("Unknown payment method")
    
    if result.success:
        order.status = "paid"
        send_confirmation_email(order.customer)
        return True
    return False
`,
};
const result2 = analyzeNode(complexLogic);
assertRange(result2.importance_score, 0.7, 1.0, 'Complex business logic should have high importance');
assert(result2.analysis.patterns.hasBusinessLogicKeywords, 'Should contain business logic keywords');

// Test 3: Simple type checker (trivial)
console.log('\nTest 3: Simple type checker');
const typeChecker = {
  id: 'test3',
  label: 'is_string',
  type: 'Function',
  code: `
def is_string(value):
    return isinstance(value, str)
`,
};
const result3 = analyzeNode(typeChecker);
assertRange(result3.importance_score, 0, 0.3, 'Type checker should have low importance');
assert(result3.analysis.patterns.matchesUtilityName, 'Should match utility name pattern');

// Test 4: Method with moderate complexity (medium)
console.log('\nTest 4: Method with moderate complexity');
const moderateMethod = {
  id: 'test4',
  label: 'validate_input',
  type: 'Method',
  code: `
def validate_input(self, data):
    """Validate input data"""
    if not data:
        return False
    
    if len(data) < 10:
        return False
    
    return True
`,
};
const result4 = analyzeNode(moderateMethod);
assertRange(result4.importance_score, 0.3, 0.8, 'Moderate complexity should have medium importance');

// Test 5: One-liner formatter (trivial)
console.log('\nTest 5: One-liner formatter');
const formatter = {
  id: 'test5',
  label: 'format_date',
  type: 'Function',
  code: `
def format_date(date):
    return date.strftime("%Y-%m-%d")
`,
};
const result5 = analyzeNode(formatter);
assertRange(result5.importance_score, 0, 0.4, 'One-liner formatter should have low importance');

// Test 6: Class definition (high base importance)
console.log('\nTest 6: Class definition');
const classNode = {
  id: 'test6',
  label: 'UserService',
  type: 'Class',
  code: `
class UserService:
    def __init__(self):
        pass
`,
};
const result6 = analyzeNode(classNode);
assertRange(result6.importance_score, 0.7, 0.8, 'Classes should have high base importance');

// Test 7: Simple wrapper function (trivial)
console.log('\nTest 7: Simple wrapper function');
const wrapper = {
  id: 'test7',
  label: 'log_message',
  type: 'Function',
  code: `
def log_message(message):
    return logger.info(message)
`,
};
const result7 = analyzeNode(wrapper);
assertRange(result7.importance_score, 0, 0.4, 'Simple wrapper should have low importance');
assert(result7.analysis.patterns.isWrapper, 'Should be detected as wrapper');

// Test 8: API route handler (important)
console.log('\nTest 8: API route handler');
const routeHandler = {
  id: 'test8',
  label: 'create_user_endpoint',
  type: 'Function',
  code: `
def create_user_endpoint(request: Request, user_data: UserCreate):
    """
    Create a new user endpoint.
    
    Validates the user data, checks for duplicates,
    creates the user in the database, and returns
    the created user with a 201 status code.
    """
    # Validate email format
    if not validate_email(user_data.email):
        raise HTTPException(status_code=400, detail="Invalid email")
    
    # Check for existing user
    existing = db.query(User).filter(User.email == user_data.email).first()
    if existing:
        raise HTTPException(status_code=409, detail="User exists")
    
    # Create user
    user = User(**user_data.dict())
    db.add(user)
    db.commit()
    db.refresh(user)
    
    return user
`,
};
const result8 = analyzeNode(routeHandler);
assertRange(result8.importance_score, 0.8, 1.0, 'API route handler should have high importance');
assert(result8.analysis.patterns.hasBusinessLogicKeywords, 'Should contain API/business keywords');

// Test 9: Statistics calculation
console.log('\nTest 9: Statistics calculation');
const nodes = [result1, result2, result3, result4, result5, result6, result7, result8];
const stats = getAnalysisStats(nodes);
assert(stats.totalNodes === 8, 'Should count all nodes');
assert(stats.importanceLevels.trivial > 0, 'Should identify trivial functions');
assert(stats.importanceLevels.high > 0, 'Should identify important functions');
assert(typeof stats.scoreStats.mean === 'string', 'Should calculate mean score');

// Test 10: Edge case - empty code
console.log('\nTest 10: Edge case - empty/null code');
const emptyCode = {
  id: 'test10',
  label: 'empty_func',
  type: 'Function',
  code: '',
};
const result10 = analyzeNode(emptyCode);
assert(typeof result10.importance_score === 'number', 'Should handle empty code gracefully');
assert(!isNaN(result10.importance_score), 'Should not return NaN');

// Test 11: Magic method (should be recognized)
console.log('\nTest 11: Magic method');
const magicMethod = {
  id: 'test11',
  label: '__repr__',
  type: 'Method',
  code: `
def __repr__(self):
    return f"<User {self.name}>"
`,
};
const result11 = analyzeNode(magicMethod);
assert(result11.analysis.context.isMagicMethod, 'Should recognize magic method');
assertRange(result11.importance_score, 0, 0.4, 'Magic methods typically have lower importance');

// Test 12: Private function (should be recognized)
console.log('\nTest 12: Private function');
const privateFunc = {
  id: 'test12',
  label: '_internal_helper',
  type: 'Function',
  code: `
def _internal_helper(data):
    return data.strip().lower()
`,
};
const result12 = analyzeNode(privateFunc);
assert(result12.analysis.context.isPrivate, 'Should recognize private function');

// Print summary
console.log('\n' + '='.repeat(50));
console.log(`Tests completed: ${passed + failed}`);
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log('='.repeat(50));

if (failed > 0) {
  process.exit(1);
}

