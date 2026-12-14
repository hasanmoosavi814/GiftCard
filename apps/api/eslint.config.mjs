import nestConfig from "@giftcard/eslint-config/nest";

export default [
  ...nestConfig,
  { ignores: ["dist/**", "node_modules/**", "src/generated/**"] },
];
