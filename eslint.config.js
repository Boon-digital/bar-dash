import js from '@eslint/js'
import stylistic from '@stylistic/eslint-plugin'
import { defineConfig, globalIgnores } from 'eslint/config'
import prettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['**/dist', 'web/src/routeTree.gen.ts', 'playwright-report', 'test-results']),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      // Parameters starting with _ may stay unused (e.g. `_next` in the Express error handler)
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['web/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    // Plain scripts that the browser loads directly, without Vite
    files: ['web/public/**/*.js'],
    languageOptions: { globals: globals.browser, sourceType: 'script' },
  },
  {
    files: ['api/**/*.{ts,tsx}', 'shared/**/*.ts', 'tests/**/*.ts', '*.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
  // Turns off style rules that Prettier already handles
  prettier,
  {
    // Room to breathe: an empty line before and after every `if`, and before every `return`.
    // Prettier keeps empty lines, but never adds them. `npm run format` does, with this rule
    plugins: { '@stylistic': stylistic },
    rules: {
      '@stylistic/padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: ['if', 'return'] },
        { blankLine: 'always', prev: 'if', next: '*' },
      ],
    },
  },
])
