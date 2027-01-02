import js from '@eslint/js'
import ts from 'typescript-eslint'

export default [
  { ignores: ['dist/**', 'dist-server/**', 'experiments/reconstruction-slice/dist/**', 'test-results/**', 'playwright-report/**'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: ['@babylonjs/*', 'node:*', '**/engine/*', '**/ui/*']
      }],
      'no-restricted-globals': ['error', 'document', 'window', 'navigator']
    }
  }
]
