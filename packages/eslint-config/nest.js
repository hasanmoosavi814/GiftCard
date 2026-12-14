import globals from "globals";
import { appImportAliasConfig, baseConfig } from "./base.js";

const ROUTE_DECORATORS = "/^(Controller|Get|Post|Put|Patch|Delete)$/";

const DECLARATION_PLACEMENT = [
  ["TSTypeAliasDeclaration", "Declare types in the module's types/ folder."],
  ["TSInterfaceDeclaration", "Declare types in the module's types/ folder."],
  ["TSEnumDeclaration", "Declare enums in the module's enums/ folder."],
  [
    "VariableDeclaration",
    "Declare constants in the module's utils/ folder and functions in its helpers/ folder.",
  ],
  ["FunctionDeclaration", "Declare functions in the module's helpers/ folder."],
].flatMap(([declaration, message]) => [
  { selector: `Program > ${declaration}`, message },
  { selector: `Program > ExportNamedDeclaration > ${declaration}`, message },
]);

/**
 * ESLint config for the NestJS application.
 * Decorator-heavy Nest code needs the interface/class member rules relaxed.
 *
 * @type {import("eslint").Linter.Config[]}
 */
export const nestConfig = [
  ...baseConfig,
  {
    files: ["**/*.ts"],
    languageOptions: {
      globals: { ...globals.node, ...globals.jest },
      sourceType: "module",
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // Nest resolvers/services rely on parameter decorators and DI metadata.
      "@typescript-eslint/no-extraneous-class": "off",
    },
  },
  appImportAliasConfig,
  {
    files: ["src/**/*.{controller,service,module,guard,filter}.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...DECLARATION_PLACEMENT,
        {
          selector: `Decorator > CallExpression[callee.name=${ROUTE_DECORATORS}] > Literal`,
          message: "Name routes with the module's route enum.",
        },
        {
          selector: "ReturnStatement > Literal[value=/./]",
          message: "Return an enum member instead of a string literal.",
        },
        {
          selector:
            "ReturnStatement > ObjectExpression > Property > Literal[value=/./]",
          message: "Return an enum member instead of a string literal.",
        },
      ],
    },
  },
];

export default nestConfig;
