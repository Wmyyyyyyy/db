module.exports = {
	env: {
		browser: true,
		node: true,
		es2021: true
	},
	globals: {
		defineProps: "readonly",
		defineEmits: "readonly",
		defineExpose: "readonly",
		defineModel: "readonly",
		defineOptions: "readonly"
	},
	extends: ["eslint:recommended", "plugin:vue/vue3-recommended", "plugin:prettier/recommended"],
	parserOptions: {
		ecmaVersion: 2020,
		sourceType: "module"
	},
	rules: {
		"no-unused-vars": ["warn", { args: "none", ignoreRestSiblings: true }],
		"max-lines": ["warn", { max: 1000 }],
		"vue/no-v-html": "warn",
		"vue/multi-word-component-names": "off"
	}
}
