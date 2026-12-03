# DefinitionsSection

Term definitions. Can describe content labels within components or patterns, define naming conventions, act as a glossary, or be a simple way to outline component anatomy or props/APIs.

Source: `sections/definitions.schema.yaml`

**2 definitions** in this file: `DefinitionsSection`, `definitionItem`

## DefinitionsSection {#sections-definitions}

Term definitions. Can describe content labels within components or patterns, define naming conventions, act as a glossary, or be a simple way to outline component anatomy or props/APIs.

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `kind` | `"definitions"` | ✓ | Marks this section as term-definition documentation. |
| `for` | `"all"` \| `"human"` \| `"agent"` | ✓ | Who or what this section is written for. (Default: `"all"`) |
| `title` | string |  | An optional heading for the section. |
| `description` | [Markdown](schema.md#common-markdown) |  | An optional one-line intro for the section. |
| `context` | `"anatomy"` \| `"terms"` \| `"keyboard"` \| `"events"` \| [namespaced](schema.md#common-id-namespaced) |  | What job this section is doing. |
| `tags` | string[] |  | What this section is about. A section tagged `accessibility` holds the accessibility rules for its entry, and nothing else. (Min items: 1) |
| `items` | [definitionItem](schema.md#sections-definitions-definitionitem)[] |  | One entry per term. (Min items: 1) |
| `freeform` | [freeformEntry](schema.md#sections-section-freeformentry)[] |  | Nestable written content that can include headings. Available on every section kind regardless of `items`' own structure. (Min items: 1) |
| `$extensions` | [Extensions](schema.md#common-extensions) |  | Escape hatch for tool data scoped to just this one section, keyed by namespace. |

**References:** [Section](schema.md#sections-section), [definitionItem](schema.md#sections-definitions-definitionitem), [Id](schema.md#common-id), [Markdown](schema.md#common-markdown), [targets](schema.md#common-ref-targets), [list](schema.md#common-ref-list), [Extensions](schema.md#common-extensions), [namespaced](schema.md#common-id-namespaced), [freeformEntry](schema.md#sections-section-freeformentry)

**Example:**

```yaml
- kind: definitions
  for: all
  title: Terms
  description: Words used in this component's copy.
  context: terms
  items:
    - term: OK
      definition: To confirm an action.
    - term: Cancel
      definition: To cancel an action.
  freeform:
    - title: About
      body: These terms match the ones used in product copy guidelines.
  $extensions:
    com.acme: {...}
```

## definitionItem {#sections-definitions-definitionitem}

One term - a name paired with what it means, or a pointer to where that's really stated.

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | [Id](schema.md#common-id) |  | An optional stable id, so a ref or a same-as pointer can address this term directly. `id` is optional, but a conforming consumer MUST derive one from this item's own text. |
| `term` | string |  | The subject of the definition. |
| `definition` | [Markdown](schema.md#common-markdown) |  | What the term means. |
| `usage` | [Markdown](schema.md#common-markdown) |  | When and how to use it, with formatting notes. |
| `aliases` | string[] |  |  (Min items: 1) |
| `uses` | [targets](schema.md#common-ref-targets) |  | Entries this item relates to (uses). In an anatomy section, the entry this part is: a `tabs` anatomy item adds `tab` as a part. |
| `refs` | [list](schema.md#common-ref-list) |  | Pointers from this term, including `rel: same-as` to borrow a term declared once, in `base.shared` or in any entry. |
| `$extensions` | [Extensions](schema.md#common-extensions) |  | Escape hatch for tool data scoped to just this one term, keyed by namespace. |

**Conditional:** `term`, `definition` is required, unless `refs` is present.

**References:** [Id](schema.md#common-id), [Markdown](schema.md#common-markdown), [targets](schema.md#common-ref-targets), [list](schema.md#common-ref-list), [Extensions](schema.md#common-extensions)

**Example:**

```yaml
term: OK
definition: To confirm an action.
```
