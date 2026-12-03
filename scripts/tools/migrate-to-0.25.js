#!/usr/bin/env node
/**
 * Migrates DSDS 0.24.x documents to 0.25.0. Rewrites files in place unless --dry-run is passed.
 *
 * What it changes:
 *
 *   - A component's `sourceFiles` becomes `source`, the shared field every entry kind now has.
 *     Each item keeps its `platform` and moves its path into `href`:
 *       sourceFiles: [{platform: react, file: ./a.tsx}]   ->   source: [{platform: react, href: ./a.tsx}]
 *     When `file` is an object (`{href, role, note}`), its fields move up beside `platform`.
 *     A one-item list stays a list, so the platform stays with it.
 *   - A 0.24.0 `checkedBy` string moves onto the item's `checks` as each check's `kind`. The names are
 *     the same. A check with no `checkedBy` to say so gets the kind its pointer implies (a test or lint
 *     rule is programmatic, a classifier discriminative, an agent-test generative, a `to` checklist step
 *     manual). `checkedBy` is then removed.
 *   - `schemaVersion` and any versioned `$schema` URL move to 0.25.0.
 *
 * What it only reports:
 *
 *   - A component that has both `sourceFiles` and `source`. 0.25.0 rejects that, and the migration
 *     can't tell which one the author meant, so both are left for a person to fix.
 *   - A `checkedBy: assisted`. It names no decider, so a person rewrites it as an automated check and a manual review.
 *
 * It re-serialises each changed document with the `yaml` package, which keeps comments, flow-style
 * lists and quoting. It may rejoin prose that a multi-line value had wrapped. Run `dsds-format` and
 * `dsds-validate` afterward.
 *
 * Usage: node scripts/tools/migrate-to-0.25.js <files-or-dirs…> [--dry-run]
 */
"use strict";

const fs = require("fs");
const path = require("path");
const YAML = require("yaml");

const TARGET_VERSION = "0.25.0";

const pairOf = (map, key) => (YAML.isMap(map) ? map.items.find((p) => YAML.isScalar(p.key) && p.key.value === key) : undefined);

const valueOf = (map, key) => {
  const pair = pairOf(map, key);
  return pair && YAML.isScalar(pair.value) ? pair.value.value : undefined;
};

// The `kind` each 0.24.0 checkedBy value gives its checks. The names are the same.
const KIND_FOR = { programmatic: "programmatic", discriminative: "discriminative", generative: "generative", manual: "manual" };

// The `kind` a check's pointer implies, when the item has no checkedBy to say: a test or lint rule is
// programmatic, a classifier discriminative, an agent-test generative, and a checklist step (`to`) manual.
function kindFromPointer(check) {
  const role = valueOf(check, "role");
  if (pairOf(check, "to") && !pairOf(check, "href")) return "manual";
  if (role === "test" || role === "lint-rule") return "programmatic";
  if (role === "classifier") return "discriminative";
  if (role === "agent-test") return "generative";
  return undefined;
}

// Gives each of an item's checks a `kind`, and moves a 0.24.0 `checkedBy` onto them (then removes it).
// `checkedBy: assisted` names no decider, so it's reported, not guessed. Returns true when it changed the item.
function migrateGuidelineItem(item, label, notes, doc) {
  const cb = pairOf(item, "checkedBy");
  const value = cb && YAML.isScalar(cb.value) ? cb.value.value : undefined;
  if (value === "assisted") {
    notes.push(`${label}: checkedBy: assisted has no mapping. Rewrite it by hand: a check for the automated part, and a manual check for the review of its flagged cases.`);
    return false;
  }
  const checks = pairOf(item, "checks");
  const entries = checks && YAML.isSeq(checks.value) ? checks.value.items.filter(YAML.isMap) : [];
  if (!cb && entries.length === 0) return false;
  let changed = false;
  for (const check of entries) {
    if (pairOf(check, "kind")) continue;
    const kind = KIND_FOR[value] || kindFromPointer(check);
    if (!kind) {
      notes.push(`${label}: a check has no kind, and its pointer doesn't say which (no test, classifier, agent-test or to). Add one by hand.`);
      continue;
    }
    check.items.unshift(new YAML.Pair(new YAML.Scalar("kind"), new YAML.Scalar(kind)));
    changed = true;
  }
  if (cb && KIND_FOR[value]) {
    if (!checks) item.items.push(new YAML.Pair(new YAML.Scalar("checks"), doc.createNode([{ kind: KIND_FOR[value] }])));
    item.items = item.items.filter((p) => p !== cb);
    notes.push(`${label}: checkedBy: ${value} -> kind: ${KIND_FOR[value]} on its checks`);
    changed = true;
  }
  return changed;
}

