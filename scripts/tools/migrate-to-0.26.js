#!/usr/bin/env node
/**
 * Migrates DSDS 0.25.x documents to 0.26.0. Rewrites files in place unless --dry-run is passed.
 *
 * What it changes:
 *
 *   - A guideline's inline checks become pointers at check entries. 0.25.x wrote what ran a check on
 *     the check itself (`kind`, `href`, `role`, `platform`). 0.26.0 writes it once, on an entry with
 *     `kind: check`, and a guideline's `checks` is a list of pointers at those entries:
 *       checks: [{kind: programmatic, href: ./tests/a.test.ts, role: test}]
 *         ->  checks: [{to: a-test}]    and a new entry   {kind: check, id: a-test, checkType: programmatic,
 *                                                          source: ./tests/a.test.ts}
 *     A check's `note` stays on the pointer. Its `platform` goes on the entry's `source`, as
 *     `{platform, paths: [href]}`.
 *   - A `manual` check with no `href` points at a shared `manual-review` entry, which the script adds,
 *     with a short `steps` section. A manual check has to say how a person reviews a rule.
 *     When the check named a checklist step with `to`, the pointer's `note` says "Follow <step>.".
 *   - A `source` that names a platform becomes a list with one item for each platform:
 *       source: {platform: react, href: ./a.tsx}  ->  source: [{platform: react, paths: [./a.tsx]}]
 *     A file with no platform that sits in a list moves to `refs`, with `rel: source`. A list of only
 *     such files keeps the first as its `source`.
 *   - `metadata.sourceRoot` is removed. Each component `source` that started from it is rewritten to
 *     start from its own document, or to a full URL when `sourceRoot` was one. The system entry and the
 *     components have to be in the same run.
 *   - A platform's status in a `metadata.status` list moves onto that platform's `source`.
 *   - `schemaVersion` and any versioned `$schema` URL move to 0.26.0.
 *
 * Where the new entries go: into the `entries` list of a base document. A standalone entry document
 * has no list to add them to, so each new entry is written to its own file next to it, named for its id.
 * A file that already exists is left alone.
 *
 * What it only reports:
 *
 *   - A `programmatic`, `discriminative` or `generative` check with a `to` and no `href`. A `to` has to
 *     name a check entry now, so the entry it names needs `kind: check` and a `checkType`.
 *   - An enum trait with no `default`. Its first value isn't implied any more.
 *   - A check with no `href` and no `to`, which says nothing about what runs it. It's left as is.
 *
 * The new entries' descriptions are placeholders. Edit them. It re-serialises each changed document
 * with the `yaml` package, which keeps comments, flow-style lists and quoting. Run `dsds-format` and
 * `dsds-validate` afterward.
 *
 * Usage: node scripts/tools/migrate-to-0.26.js <files-or-dirs…> [--dry-run]
 */
"use strict";

const fs = require("fs");
const path = require("path");
const YAML = require("yaml");

const TARGET_VERSION = "0.26.0";
const MANUAL_ID = "manual-review";

const pairOf = (map, key) => (YAML.isMap(map) ? map.items.find((p) => YAML.isScalar(p.key) && p.key.value === key) : undefined);
const valueOf = (map, key) => {
  const pair = pairOf(map, key);
  return pair && YAML.isScalar(pair.value) ? pair.value.value : undefined;
};

