import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import tseslint from "typescript-eslint";

const COPY_PROPS =
  "label|title|placeholder|aria-label|description|alt|searchLabel|emptyLabel|tableLabel";

/** What a module screen or a section never writes: inline style or literal copy. */
const SCREEN_SYNTAX = [
  {
    selector: "JSXAttribute[name.name='style']",
    message: "Module screens style through kit props only.",
  },
  {
    selector: "JSXText[value=/\\S/]",
    message: "Copy comes from the catalogue: t(key).",
  },
  {
    selector: `JSXAttribute[name.name=/^(${COPY_PROPS})$/][value.type='Literal']`,
    message: "Copy comes from the catalogue: t(key).",
  },
];

/** What a module screen or a section never imports: the primitives under the kit. */
const SCREEN_IMPORTS = [
  {
    group: ["react-aria-components", "@react-aria/*", "react-aria"],
    message: "Use the kit (@app/ds).",
  },
];

// Pages share one anatomy (research/ui-quality.md §3): a module or operator page starts from a shell block or a
// design-system template, reached through the page container and stacks; a page of bare primitives is refused.
const TEMPLATE = /Template$/;
const PAGE_BLOCKS = new Set(["PageHeader", "RecordState", "PageSkeleton", "Loading"]);
const HOLDERS = new Set(["Suspense"]);
const LAYOUT = new Set(["Container", "Stack"]);
const SHELL_API = /(^|\/)shell\/(api\/client|kit)$/;

/** Where each imported name in a file comes from. */
const importsOf = (program) => {
  const from = new Map();
  for (const node of program.body)
    if (node.type === "ImportDeclaration")
      for (const s of node.specifiers) if (s.local) from.set(s.local.name, node.source.value);
  return from;
};

/** The returned JSX of a function, its nested functions left out. */
function returnsOf(fn) {
  if (fn.body.type !== "BlockStatement") return [fn.body];
  const out = [];
  const visit = (node) => {
    if (!node || typeof node.type !== "string") return;
    if (node !== fn.body && /Function/.test(node.type)) return;
    if (node.type === "ReturnStatement") return void (node.argument && out.push(node.argument));
    for (const [key, value] of Object.entries(node)) {
      if (key === "parent") continue;
      if (Array.isArray(value)) value.forEach(visit);
      else if (value && typeof value === "object") visit(value);
    }
  };
  visit(fn.body);
  return out;
}

const meaningful = (children) =>
  children.filter(
    (c) =>
      !(c.type === "JSXText" && !c.value.trim()) &&
      !(c.type === "JSXExpressionContainer" && c.expression.type === "JSXEmptyExpression"),
  );

export const ui = {
  rules: {
    "page-from-block": {
      meta: {
        type: "problem",
        docs: {
          description:
            "A module or operator page starts from a shell block or a design-system template.",
        },
        schema: [
          {
            type: "object",
            properties: {
              screens: {
                type: "object",
                additionalProperties: {
                  type: "array",
                  items: { type: "string" },
                },
              },
            },
            additionalProperties: false,
          },
        ],
        messages: {
          root: "A page starts from a shell block (PageHeader, RecordState, Loading, PageSkeleton) or a design-system template; {{what}} is neither.",
        },
      },
      create(context) {
        const screens = new Set(context.options[0]?.screens?.[context.filename] ?? []);
        let from = new Map();
        const nameOf = (el) => {
          const n = el.openingElement.name;
          return n.type === "JSXIdentifier"
            ? n.name
            : n.type === "JSXMemberExpression"
              ? n.property.name
              : n.name.name;
        };
        const fromDs = (name) => from.get(name) === "@app/ds";
        const fromShell = (name) => SHELL_API.test(from.get(name) ?? "");
        const check = (node) => {
          if (!node) return;
          if (node.type === "ConditionalExpression")
            return void (check(node.consequent), check(node.alternate));
          if (node.type === "LogicalExpression") return check(node.right);
          if (
            (node.type === "Literal" && node.value === null) ||
            (node.type === "Identifier" && node.name === "undefined")
          )
            return;
          if (node.type === "JSXExpressionContainer") return check(node.expression);
          if (node.type === "JSXFragment") return descend(node, node.children, "an empty fragment");
          if (node.type !== "JSXElement")
            return context.report({
              node,
              messageId: "root",
              data: { what: context.sourceCode.getText(node).slice(0, 40) },
            });
          const name = nameOf(node);
          if ((TEMPLATE.test(name) && fromDs(name)) || (PAGE_BLOCKS.has(name) && fromShell(name)))
            return;
          if (
            (HOLDERS.has(name) && (fromShell(name) || from.get(name) === "react")) ||
            (LAYOUT.has(name) && fromDs(name))
          )
            return descend(node, node.children, `an empty <${name}>`);
          context.report({
            node,
            messageId: "root",
            data: { what: `<${name}>` },
          });
        };
        const descend = (node, children, empty) => {
          const [first] = meaningful(children);
          if (!first)
            return context.report({
              node,
              messageId: "root",
              data: { what: empty },
            });
          if (first.type === "JSXText")
            return context.report({
              node: first,
              messageId: "root",
              data: { what: "text" },
            });
          check(first);
        };
        const page = (fn) => returnsOf(fn).forEach(check);
        const functions = new Map();
        const routeComponents = [];
        return {
          Program(program) {
            from = importsOf(program);
          },
          FunctionDeclaration(node) {
            if (node.id) functions.set(node.id.name, node);
          },
          VariableDeclarator(node) {
            if (node.id.type === "Identifier" && node.init && /Function/.test(node.init.type))
              functions.set(node.id.name, node.init);
          },
          // createFileRoute(path)({ component }): an operator route's page.
          "CallExpression[callee.type='CallExpression'][callee.callee.name='createFileRoute'] > ObjectExpression > Property[key.name='component']"(
            node,
          ) {
            routeComponents.push(node.value);
          },
          "Program:exit"() {
            for (const name of screens) if (functions.has(name)) page(functions.get(name));
            for (const c of routeComponents)
              if (c.type === "Identifier" && functions.has(c.name)) page(functions.get(c.name));
              else if (/Function/.test(c.type)) page(c);
          },
        };
      },
    },
  },
};

