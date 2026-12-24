# StepsSection

A series of actions/steps/tasks, like a tutorial, a migration, a pattern's interaction flow, or checklist of things to verify.

Source: `sections/steps.schema.yaml`

**2 definitions** in this file: `StepsSection`, `stepItem`

## StepsSection {#sections-steps}

A series of actions/steps/tasks, like a tutorial, a migration, a pattern's interaction flow, or checklist of things to verify.

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `kind` | `"steps"` | ✓ | Marks this section as a stepped process or checklist. |
| `for` | `"all"` \| `"human"` \| `"agent"` | ✓ | Who or what this section is written for. (Default: `"all"`) |
| `title` | string |  | An optional heading for the section. |
| `description` | [Markdown](schema.md#common-markdown) |  | An optional one-line intro for the section. |
| `context` | `"anatomy"` \| `"terms"` \| `"keyboard"` \| `"events"` \| [namespaced](schema.md#common-id-namespaced) |  | What job this section is doing. |
| `tags` | string[] |  | What this section is about. A section tagged `accessibility` holds the accessibility rules for its entry, and nothing else. (Min items: 1) |
| `items` | [stepItem](schema.md#sections-steps-stepitem)[] |  | The steps or checklist entries, in order. (Min items: 1) |
| `freeform` | [freeformEntry](schema.md#sections-section-freeformentry)[] |  | Nestable written content that can include headings. Available on every section kind regardless of `items`' own structure. (Min items: 1) |
| `$extensions` | [Extensions](schema.md#common-extensions) |  | Escape hatch for tool data scoped to just this one section, keyed by namespace. |
| `ordered` | boolean |  | Whether entries must be done in order. Set to false for an unordered checklist. (Default: `true`) |

**References:** [Section](schema.md#sections-section), [stepItem](schema.md#sections-steps-stepitem), [Id](schema.md#common-id), [Markdown](schema.md#common-markdown), [list](schema.md#common-example-list), [targets](schema.md#common-ref-targets), [list](schema.md#common-ref-list), [Extensions](schema.md#common-extensions), [namespaced](schema.md#common-id-namespaced), [freeformEntry](schema.md#sections-section-freeformentry)

**Example:**

```yaml
- kind: steps
  for: agent
  ordered: false
  title: Pre-release checklist
  description: Run through before shipping a change to this component.
  context: acme.checklist
  items:
    - title: Focus ring is visible in both light and dark themes.
    - title: Loading state announces to screen readers.
    - title: Works with a custom icon in the leading-icon slot.
      optional: true
  freeform:
    - title: Why this matters
      body: Skipping this checklist is how contrast regressions ship.
  $extensions:
    com.acme: {...}
```

## stepItem {#sections-steps-stepitem}

One step or checklist entry - a title paired with what to do, or a pointer to where that's really stated.

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | [Id](schema.md#common-id) |  | An optional stable id, so a ref or a same-as pointer can address this step directly. `id` is optional, but a conforming consumer MUST derive one from this item's own text. |
| `optional` | boolean |  | Whether this entry can be skipped without breaking the procedure or checklist. (Default: `false`) |
| `title` | string |  | A short heading for this entry, for example 'Install the package' or 'Focus ring is visible'. |
| `description` | [Markdown](schema.md#common-markdown) |  | What to do, what happens, and what success looks like. |
| `examples` | [list](schema.md#common-example-list) |  | A screenshot, recording, or live URL. For code, point at a file or story through the example's `ref` instead. |
| `uses` | [targets](schema.md#common-ref-targets) |  | Entries this item is about or needs, like the components a step involves (uses). No `rel` is needed. |
| `refs` | [list](schema.md#common-ref-list) |  | Every other pointer from this step, each with its own `rel`. To say a step verifies a guideline, put the step in a `check` entry and point the guideline's `checks` at it instead. |
| `$extensions` | [Extensions](schema.md#common-extensions) |  | Escape hatch for tool data scoped to just this one step, keyed by namespace. |

**Conditional:** `title` is required, unless `refs` is present.

**References:** [Id](schema.md#common-id), [Markdown](schema.md#common-markdown), [list](schema.md#common-example-list), [targets](schema.md#common-ref-targets), [list](schema.md#common-ref-list), [Extensions](schema.md#common-extensions)

**Example:**

```yaml
title: List loads with zero results
description: When a filter or search narrows the results to zero, the empty state renders in place of the list, with a heading, body text, and (if applicable) a primary action.
uses:
  - to: button
    role: Clears the filter or starts the relevant action.
```
