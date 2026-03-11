module.exports = {
  env: {
    browser: true,
    node: true,
    es2021: true,
  },
  globals: {
    defineProps: "readonly",
    defineEmits: "readonly",
    defineExpose: "readonly",
    defineModel: "readonly",
    defineOptions: "readonly",
  },
  extends: [
    "eslint:recommended",
    "plugin:vue/vue3-recommended",
    "plugin:prettier/recommended",
  ],
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: "module",
  },
  rules: {
    "no-unused-vars": ["warn", { args: "none", ignoreRestSiblings: true }],
    "max-lines": ["warn", { max: 1000 }],
    "vue/no-v-html": "warn",
    "vue/multi-word-component-names": "off",

    // 代码质量增强
    "no-console": ["warn", { allow: ["warn", "error"] }],
    "no-debugger": "warn",
    "no-empty": "error",
    "no-constant-condition": ["error", { checkLoops: false }],

    // 最佳实践
    eqeqeq: ["warn", "always", { null: "ignore" }],
    curly: ["warn", "all"],
    "no-eval": "error",
    "no-implied-eval": "error",
    "no-new-func": "error",
    "no-return-await": "warn",
    "require-await": "warn",

    // 复杂度控制
    complexity: ["warn", { max: 20 }],
    "max-lines-per-function": ["warn", { max: 150 }],
    "max-depth": ["warn", { max: 4 }],
    "max-nested-callbacks": ["warn", { max: 5 }],

    // Vue 特定规则
    "vue/max-attributes-per-line": [
      "warn",
      {
        singleline: {
          max: 3,
        },
        multiline: {
          max: 1,
        },
      },
    ],
    "vue/no-mutating-props": "warn",
    "vue/require-default-prop": "warn",
    "vue/order-in-components": [
      "warn",
      {
        order: [
          "el",
          "name",
          "key",
          "parent",
          "functional",
          ["delimiters", "comments"],
          ["components", "directives", "filters"],
          ["extends", "mixins"],
          ["provide", "inject"],
          "ROUTER_GUARDS",
          "layout",
          "middleware",
          "validate",
          "scrollToTop",
          "transition",
          "loading",
          "inheritAttrs",
          "model",
          ["props", "propsData"],
          "emits",
          "setup",
          "fetch",
          "asyncData",
          "data",
          "head",
          "computed",
          "watch",
          "watchQuery",
          "LIFECYCLE_HOOKS",
          "methods",
          ["template", "render"],
          "renderError",
        ],
      },
    ],
  },
};
