#!/usr/bin/env node
/**
 * Validates every curated example on the Schema page (scripts/site/curated-examples.js) against
 * the definition it sits next to. Nothing checked these before, so one kept showing
 * `checkedBy: automated` after 0.24.0 removed it, and one pointed at a definition that no longer
 * existed.
 *
 * Checks, for each curated example:
 *   - its key is the anchor of a real definition (whole file or local $def);
 *   - its YAML parses;
 *   - it validates against that definition, in whichever of these forms it's written:
 *       the instance itself (`kind: component`, …);
 *       the instance under the field it lives in (`showcase:`, `checks:`, `$extensions:`);
 *       a list of instances (`- kind: steps`, a `shared` list, a `combos:` list).
 *
 * A `{...}` value (an extension's contents) becomes `{}`, and the snippet is still checked in
 * full. A snippet with a `...` line shows only part of an instance: those lines are removed, and
 * it's checked for wrong values only: a bad enum value (such as
 * a removed `checkedBy`), a wrong type or pattern, an unknown field. Missing required fields,
 * and the composite failures they cause, are expected in a partial snippet and are ignored.
 *
 * A snippet that isn't data at all (a list of values with comments, a field shown inside a
 * rule) sets `illustrative` to the reason, and is only checked for having a real anchor.
 *
 * Run via `npm run check:docs`.
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const yaml = require("js-yaml");
const Ajv = require("ajv/dist/2020");
const addFormats = require("ajv-formats");
const { buildDefIndex } = require("../site/render-prop-table");
const { CURATED_EXAMPLES } = require("../site/curated-examples");
// Errors a partial (`...`) snippet is expected to have: a missing field, and the composite
// keywords that fail because of it.
const PARTIAL_IGNORED = new Set(["required", "anyOf", "oneOf", "if", "then", "else", "not", "unevaluatedProperties"]);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_DIR = path.resolve(__dirname, "..", "..", "schema");

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
(function load(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) load(p);
    else if (e.name.endsWith(".schema.yaml")) {
      const schema = yaml.load(fs.readFileSync(p, "utf-8"));
      if (schema && schema.$id) ajv.addSchema(schema, schema.$id);
    }
  }
})(SCHEMA_DIR);

// anchor -> the $ref that names its definition
const { index } = buildDefIndex({ schemaDir: SCHEMA_DIR });
const refByAnchor = new Map(Object.entries(index).map(([ref, entry]) => [entry.anchor, ref]));

const stripElisions = (text) =>
  text
    .split("\n")
    .filter((line) => line.trim() !== "...")
    .join("\n")
    .replace(/\{\s*\.\.\.\s*\}/g, "{}");

let failures = 0;
let validated = 0;
const fail = (key, why) => {
  console.error(`✗ curated example "${key}": ${why}`);
  failures++;
};

for (const [key, { yaml: text, illustrative }] of Object.entries(CURATED_EXAMPLES)) {
  const ref = refByAnchor.get(key);
  if (!ref) {
    fail(key, "no schema definition has this anchor, so it's never shown. Remove it, or fix the key.");
    continue;
  }
  if (illustrative) continue;
  const partial = /^\s*\.\.\.\s*$/m.test(text);
  let data;
  try {
    data = yaml.load(stripElisions(text), { schema: yaml.JSON_SCHEMA });
  } catch (e) {
    fail(key, `doesn't parse as YAML: ${e.message.split("\n")[0]}`);
    continue;
  }
  const validate = ajv.getSchema(ref);
  if (!validate) {
    fail(key, `couldn't load its definition (${ref}).`);
    continue;
  }
  const problems = (value) => {
    if (validate(value)) return [];
    const errors = validate.errors || [];
    return partial ? errors.filter((e) => !PARTIAL_IGNORED.has(e.keyword)) : errors;
  };
  const allOk = (values) => values.length > 0 && values.every((v) => problems(v).length === 0);
  // The forms a snippet can take, tried in order: the instance, the instance under its one
  // field, and a list of instances (at the top, or under that field).
  const single = data && typeof data === "object" && !Array.isArray(data) && Object.keys(data).length === 1 ? Object.values(data)[0] : undefined;
  const forms = [[data]];
  if (single !== undefined) forms.push([single]);
  if (Array.isArray(data)) forms.push(data);
  if (Array.isArray(single)) forms.push(single);
  if (!forms.some(allOk)) {
    const first = forms.at(-1).find((v) => problems(v).length) ?? data;
    const errors = problems(first).map((e) => `${e.instancePath || "/"} ${e.message}`).slice(0, 3).join("; ");
    fail(key, `doesn't match ${ref.replace(/^https:\/\/designsystemdocspec\.org\/v[^/]+\//, "")}: ${errors}`);
  }
  validated++;
}

if (failures) {
  console.error(`\n${failures} curated example(s) on the Schema page are wrong. Fix scripts/site/curated-examples.js.`);
  process.exit(1);
}
console.log(`✓ All ${validated} curated example(s) on the Schema page match their definitions.`);
