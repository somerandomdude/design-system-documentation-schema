#!/usr/bin/env node
/**
 * Migrates DSDS 0.22.x and 0.23.x documents to 0.24.0. Rewrites files in place unless
 * --dry-run is passed.
 *
 * What it changes:
 *
 *   - `checkedBy: automated` became `programmatic`, `discriminative` or `generative`, since
 *     `automated` didn't say who decides. It's rewritten to `programmatic`, the value that
 *     matches what `automated` meant for a test or lint rule. A rule whose `checks` has a
 *     `role: agent-test` entry is probably `generative`, so that is reported, not guessed.
 *   - `schemaVersion` and any versioned `$schema` URL move to 0.24.0.
 *
 * What it only reports:
 *
 *   - An `agent-test` check on a rule it rewrote to `programmatic`.
 *   - A `generative`, `assisted` or `manual` rule with no `statement` and no `same-as` ref.
 *     Those rules are judged against their statement, so 0.24.0 needs one.
 *
 * Like migrate-to-0.22.js, this edits the original text rather than re-serialising the
 * document, so comments, blank lines and line wrapping survive. The `yaml` package is used
 * only to find where each field sits in the file. Run `dsds-validate` afterward.
 *
 * Usage: node scripts/tools/migrate-to-0.24.js <files-or-dirs…> [--dry-run]
 */
"use strict";

const fs = require("fs");
const path = require("path");
const YAML = require("yaml");

const TARGET_VERSION = "0.24.0";
const JUDGED = new Set(["generative", "assisted", "manual"]);

const pairOf = (map, key) => (YAML.isMap(map) ? map.items.find((p) => YAML.isScalar(p.key) && p.key.value === key) : undefined);
const valueOf = (map, key) => {
  const pair = pairOf(map, key);
  return pair && YAML.isScalar(pair.value) ? pair.value.value : undefined;
};

// A scalar's replacement text, keeping the quote style the author used.
function quoted(node, text) {
  if (node.type === "QUOTE_DOUBLE") return `"${text}"`;
  if (node.type === "QUOTE_SINGLE") return `'${text}'`;
  return text;
}

function migrateText(text, label) {
  const doc = YAML.parseDocument(text);
  if (doc.errors.length) return { skipped: `does not parse: ${doc.errors[0].message}` };
  const root = doc.contents;
  if (!YAML.isMap(root)) return { skipped: "not a YAML mapping" };

  const edits = []; // { start, end, text }
  const notes = [];
  const lineOf = (offset) => text.slice(0, offset).split("\n").length;
  const where = (node) => `${label}:${lineOf(node.range[0])}`;

  // Version markers.
  const sv = pairOf(root, "schemaVersion");
  if (sv && YAML.isScalar(sv.value) && sv.value.value !== TARGET_VERSION) {
    edits.push({ start: sv.value.range[0], end: sv.value.range[1], text: quoted(sv.value, TARGET_VERSION) });
  }
  const schemaUrl = pairOf(root, "$schema");
  if (schemaUrl && YAML.isScalar(schemaUrl.value) && typeof schemaUrl.value.value === "string") {
    const old = text.slice(schemaUrl.value.range[0], schemaUrl.value.range[1]);
    const next = old.replace(/\/v\d+\.\d+\.\d+\//, `/v${TARGET_VERSION}/`);
    if (next !== old) edits.push({ start: schemaUrl.value.range[0], end: schemaUrl.value.range[1], text: next });
  }

  function guidelineItem(item) {
    const cb = pairOf(item, "checkedBy");
    const value = cb && YAML.isScalar(cb.value) ? cb.value.value : undefined;
    const checks = pairOf(item, "checks");
    const hasAgentTest =
      checks && YAML.isSeq(checks.value) && checks.value.items.some((c) => YAML.isMap(c) && valueOf(c, "role") === "agent-test");
    if (value === "automated") {
      edits.push({ start: cb.value.range[0], end: cb.value.range[1], text: quoted(cb.value, "programmatic") });
      notes.push(`${where(cb.value)}: checkedBy: automated is now programmatic`);
      if (hasAgentTest) {
        notes.push(`${where(cb.value)}: this rule has an agent-test check, so it may be generative. Check which decides, and change checkedBy if it's a model`);
      }
    }
    if (JUDGED.has(value)) {
      const hasStatement = Boolean(pairOf(item, "statement"));
      const refs = pairOf(item, "refs");
      const hasSameAs = refs && YAML.isSeq(refs.value) && refs.value.items.some((r) => YAML.isMap(r) && valueOf(r, "rel") === "same-as");
      if (!hasStatement && !hasSameAs) {
        notes.push(`${where(cb.value)}: checkedBy: ${value} needs a statement or a same-as ref, because the rule is judged against its statement. Add one, or change checkedBy`);
      }
    }
  }

  (function walk(node) {
    if (YAML.isSeq(node)) return node.items.forEach(walk);
    if (!YAML.isMap(node)) return;
    if (valueOf(node, "kind") === "guidelines") {
      const items = pairOf(node, "items");
      if (items && YAML.isSeq(items.value)) items.value.items.forEach((i) => YAML.isMap(i) && guidelineItem(i));
    }
    for (const p of node.items) walk(p.value);
  })(root);

  let out = text;
  for (const e of edits.sort((a, b) => b.start - a.start)) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  return { out, notes };
}

function collect(target) {
  const stat = fs.statSync(target);
  if (stat.isFile()) return [target];
  return fs.readdirSync(target, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(target, e.name);
    if (e.isDirectory()) return collect(p);
    return /\.ya?ml$/.test(e.name) ? [p] : [];
  });
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h") || !args.filter((a) => !a.startsWith("-")).length) {
    console.log("Usage: node scripts/tools/migrate-to-0.24.js <files-or-dirs…> [--dry-run]");
    process.exit(args.includes("--help") || args.includes("-h") ? 0 : 1);
  }
  const dryRun = args.includes("--dry-run");
  const paths = args.filter((a) => !a.startsWith("-")).flatMap(collect);
  const notes = [];
  const outputs = [];
  for (const filePath of paths) {
    const label = path.relative(process.cwd(), filePath);
    const text = fs.readFileSync(filePath, "utf-8");
    const result = migrateText(text, label);
    if (result.skipped) {
      notes.push(`${label}: skipped, ${result.skipped}`);
      continue;
    }
    notes.push(...result.notes);
    if (result.out === text) continue;
    const errors = YAML.parseDocument(result.out).errors;
    if (errors.length) throw new Error(`${label}: the migrated text no longer parses (${errors[0].message}). Nothing was written.`);
    outputs.push([filePath, label, result.out]);
  }
  for (const [filePath, label, out] of outputs) {
    if (!dryRun) fs.writeFileSync(filePath, out, "utf-8");
    console.log(`${dryRun ? "would migrate" : "migrated"}  ${label}`);
  }
  console.log(`\n${outputs.length} of ${paths.length} file(s) ${dryRun ? "would change" : "changed"}.`);
  if (notes.length) {
    console.log(`\n${notes.length} note(s):`);
    for (const n of notes) console.log(`  ${n}`);
  }
  console.log("\nNext: dsds-format <the same files>, then dsds-validate <the same files>.");
}

module.exports = { migrateText };
