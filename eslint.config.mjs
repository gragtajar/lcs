// ESLint 10, flat config. Replaced .eslintrc.cjs on 2026-12-13 (ESLint 8 has
// been out of support since October 2024, ESLint 9 since August 2026) with the
// same rules, plus checks for security and correctness:
//   - no-unsanitized: HTML injected into the page (innerHTML and the like);
//   - no-secrets: keys and tokens pasted into code;
//   - promise: promises misused;
//   - import-x: duplicate and circular imports;
//   - unused-imports: imports nothing uses (removed by --fix).
import { defineConfig, globalIgnores } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import importX from 'eslint-plugin-import-x';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import promise from 'eslint-plugin-promise';
import unusedImports from 'eslint-plugin-unused-imports';
import noSecrets from 'eslint-plugin-no-secrets';
import noUnsanitized from 'eslint-plugin-no-unsanitized';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default defineConfig([
  globalIgnores([
    // Vendored agent skills, not our code. ESLint 8 skipped dot-folders by
    // default; flat config does not.
    '.claude/',
    'dist/',
    '.astro/',
    'node_modules/',
    'coverage/',
    'public/pagefind/',
    '**/*.d.ts',
    'playwright-report*/',
    'test-results*/',
  ]),
  js.configs.recommended,
  tseslint.configs.recommended,
  astro.configs['flat/recommended'],
  jsxA11y.flatConfigs.recommended,
  promise.configs['flat/recommended'],
  noUnsanitized.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: {
      'import-x': importX,
      'unused-imports': unusedImports,
      'no-secrets': noSecrets,
    },
    settings: {
      // import-x reads the files an import leads to; these let it parse
      // TypeScript and follow tsconfig's path aliases (@components/*, ~/*), so
      // a cycle through either is found too.
      'import-x/extensions': ['.ts', '.tsx', '.cts', '.mts', '.js', '.jsx', '.cjs', '.mjs'],
      'import-x/external-module-folders': ['node_modules', 'node_modules/@types'],
      'import-x/parsers': { '@typescript-eslint/parser': ['.ts', '.tsx', '.cts', '.mts'] },
      'import-x/resolver-next': [createTypeScriptImportResolver()],
    },
    rules: {
      'no-console': ['error', { allow: ['warn', 'error'] }],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
      'prefer-const': 'error',
      'no-var': 'error',
      'import-x/no-duplicates': 'error',
      'import-x/no-cycle': 'error',
      'unused-imports/no-unused-imports': 'error',
      'no-secrets/no-secrets': ['error', { tolerance: 4.2 }],
    },
  },
  {
    files: ['**/*.astro'],
    rules: {
      // Astro components handle their own slot/aria semantics; the a11y plugin
      // is too noisy for component-internal markup.
      'jsx-a11y/heading-has-content': 'off',
    },
  },
  {
    files: ['**/*.cjs', '**/*.config.js', '**/*.config.mjs'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  { files: ['scripts/**/*.{ts,js,mjs,cjs}'], rules: { 'no-console': 'off' } },
  {
    // The content layer logs build-time warnings (missing tldr, quiz parse errors).
    files: ['src/lib/**/*.ts'],
    rules: { 'no-console': ['error', { allow: ['warn', 'error', 'info'] }] },
  },
  {
    // Tests spy on and assert against console.
    files: ['tests/**/*.{ts,tsx}'],
    rules: { 'no-console': 'off' },
  },
  {
    // /search/'s early-start script (is:inline, shipped as written) starts
    // Pagefind's init and preload without waiting on either, on purpose. A
    // disable comment there would be sent to every reader. (eslint-plugin-astro
    // lints a <script> as a virtual file inside the .astro path.)
    files: ['src/pages/search.astro', 'src/pages/search.astro/**'],
    rules: { 'promise/no-nesting': 'off' },
  },
  // Last, so formatting rules that would fight Prettier stay off.
  prettier,
]);