/** The screens the app's generated routes render: each module file with the page components it exports. */
function routeScreens() {
  const root = dirname(fileURLToPath(import.meta.url));
  const routes = join(root, "src", "routes");
  const out = {};
  if (!existsSync(routes)) return out;
  for (const entry of readdirSync(routes, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile() || !entry.name.endsWith(".tsx")) continue;
    const file = join(entry.parentPath, entry.name);
    const text = readFileSync(file, "utf8");
    const name = /function RouteComponent\(\) \{\s*return <(\w+)/.exec(text)?.[1];
    const spec = name && new RegExp(`import \\{ ${name} \\} from "(\\.[^"]+)";`).exec(text)?.[1];
    if (!spec) continue;
    const target = [".tsx", ".ts"]
      .map((ext) => resolve(dirname(file), spec) + ext)
      .find((f) => existsSync(f));
    if (target) (out[target] ??= []).push(name);
  }
  return out;
}

export default tseslint.config(
  {
    ignores: ["dist/", ".tsbuild/", "packages/ds/", "src/routeTree.gen.ts", "migrations/"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  {
    // React's hook rules apply to app code; Playwright fixtures also call a function named `use`.
    files: ["src/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    // Module, domain and integration code reads time, randomness, the mode and the environment only through
    // RuntimeContext (rt.now, rt.newId), and writes only inside rt.write.
    files: [
      "src/features/**/*.{ts,tsx}",
      "src/domains/**/*.{ts,tsx}",
      "src/core-domains/**/*.{ts,tsx}",
      "src/integrations/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-properties": [
        "error",
        { object: "Date", property: "now", message: "Use rt.now()." },
        { object: "performance", property: "now", message: "Use rt.now()." },
        {
          object: "Math",
          property: "random",
          message: "Use rt.newId() or seeded fixtures.",
        },
        {
          object: "process",
          property: "env",
          message: "Configuration reaches modules through RuntimeContext.",
        },
        {
          object: "rt",
          property: "mode",
          message: "Module code never branches on the mode.",
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: "Use rt.now().",
        },
        {
          selector:
            "CallExpression[callee.property.name=/^(insert|update|delete)$/][callee.object.property.name='db']",
          message: "Writes go through rt.write(tx => ...).",
        },
      ],
    },
  },
  {
    // Module, integration and operator screens: kit components only, copy from the catalogue.
    files: [
      "src/features/**/*.tsx",
      "src/domains/**/*.tsx",
      "src/core-domains/**/*.tsx",
      "src/integrations/**/*.tsx",
      "src/custom/**/*.tsx",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...SCREEN_SYNTAX,
        {
          selector: "JSXAttribute[name.name='className']",
          message: "Module screens style through kit props only.",
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...SCREEN_IMPORTS,
            { group: ["*.css"], message: "Module screens import no CSS." },
          ],
        },
      ],
    },
  },
  {
    // Custom-screen sections: the same, except that a section may own a tokens-only stylesheet beside it.
    files: ["src/components/sections/**/*.tsx"],
    rules: {
      "no-restricted-syntax": ["error", ...SCREEN_SYNTAX],
      "no-restricted-imports": ["error", { patterns: SCREEN_IMPORTS }],
    },
  },
  {
    files: [
      "src/features/**/*.tsx",
      "src/domains/**/*.tsx",
      "src/integrations/**/*.tsx",
      "src/custom/**/*.tsx",
    ],
    plugins: { ui },
    rules: { "ui/page-from-block": ["error", { screens: routeScreens() }] },
  },
);