function migrateDoc(doc, label) {
  const notes = [];
  let changed = false;
  const root = doc.contents;
  if (!YAML.isMap(root)) return { skipped: "not a YAML mapping", notes, changed };

  const sv = pairOf(root, "schemaVersion");
  if (sv && YAML.isScalar(sv.value) && sv.value.value !== TARGET_VERSION) {
    sv.value.value = TARGET_VERSION;
    changed = true;
  }
  const schemaUrl = pairOf(root, "$schema");
  if (schemaUrl && YAML.isScalar(schemaUrl.value) && typeof schemaUrl.value.value === "string") {
    const next = schemaUrl.value.value.replace(/\/v\d+\.\d+\.\d+\//, `/v${TARGET_VERSION}/`);
    if (next !== schemaUrl.value.value) {
      schemaUrl.value.value = next;
      changed = true;
    }
  }

  (function walk(node) {
    if (YAML.isSeq(node)) return node.items.forEach(walk);
    if (!YAML.isMap(node)) return;
    const kind = pairOf(node, "kind");
    if (kind && kind.value && kind.value.value === "guidelines") {
      const items = pairOf(node, "items");
      if (items && YAML.isSeq(items.value)) {
        for (const item of items.value.items) if (YAML.isMap(item) && migrateGuidelineItem(item, label, notes, doc)) changed = true;
      }
    }
    const sourceFiles = pairOf(node, "sourceFiles");
    if (kind && kind.value && kind.value.value === "component" && sourceFiles) {
      const id = pairOf(node, "id");
      const name = id && YAML.isScalar(id.value) ? id.value.value : "(no id)";
      if (pairOf(node, "source")) {
        notes.push(`${label}: component "${name}" has both sourceFiles and source. Left as is - keep one and delete the other.`);
      } else if (YAML.isSeq(sourceFiles.value)) {
        sourceFiles.key.value = "source";
        for (const item of sourceFiles.value.items) if (YAML.isMap(item)) migrateItem(item);
        changed = true;
      }
    }
    for (const p of node.items) walk(p.value);
  })(root);

  return { notes, changed };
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
    console.log("Usage: node scripts/tools/migrate-to-0.25.js <files-or-dirs…> [--dry-run]");
    process.exit(args.includes("--help") || args.includes("-h") ? 0 : 1);
  }
  const dryRun = args.includes("--dry-run");
  const paths = args.filter((a) => !a.startsWith("-")).flatMap(collect);
  const notes = [];
  const outputs = [];
  for (const filePath of paths) {
    const label = path.relative(process.cwd(), filePath);
    const text = fs.readFileSync(filePath, "utf-8");
    const doc = YAML.parseDocument(text);
    if (doc.errors.length) {
      notes.push(`${label}: skipped, does not parse: ${doc.errors[0].message}`);
      continue;
    }
    const result = migrateDoc(doc, label);
    if (result.skipped) {
      notes.push(`${label}: skipped, ${result.skipped}`);
      continue;
    }
    notes.push(...result.notes);
    if (!result.changed) continue;
    // lineWidth 0 and no flow padding keep the author's line breaks and `[a, b]` / `{a: b}` spacing.
    const out = doc.toString({ lineWidth: 0, flowCollectionPadding: false });
    const errors = YAML.parseDocument(out).errors;
    if (errors.length) throw new Error(`${label}: the migrated text no longer parses (${errors[0].message}). Nothing was written.`);
    outputs.push([filePath, label, out]);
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

module.exports = { migrateDoc };
