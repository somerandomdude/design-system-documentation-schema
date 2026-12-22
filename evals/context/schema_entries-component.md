# ComponentEntry

A reusable UI element, like a button or a dialog.

Source: `entries/component.schema.yaml`

**3 definitions** in this file: `ComponentEntry`, `traitType`, `traitValue`

## ComponentEntry {#entries-component}

A reusable UI element, like a button or a dialog.

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `kind` | `"component"` | ✓ | Marks this entry as a component. |
| `id` | string | ✓ | This entry's unique id in the design system graph. |
| `name` | string | ✓ | The human-readable display name. |
| `description` | [Markdown](schema.md#common-markdown) | ✓ | What this entry is, and why it exists. Lead with what it is, in one sentence. |
| `uuid` | string |  | A stable machine identifier for this entry, independent of its `id` and `name`. It SHOULD NOT change once published. (Pattern: `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`) |
| `metadata` | object |  |  |
| `sections` | [dispatch](schema.md#sections-section-dispatch)[] |  | Every documentation section for this entry. (Min items: 1) |
| `uses` | [targets](schema.md#common-ref-targets) |  | Entries this one is built from, needs, or follows (uses). No `rel` is needed. |
| `extends` | [targets](schema.md#common-ref-targets) |  | The entry this one inherits from (extends). No `rel` is needed. |
| `alternatives` | [targets](schema.md#common-ref-targets) |  | Entries to use instead of this one, in some situation (alternative-to). No `rel` is needed. |
| `refs` | [list](schema.md#common-ref-list) |  | Every other pointer from this entry, to entries and outside resources, each with its own `rel`. |
| `source` | [source](schema.md#entries-entry-source) |  | Where this entry exists: represented as a file, a repository, or a package (`npm:@acme/ui`), or a list of them. It lets a tool read the real code or token values directly from the source of truth. |
| `$extensions` | [Extensions](schema.md#common-extensions) |  | Escape hatch for tool data, or for an outside id that doesn't fit this schema's own id pattern. Each top-level key MUST be a dotted namespace, like `com.acme`, matching the Design Tokens Community Group's own `$extensions` convention. |
| `imports` | object {platform, code, package, role}[] |  | One entry per platform, or more when a platform is built from several classes. (Min items: 1) |
| `specs` | [targets](schema.md#common-ref-targets) |  | Machine-readable API contract(s) for this component (props, slots, events, etc.) in a standard, tool-readable format (contract). No `rel` is needed. |
| `traits` | object \| object[] |  | The component's variants and states. Every item says which one it is with `traitType`, and carries a `kind` of `boolean` or `enum` for the form it takes - an enum has its own `values` list, a boolean is a plain toggle. (Min items: 1) |
| `combos` | [Combo](schema.md#common-combo)[] |  | Define which of this component's own boolean traits or enum values can or cannot be paired with each other. (Min items: 1) |

**References:** [Entry](schema.md#entries-entry), [EntryMetadata](schema.md#metadata-entry-metadata), [Platform](schema.md#common-platform), [role](schema.md#common-ref-role), [targets](schema.md#common-ref-targets), [traitValue](schema.md#entries-component-traitvalue), [traitType](schema.md#entries-component-traittype), [list](schema.md#common-ref-list), [list](schema.md#common-platform-list), [Combo](schema.md#common-combo), [apiId](schema.md#common-id-apiid), [Markdown](schema.md#common-markdown), [list](schema.md#common-example-list), [Since](schema.md#common-since), [status](schema.md#metadata-entry-metadata-status), [dispatch](schema.md#sections-section-dispatch), [source](schema.md#entries-entry-source), [Extensions](schema.md#common-extensions)

**Example:**

```yaml
id: button
kind: component
name: Button
description: Triggers an action. Gives users a single, consistent way to trigger an action.
metadata: {status: {status: stable}}
uses: [{to: color.action.primary}]
extends: [{to: base-dialog}]
alternatives: [{to: link}]
refs: [{href: https://github.com/acme/ds/react/button, rel: source}]
sections:
  - kind: guidelines
    for: all
    items: [{statement: Limit each surface to one primary button., level: should}]
$extensions:
  com.acme: {...}
source:
  - platform: react
    href: ./src/Button.tsx
imports:
  - platform: react
    code: "import { Button } from '@acme/ui';"
    package: "@acme/ui"
traits:
  - traitType: state
    kind: boolean
    id: loading
    description: Shows a spinner in place of the label and blocks interaction while active.
combos:
  - subject: loading
    level: must-not
    items: [disabled]
    note: A control can't be simultaneously loading and disabled...
specs:
  - href: ./contracts/button.contract.json
    role: DS Contracts
```

## traitType {#entries-component-traittype}

Whether this trait is a variant the caller configures, or a state the component can be in.

Allowed values:

- `variant`
- `state`

## traitValue {#entries-component-traitvalue}

The fields a boolean trait, an enum trait and an enum value share: its id and name, what it is and why it exists, examples, and its own lifecycle.

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | [apiId](schema.md#common-id-apiid) | ✓ | The machine-readable id. Mirrors the real prop, attribute or value name, so it accepts camelCase, PascalCase, snake_case and kebab-case. |
| `name` | string |  | The human-readable name, as people see it in docs and design tools. |
| `description` | [Markdown](schema.md#common-markdown) |  | What this is, why it exists, how it looks or behaves, and any constraints. |
| `examples` | [list](schema.md#common-example-list) |  | Examples showing this in context. |
| `since` | [Since](schema.md#common-since) |  | The version this was introduced. |
| `status` | [status](schema.md#metadata-entry-metadata-status) |  | This trait's or value's own lifecycle status, when it differs from the component's. |

**References:** [apiId](schema.md#common-id-apiid), [Markdown](schema.md#common-markdown), [list](schema.md#common-example-list), [Since](schema.md#common-since), [status](schema.md#metadata-entry-metadata-status)

**Example:**

```yaml
id: loading
name: Loading
description: Shows a spinner in place of the label and blocks interaction while active, so an action can't be submitted twice.
examples:
  - title: Default loading state
    showcase: {kind: image, url: https://cdn.acme.example/ds/showcase/button-loading.png}
since: 1.4.0
```
