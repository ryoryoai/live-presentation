/** @type {import('eslint').Linter.Config} */
module.exports = {
  root: true,
  extends: ['@electron-toolkit/eslint-config-ts/recommended'],
  rules: {
    // Too noisy for this codebase; TypeScript inference is usually sufficient.
    '@typescript-eslint/explicit-function-return-type': 'off',

    // Useful at boundaries, but Electron IPC often carries unknown payloads.
    '@typescript-eslint/no-explicit-any': 'off',

    // Allow intentionally-unused vars like `_id` when stripping fields.
    '@typescript-eslint/no-unused-vars': [
      'error',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true }
    ]
  }
}