// `./tests/button.a11y.test.ts` -> `button-a11y-test`
function idFromHref(href) {
  const file = href.split(/[#?]/)[0].split("/").filter(Boolean).pop() || "check";
  const base = file.replace(/\.[A-Za-z0-9]+$/, "");
  return base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "check";
}

const nameFromId = (id) => {
  const words = id.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

// One place that hands out ids for the checks a document needs, so one test is one entry.
class Registry {
  constructor(taken) {
    this.taken = new Set(taken);
    this.byKey = new Map(); // key -> spec
  }

  manual() {
    if (!this.byKey.has("manual")) {
      this.byKey.set("manual", {
        id: this.claim(MANUAL_ID),
        name: "Manual review",
        description: "A person reviews the rule by hand, against its statement.",
        checkType: "manual",
        platforms: new Set(),
        steps: [
          { title: "Read the rule's statement." },
          { title: "Check the implementation against it." },
          { title: "Note anything the statement doesn't settle." },
        ],
      });
    }
    return this.byKey.get("manual");
  }

  automated(checkType, href, role, platform) {
    const key = `${checkType}|${href}`;
    if (!this.byKey.has(key)) {
      const id = this.claim(idFromHref(href));
      this.byKey.set(key, {
        id,
        name: nameFromId(id),
        description: checkType === "discriminative" ? `A trained model, set up in \`${href}\`, that judges whether the rule holds.` : checkType === "generative" ? `A model-judged eval, set up in \`${href}\`.` : `Runs \`${href}\` and fails when the rule doesn't hold.`,
        checkType,
        // 0.25.x used `role` to say what kind of check it was (`test`, `lint-rule`, `classifier`, `agent-test`).
        // `checkType` says that now, so those four are dropped. Any other role is kept.
        path: role && !LEGACY_CHECK_ROLES.has(role) ? { href, role } : href,
        platforms: new Set(),
        unscoped: false,
      });
    }
    const spec = this.byKey.get(key);
    if (platform) spec.platforms.add(platform);
    else spec.unscoped = true; // used somewhere with no platform, so it isn't limited to the others
    return spec;
  }

  // The id is taken from `wanted`, with a number added when the document already uses it.
  claim(wanted) {
    let id = wanted;
    for (let n = 2; this.taken.has(id); n++) id = `${wanted}-${n}`;
    this.taken.add(id);
    return id;
  }

  specs() {
    return [...this.byKey.values()];
  }
}

const entryObject = (spec) => ({
  kind: "check",
  id: spec.id,
  name: spec.name,
  description: spec.description,
  checkType: spec.checkType,
  // 0.26.0 writes a check's platforms on its source, one source for each platform, with the path inside.
  ...(spec.path ? { source: spec.platforms.size && !spec.unscoped ? [...spec.platforms].map((platform) => ({ platform, paths: [spec.path] })) : spec.path } : {}),
  ...(spec.steps ? { sections: [{ kind: "steps", for: "all", title: "Review the rule", items: spec.steps }] } : {}),
});

// Turns one 0.25 check into a pointer. Returns the new node, or null to leave the check alone.
const LEGACY_CHECK_ROLES = new Set(["test", "lint-rule", "classifier", "agent-test"]);

const newPair = (key, value) => new YAML.Pair(new YAML.Scalar(key), value);
const without = (map, ...keys) => map.items.filter((p) => !(YAML.isScalar(p.key) && keys.includes(p.key.value)));

// 0.25.x took one source or a list, and any of them could name a `platform`. 0.26.0 has two forms: one
// path (or `{href}`) with no platform, or a list with one `{platform, status, paths}` for each platform.
// A file with no platform that doesn't fit either goes in `refs` with `rel: source`. Edits the nodes in
// place, so comments stay. Returns true when it changed the entry.
function migrateSource(entry, label, notes) {
  const pair = pairOf(entry, "source");
  if (!pair) return false;
  const wasList = YAML.isSeq(pair.value);
  const items = wasList ? pair.value.items : [pair.value];
  const isPlatform = (item) => pairOf(item, "platform") !== undefined;
  const isOld = (item) => isPlatform(item) && pairOf(item, "href") !== undefined;
  const loose = items.filter((item) => !isPlatform(item));
  if (wasList ? !items.length || (!loose.length && !items.some(isOld)) : !isPlatform(pair.value)) return false;

  const groups = [];
  for (const item of items.filter(isPlatform)) {
    if (isOld(item)) {
      const extras = [pairOf(item, "role"), pairOf(item, "note")].filter(Boolean);
      let file = pairOf(item, "href").value;
      if (extras.length) {
        file = new YAML.YAMLMap();
        file.items = [pairOf(item, "href"), ...extras];
        file.flow = item.flow;
      }
      const paths = new YAML.YAMLSeq();
      paths.items = [file];
      paths.flow = item.flow;
      item.items = [...without(item, "href", "role", "note"), newPair("paths", paths)];
    }
    const same = groups.find((g) => valueOf(g, "platform") === valueOf(item, "platform"));
    const samePaths = same && pairOf(same, "paths");
    const paths = pairOf(item, "paths");
    if (samePaths && paths && YAML.isSeq(samePaths.value) && YAML.isSeq(paths.value)) samePaths.value.items.push(...paths.value.items);
    else groups.push(item);
  }

  let moved = loose;
  if (groups.length) {
    const list = wasList ? pair.value : new YAML.YAMLSeq();
    list.items = groups;
    pair.value = list;
  } else {
    [pair.value, ...moved] = loose;
  }
  if (moved.length) {
    let refs = pairOf(entry, "refs");
    if (!refs) {
      refs = newPair("refs", new YAML.YAMLSeq());
      entry.items.push(refs);
    }
    for (const item of moved) {
      const ref = YAML.isMap(item) ? item : new YAML.YAMLMap();
      if (ref !== item) ref.items.push(newPair("href", item));
      ref.items.push(newPair("rel", new YAML.Scalar("source")));
      refs.value.items.push(ref);
    }
    notes.push(`${label}: moved ${moved.length} source${moved.length === 1 ? "" : "s"} with no platform to refs, with rel: source.`);
  }
  return true;
}

const SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i;
const toPosix = (p) => p.split(path.sep).join("/");

// The `sourceRoot` of the first system entry in a document, as a URL or a folder. null when there's none.
function sourceRootIn(doc, label) {
  const root = doc.contents;
  const list = pairOf(root, "entries");
  for (const entry of list && YAML.isSeq(list.value) ? list.value.items : [root]) {
    if (valueOf(entry, "kind") !== "system") continue;
    const meta = pairOf(entry, "metadata");
    const value = meta && valueOf(meta.value, "sourceRoot");
    if (typeof value === "string") return SCHEME_RE.test(value) ? { url: value } : { dir: path.join(path.dirname(label), value) };
  }
  return null;
}

// 0.25.x read a component's relative `source` paths from the system's `sourceRoot`. 0.26.0 reads every
// path from its own document. Only components: nothing else used `sourceRoot`. Runs before migrateSource,
// which can move a file to `refs`. Returns true when it changed the entry.
function applySourceRoot(entry, label, docLabel, sourceRoot, notes) {
  const pair = pairOf(entry, "source");
  if (!sourceRoot || !pair || valueOf(entry, "kind") !== "component") return false;
  let count = 0;
  const rewrite = (scalar) => {
    const from = scalar.value;
    if (typeof from !== "string" || SCHEME_RE.test(from) || path.isAbsolute(from)) return;
    if (sourceRoot.url) {
      try {
        scalar.value = new URL(from, sourceRoot.url.replace(/\/*$/, "/")).href;
      } catch {
        notes.push(`${label}: couldn't join "${from}" to the sourceRoot "${sourceRoot.url}". Write its full URL by hand.`);
        return;
      }
    } else {
      const to = toPosix(path.relative(path.dirname(docLabel), path.join(sourceRoot.dir, from)));
      scalar.value = to.startsWith("../") ? to : `./${to}`;
    }
    if (scalar.value !== from) count++;
  };
  (function each(node) {
    if (YAML.isScalar(node)) rewrite(node);
    else if (YAML.isSeq(node)) node.items.forEach(each);
    else if (YAML.isMap(node)) for (const key of ["href", "paths"]) if (pairOf(node, key)) each(pairOf(node, key).value);
  })(pair.value);
  if (count) notes.push(`${label}: rewrote ${count} source path${count === 1 ? "" : "s"} that started from sourceRoot.`);
  return count > 0;
}

function dropSourceRoot(entry, label, notes) {
  const meta = pairOf(entry, "metadata");
  if (valueOf(entry, "kind") !== "system" || !meta || !pairOf(meta.value, "sourceRoot")) return false;
  meta.value.items = without(meta.value, "sourceRoot");
  if (!meta.value.items.length) entry.items = without(entry, "metadata");
  notes.push(`${label}: removed sourceRoot. A component that wasn't part of this run still has paths that start from it.`);
  return true;
}

// 0.25.x wrote a per-platform status as a list in `metadata.status`. 0.26.0 puts each platform's status
// on that platform's `source`, next to its files, and `metadata.status` is one status for the entry.
// An item for the platform is made when there isn't one. Runs after migrateSource, so a list is
// already in the new form. Returns true when it changed the entry.
function moveStatusToSource(entry, label, notes, doc) {
  const meta = pairOf(entry, "metadata");
  const statusPair = meta && pairOf(meta.value, "status");
  if (!statusPair || !YAML.isSeq(statusPair.value)) return false;
  const statuses = statusPair.value.toJS(doc);
  const whole = statuses.filter((st) => st && !st.platform);
  const byPlatform = statuses.filter((st) => st && st.platform);
  if (!byPlatform.length) return false;

  let sourcePair = pairOf(entry, "source");
  if (sourcePair && !YAML.isSeq(sourcePair.value)) {
    // One file with no platform. The list the statuses need can't hold it, so it becomes a ref.
    const list = new YAML.YAMLSeq();
    list.items = [sourcePair.value, ...byPlatform.map(({ platform }) => doc.createNode({ platform }))];
    sourcePair.value = list;
    migrateSource(entry, label, notes);
  } else if (!sourcePair) {
    sourcePair = newPair("source", new YAML.YAMLSeq());
    entry.items.push(sourcePair);
  }
  const groups = sourcePair.value.items;
  for (const { platform, ...status } of byPlatform) {
    let group = groups.find((g) => valueOf(g, "platform") === platform);
    if (!group) {
      group = doc.createNode({ platform });
      groups.push(group);
    }
    const at = group.items.findIndex((p) => p.key.value === "platform") + 1;
    group.items.splice(at, 0, newPair("status", doc.createNode(status)));
  }

  if (whole.length === 1) statusPair.value = doc.createNode(whole[0]);
  else meta.value.items = meta.value.items.filter((p) => p !== statusPair);
  if (YAML.isMap(meta.value) && meta.value.items.length === 0) entry.items = entry.items.filter((p) => p !== meta);
  if (whole.length > 1) notes.push(`${label}: more than one status without a platform; they were dropped, so write the entry's status in metadata.status by hand.`);
  notes.push(`${label}: moved ${byPlatform.length} per-platform status${byPlatform.length === 1 ? "" : "es"} onto the entry's source.`);
  return true;
}

// 0.25.x read an enum trait's first value as its default. 0.26.0 has no fallback. The first value often
// wasn't the real default, so this names the traits to look at and doesn't write one.
function reportImpliedDefaults(entry, label, notes) {
  const traits = pairOf(entry, "traits");
  if (!traits || !YAML.isSeq(traits.value)) return;
  const ids = traits.value.items.filter((t) => valueOf(t, "kind") === "enum" && !pairOf(t, "default")).map((t) => valueOf(t, "id"));
  if (ids.length) notes.push(`${label}: no default is stated for ${ids.join(", ")}. The first value isn't implied any more, so set \`default\` where the component has one.`);
}

const DROP = Symbol("drop");

function migrateCheck(check, label, notes, registry, doc) {
  if (!YAML.isMap(check) || !pairOf(check, "kind")) return null; // already a pointer
  const checkType = valueOf(check, "kind");
  const href = valueOf(check, "href");
  const to = valueOf(check, "to");
  const note = valueOf(check, "note");
  const role = valueOf(check, "role");
  const platform = valueOf(check, "platform");

  let target;
  let pointerNote = note;
  if (checkType === "manual" && !href && !to && !note) {
    // A bare manual check said only "a person judges this". A rule with no `checks` already means that,
    // so it is dropped instead of pointing at a generic entry.
    return DROP;
  } else if (checkType === "manual" && !href) {
    target = registry.manual().id;
    if (to) pointerNote = [note, `Follow ${to}.`].filter(Boolean).join(" ");
  } else if (href) {
    target = registry.automated(checkType, href, role, platform).id;
  } else if (to) {
    notes.push(`${label}: a ${checkType} check points at "${to}". It has to be a check entry now: give that entry kind: check and checkType: ${checkType}.`);
    target = to;
  } else {
    notes.push(`${label}: a ${checkType} check has no href and no to, so nothing says what runs it. Left as is - add a check entry for it by hand.`);
    return null;
  }
  const out = { to: target };
  if (pointerNote) out.note = pointerNote;
  return doc.createNode(out);
}

// Migrates one parsed document. `standalone` documents are one entry with no `entries` list to add to.
function migrateDoc(doc, label, run) {
  const notes = [];
  let changed = false;
  const root = doc.contents;
  if (!YAML.isMap(root)) return { skipped: "not a YAML mapping", notes, changed };

  // A system in this document wins over one found elsewhere in the run, as it did in 0.25.x.
  const sourceRoot = sourceRootIn(doc, label) || run.sourceRoot;
  const isBase = Boolean(pairOf(root, "schemaVersion"));
  const entriesPair = pairOf(root, "entries");
  const taken = new Set();
  const collectIds = (seq) => {
    if (!YAML.isSeq(seq)) return;
    for (const e of seq.items) {
      const id = valueOf(e, "id");
      if (typeof id === "string") taken.add(id);
    }
  };
  if (isBase) {
    if (entriesPair) collectIds(entriesPair.value);
    const shared = pairOf(root, "shared");
    if (shared) collectIds(shared.value);
  } else if (typeof valueOf(root, "id") === "string") {
    taken.add(valueOf(root, "id"));
  }
  // A standalone document shares ids with its neighbours, so what they need is handed out once per folder.
  const ext = label.endsWith(".dsds.yaml") ? ".dsds.yaml" : label.endsWith(".dsds.json") ? ".dsds.yaml" : path.extname(label) || ".yaml";
  const registry = isBase ? new Registry(taken) : run.registryFor(path.dirname(label), taken, ext);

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
    if (kind && YAML.isScalar(kind.value) && kind.value.value === "guidelines") {
      const items = pairOf(node, "items");
      if (items && YAML.isSeq(items.value)) {
        for (const item of items.value.items) {
          const checks = YAML.isMap(item) ? pairOf(item, "checks") : undefined;
          if (!checks || !YAML.isSeq(checks.value)) continue;
          checks.value.items = checks.value.items.map((check) => {
            const next = migrateCheck(check, label, notes, registry, doc);
            if (next) changed = true;
            return next || check;
          }).filter((c) => c !== DROP);
          if (checks.value.items.length === 0) item.items = item.items.filter((p) => p !== checks);
          // Two checks that now point at the same entry say nothing the first didn't.
          const seen = new Set();
          checks.value.items = checks.value.items.filter((c) => {
            if (!YAML.isMap(c)) return true;
            const sig = `${valueOf(c, "to")}|${valueOf(c, "note") || ""}`;
            if (seen.has(sig)) return false;
            seen.add(sig);
            return true;
          });
        }
      }
    }
    if (pairOf(node, "kind") && pairOf(node, "id")) {
      const entryLabel = `${label}: ${valueOf(node, "id")}`;
      if (applySourceRoot(node, entryLabel, label, sourceRoot, notes)) changed = true;
      if (dropSourceRoot(node, entryLabel, notes)) changed = true;
      if (migrateSource(node, entryLabel, notes)) changed = true;
      if (moveStatusToSource(node, entryLabel, notes, doc)) changed = true;
      reportImpliedDefaults(node, entryLabel, notes);
    }
    for (const p of node.items) walk(p.value);
  })(root);

  const specs = registry.specs();
  if (specs.length && isBase) {
    let list = entriesPair && entriesPair.value;
    if (!YAML.isSeq(list)) {
      list = doc.createNode([]);
      root.items.push(new YAML.Pair(new YAML.Scalar("entries"), list));
    }
    for (const spec of specs) list.items.push(doc.createNode(entryObject(spec)));
    notes.push(`${label}: added ${specs.length} check entr${specs.length === 1 ? "y" : "ies"} to entries: ${specs.map((s) => s.id).join(", ")}. Edit their descriptions.`);
    changed = true;
  } else if (specs.length) {
    run.pending(path.dirname(label), registry);
  }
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

// What standalone documents need, by folder: one registry for each, then one file for each entry in it.
class Run {
  constructor() {
    this.registries = new Map();
    this.sourceRoot = null;
  }

  registryFor(dir, taken, ext) {
    if (!this.registries.has(dir)) {
      const fresh = new Registry([]);
      fresh.ext = ext; // new files are named like the documents beside them
      this.registries.set(dir, fresh);
    }
    const registry = this.registries.get(dir);
    for (const id of taken) registry.taken.add(id);
    return registry;
  }

  pending() {}

  files() {
    const out = [];
    for (const [dir, registry] of this.registries) {
      for (const spec of registry.specs()) out.push({ dir, spec, ext: registry.ext });
    }
    return out;
  }
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h") || !args.filter((a) => !a.startsWith("-")).length) {
    console.log("Usage: node scripts/tools/migrate-to-0.26.js <files-or-dirs…> [--dry-run]");
    process.exit(args.includes("--help") || args.includes("-h") ? 0 : 1);
  }
  const dryRun = args.includes("--dry-run");
  const paths = args.filter((a) => !a.startsWith("-")).flatMap(collect);
  const notes = [];
  const outputs = [];
  const run = new Run();
  const docs = paths.map((filePath) => ({
    filePath,
    label: path.relative(process.cwd(), filePath),
    doc: YAML.parseDocument(fs.readFileSync(filePath, "utf-8")),
  }));
  // Found before anything is rewritten, since the system entry can be in any of the files.
  for (const { doc, label } of docs) run.sourceRoot = run.sourceRoot || sourceRootIn(doc, label);
  for (const { filePath, label, doc } of docs) {
    if (doc.errors.length) {
      notes.push(`${label}: skipped, does not parse: ${doc.errors[0].message}`);
      continue;
    }
    const result = migrateDoc(doc, label, run);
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
  // The entries standalone documents point at, each in its own file.
  const created = [];
  const writtenPaths = new Set(outputs.map(([f]) => path.resolve(f)));
  for (const { dir, spec, ext } of run.files()) {
    const file = path.resolve(dir, `${spec.id}${ext}`);
    if (fs.existsSync(file) || writtenPaths.has(file)) {
      notes.push(`${path.relative(process.cwd(), file)}: already exists, so the new entry "${spec.id}" wasn't written. Check it's a check entry.`);
      continue;
    }
    created.push([file, YAML.stringify(entryObject(spec), { lineWidth: 0 })]);
  }
  for (const [filePath, label, out] of outputs) {
    if (!dryRun) fs.writeFileSync(filePath, out, "utf-8");
    console.log(`${dryRun ? "would migrate" : "migrated"}  ${label}`);
  }
  for (const [filePath, out] of created) {
    if (!dryRun) fs.writeFileSync(filePath, out, "utf-8");
    console.log(`${dryRun ? "would create" : "created"}  ${path.relative(process.cwd(), filePath)}  (a check entry; edit its description)`);
  }
  console.log(`\n${outputs.length} of ${paths.length} file(s) ${dryRun ? "would change" : "changed"}, ${created.length} check entr${created.length === 1 ? "y" : "ies"} ${dryRun ? "would be " : ""}created.`);
  if (notes.length) {
    console.log(`\n${notes.length} note(s):`);
    for (const n of notes) console.log(`  ${n}`);
  }
  console.log("\nNext: dsds-format <the same files>, then dsds-validate <the same files>.");
}

module.exports = { migrateDoc };
