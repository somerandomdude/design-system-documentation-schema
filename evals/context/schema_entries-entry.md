# Entry

The structure every entry kind shares: `id`, `kind`, `name`, `description` (required), plus `metadata`, `sections`, `uses`, `extends`, `alternatives`, `refs`, `$extensions` (optional). This schema doubles as a general-use entry that isn't explicitly defined in the schema (ex: pattern, foundation, guideline). See schema/entries/ for each kind's own closing file.

Source: `entries/entry.schema.yaml`

**5 definitions** in this file: `Entry`, `source`, `dispatch`, `sourceItem`, `sourcePath`

## Entry {#entries-entry}

The structure every entry kind shares: `id`, `kind`, `name`, `description` (required), plus `metadata`, `sections`, `uses`, `extends`, `alternatives`, `refs`, `$extensions` (optional). This schema doubles as a general-use entry that isn't explicitly defined in the schema (ex: pattern, foundation, guideline). See schema/entries/ for each kind's own closing file.

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `kind` | `"system"` \| `"token"` \| `"theme"` \| `"component"` \| `"check"` \| `"entry"` \| [namespaced](schema.md#common-id-namespaced) | ✓ | What kind of thing this entry is, as a real design-system artifact: one of the 6 well-known kinds, or a namespaced custom kind. |
| `id` | string | ✓ | This entry's unique id in the design system graph. |
| `name` | string | ✓ | The human-readable display name. |
| `description` | [Markdown](schema.md#common-markdown) | ✓ | What this entry is, and why it exists. Lead with what it is, in one sentence. |
| `uuid` | string |  | A stable machine identifier for this entry, independent of its `id` and `name`. It SHOULD NOT change once published. (Pattern: `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`) |
| `metadata` | [EntryMetadata](schema.md#metadata-entry-metadata) |  | Information about a single entry, on top of the fields every metadata object shares. |
| `sections` | [dispatch](schema.md#sections-section-dispatch)[] |  | Every documentation section for this entry. (Min items: 1) |
| `uses` | [targets](schema.md#common-ref-targets) |  | Entries this one is built from, needs, or follows (uses). No `rel` is needed. |
| `extends` | [targets](schema.md#common-ref-targets) |  | The entry this one inherits from (extends). No `rel` is needed. |
| `alternatives` | [targets](schema.md#common-ref-targets) |  | Entries to use instead of this one, in some situation (alternative-to). No `rel` is needed. |
| `refs` | [list](schema.md#common-ref-list) |  | Every other pointer from this entry, to entries and outside resources, each with its own `rel`. |
| `source` | [source](schema.md#entries-entry-source) |  | Where this entry exists: represented as a file, a repository, or a package (`npm:@acme/ui`), or a list of them. It lets a tool read the real code or token values directly from the source of truth. |
| `$extensions` | [Extensions](schema.md#common-extensions) |  | Escape hatch for tool data, or for an outside id that doesn't fit this schema's own id pattern. Each top-level key MUST be a dotted namespace, like `com.acme`, matching the Design Tokens Community Group's own `$extensions` convention. |

**References:** [Id](schema.md#common-id), [namespaced](schema.md#common-id-namespaced), [Markdown](schema.md#common-markdown), [EntryMetadata](schema.md#metadata-entry-metadata), [dispatch](schema.md#sections-section-dispatch), [targets](schema.md#common-ref-targets), [list](schema.md#common-ref-list), [source](schema.md#entries-entry-source), [Extensions](schema.md#common-extensions), [sourceItem](schema.md#entries-entry-sourceitem), [href](schema.md#common-ref-href), [role](schema.md#common-ref-role), [note](schema.md#common-ref-note), [Platform](schema.md#common-platform), [entryStatus](schema.md#metadata-entry-metadata-entrystatus), [sourcePath](schema.md#entries-entry-sourcepath), [ComponentEntry](schema.md#entries-component), [TokenEntry](schema.md#entries-token), [ThemeEntry](schema.md#entries-theme), [SystemEntry](schema.md#entries-system), [CheckEntry](schema.md#entries-check), [Entry](schema.md#entries-entry)

**Example:**

```yaml
id: empty-state
kind: entry
name: Empty State
description: Composition of components shown when a view has no content to display yet. Tells the user why an area is empty and what to do next.
metadata:
  status: {status: stable}
uses:
  - to: button
extends:
  - to: base-dialog
alternatives:
  - to: error-state
refs:
  - href: https://github.com/acme/ds/tree/main/patterns/empty-state
    rel: source
sections:
  - kind: guidelines
    for: all
    items:
      - statement: Use an empty state the first time a list or grid has no content.
        level: should
$extensions:
  com.acme: {...}
```

## source {#entries-entry-source}

Where this entry exists: represented as a file, a repository, or a package (`npm:@acme/ui`), or a list of them. It lets a tool read the real code or token values directly from the source of truth.

**Accepts one of:**

- [sourceItem](schema.md#entries-entry-sourceitem)
- [sourceItem](schema.md#entries-entry-sourceitem)[]

**References:** [sourceItem](schema.md#entries-entry-sourceitem)

## dispatch {#entries-entry-dispatch}

Routes an entry to its own kind-specific schema by `kind` (`system`, `component`, `token`, `theme`, `check`), falling back to this open base for the generic `entry` kind or a namespaced custom kind.

**Conditional:** When `kind` is `"component"`, then  is required.

**References:** [ComponentEntry](schema.md#entries-component), [TokenEntry](schema.md#entries-token), [ThemeEntry](schema.md#entries-theme), [SystemEntry](schema.md#entries-system), [CheckEntry](schema.md#entries-check), [Entry](schema.md#entries-entry)

**Example:**

```yaml
- id: empty-state
  kind: entry
  name: Empty State
  description: Composition of components shown when a view has no content yet.
- id: button
  kind: component
  ...
```

## sourceItem {#entries-entry-sourceitem}

One source: a plain path or URL, an object with an `href`, or one platform's source, which has a `platform`, its `status` and its `paths`.

**Accepts one of:**

- **string** — A plain path or URL, short for `{href: <string>}`.
- **object**

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `href` | [href](schema.md#common-ref-href) | ✓ | What this points at, outside the project. A file, a URL or a package. |
| `role` | [role](schema.md#common-ref-role) |  | A short label for this source, such as `split variant`. |
| `note` | [note](schema.md#common-ref-note) |  | Anything else worth saying about this link. |
| `platform` | [Platform](schema.md#common-platform) |  | The platform this source is for. Optional. Several sources can have no platform, such as a component's test fixtures or docs. |
| `status` | [entryStatus](schema.md#metadata-entry-metadata-entrystatus) |  | Where this platform is in its lifecycle. Needs a `platform`. |
- **object**

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `platform` | [Platform](schema.md#common-platform) | ✓ | The platform this source is for. A platform appears once (DSDS-26). |
| `status` | [entryStatus](schema.md#metadata-entry-metadata-entrystatus) |  | Where this platform is in its lifecycle. The system's `metadata.status` is the status of the entry as a whole. |
| `paths` | [sourcePath](schema.md#entries-entry-sourcepath)[] |  | The files this platform is built from. Leave them out for a platform with no code yet. (Min items: 1) |
| `note` | [note](schema.md#common-ref-note) |  | Anything else worth saying about this link. |

**References:** [href](schema.md#common-ref-href), [role](schema.md#common-ref-role), [note](schema.md#common-ref-note), [Platform](schema.md#common-platform), [entryStatus](schema.md#metadata-entry-metadata-entrystatus), [sourcePath](schema.md#entries-entry-sourcepath)

## sourcePath {#entries-entry-sourcepath}

One path or URL a platform is built from, as a plain string or an object with a `role`.

**Accepts one of:**

- **string** — A plain path or URL, short for `{href: <string>}`.
- **object**

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `href` | [href](schema.md#common-ref-href) | ✓ | What this points at, outside the project. A file, a URL or a package. |
| `role` | [role](schema.md#common-ref-role) |  | Which path this is, such as `split variant`. Required when the platform has more than one, and unique among them (DSDS-26). |
| `note` | [note](schema.md#common-ref-note) |  | Anything else worth saying about this link. |

**References:** [href](schema.md#common-ref-href), [role](schema.md#common-ref-role), [note](schema.md#common-ref-note)
