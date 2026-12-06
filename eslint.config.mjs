import eslint from '@eslint/js';
import globals from 'globals';
export default [
  { ignores: ['dist/**', '.astro/**', '.scipnet-cache/**', 'playwright-report/**', 'test-results/**'] },
  { ...eslint.configs.recommended, files: ['**/*.mjs'], languageOptions: { globals: {...globals.node, ...globals.browser} } },
];
