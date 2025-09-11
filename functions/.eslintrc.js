module.exports = {
  env: {
    node: true, // Enable Node.js environment features
    es2021: true, // Enable ES2021 features
  },
  extends: [
    'eslint:recommended',
  ],
  parserOptions: {
    ecmaVersion: 12, // Use ECMAScript 2021
  },
  rules: {
    // Add any specific rules for your functions here
    // For example, you might want to disallow unused variables:
    // 'no-unused-vars': 'warn',
  },
};
