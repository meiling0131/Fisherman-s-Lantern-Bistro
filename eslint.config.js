const mod = require('@firebase/eslint-plugin-security-rules');
const firebaseRulesPlugin = mod.default || mod;

module.exports = [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'js/**/*', 'tests/**/*', 'src/**/*', 'server.js'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
