// Strict ESLint rules shared by every xT NUI: type-aware TypeScript, Svelte 5, unicorn and sonarjs.
// Managed by xt-toolkit lint/: change it there and run `node lint/init.mjs <resource>` again.
// Resource-only overrides go in eslint.config.js, after this config.
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import { configs as sonarjs } from 'eslint-plugin-sonarjs';
import svelte from 'eslint-plugin-svelte';
import unicorn from 'eslint-plugin-unicorn';
import globals from 'globals';
import ts from 'typescript-eslint';

export default defineConfig(
	{ ignores: ['dist/', 'node_modules/', '../ui/', 'public/'] },
	js.configs.recommended,
	ts.configs.strictTypeChecked,
	ts.configs.stylisticTypeChecked,
	svelte.configs.recommended,
	unicorn.configs.recommended,
	sonarjs.recommended,
	{
		languageOptions: {
			globals: { ...globals.browser },
			parserOptions: { projectService: true, extraFileExtensions: ['.svelte'] }
		},
		linterOptions: { reportUnusedDisableDirectives: 'error' },
		rules: {
			'no-undef': 'off', // TypeScript already reports undefined names
			'@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
			'@typescript-eslint/explicit-module-boundary-types': 'error',
			'@typescript-eslint/switch-exhaustiveness-check': 'error',
			'@typescript-eslint/strict-boolean-expressions': 'error',
			'@typescript-eslint/consistent-type-imports': 'error',
			eqeqeq: ['error', 'always'],
			'no-console': ['error', { allow: ['warn', 'error'] }],
			complexity: ['error', 15],
			'max-depth': ['error', 4],
			// Components are PascalCase.svelte, modules camelCase.ts / name.svelte.ts
			'unicorn/filename-case': ['error', { cases: { camelCase: true, pascalCase: true } }],
			// null is what the NUI seam and the DOM hand back; banning it means converting at every seam
			'unicorn/no-null': 'off',
			'unicorn/name-replacements': 'off',
			// comment formatting is style, not quality
			'unicorn/single-line-block-comment-style': 'off',
			'unicorn/no-asterisk-prefix-in-documentation-comments': 'off'
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts'],
		languageOptions: { parserOptions: { parser: ts.parser } },
		rules: {
			// crashes on Svelte scopes in unicorn 80; re-enable when upstream fixes it
			'unicorn/no-useless-coercion': 'off',
			// assigning $state from a handler is how Svelte components update
			'unicorn/no-top-level-assignment-in-function': 'off'
		}
	},
	// Root config files sit in a tsconfig in some NUIs and in none in others; they get the
	// untyped rules, which needs no project either way.
	{
		files: ['*.config.js', '*.config.ts', 'eslint.xt.js'],
		extends: [ts.configs.disableTypeChecked],
		languageOptions: {
			globals: { ...globals.node },
			parserOptions: { projectService: false, project: null }
		}
	}
);
