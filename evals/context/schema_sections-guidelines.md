# GuidelinesSection

Rules for an entry. When and how to use it. Each item pairs a rule with why it exists. When an item carries a `level` and a ref but no `statement`, a conforming consumer SHOULD show the level and the link rather than rendering it as empty content. An author who expects a person to read the guideline without following the link SHOULD add a `statement` instead.

Source: `sections/guidelines.schema.yaml`

**3 definitions** in this file: `GuidelinesSection`, `guidelineItem`, `check`

## GuidelinesSection {#sections-guidelines}

Rules for an entry. When and how to use it. Each item pairs a rule with why it exists. When an item carries a `level` and a ref but no `statement`, a conforming consumer SHOULD show the level and the link rather than rendering it as empty content. An author who expects a person to read the guideline without following the link SHOULD add a `statement` instead.

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `kind` | `"guidelines"` | ✓ | Marks this section as guidelines. |
| `for` | `"all"` \| `"human"` \| `"agent"` | ✓ | Who or what this section is written for. (Default: `"all"`) |
| `title` | string |  | An optional heading for the section. |
| `description` | [Markdown](schema.md#common-markdown) |  | An optional one-line intro for the section. |
| `context` | `"anatomy"` \| `"terms"` \| `"keyboard"` \| `"events"` \| [namespaced](schema.md#common-id-namespaced) |  | What job this section is doing. |
| `tags` | string[] |  | What this section is about. A section tagged `accessibility` holds the accessibility rules for its entry, and nothing else. (Min items: 1) |
| `items` | [guidelineItem](schema.md#sections-guidelines-guidelineitem)[] |  | The rules, in order. (Min items: 1) |
| `freeform` | [freeformEntry](schema.md#sections-section-freeformentry)[] |  | Nestable written content that can include headings. Available on every section kind regardless of `items`' own structure. (Min items: 1) |
| `$extensions` | [Extensions](schema.md#common-extensions) |  | Escape hatch for tool data scoped to just this one section, keyed by namespace. |
| `framing` | `"when-to-use"` \| `"how-to-use"` |  | Which kind of guidance this section holds. (Default: `"how-to-use"`) |

**References:** [Section](schema.md#sections-section), [guidelineItem](schema.md#sections-guidelines-guidelineitem), [href](schema.md#common-ref-href), [to](schema.md#common-ref-to), [role](schema.md#common-ref-role), [note](schema.md#common-ref-note), [Platform](schema.md#common-platform), [Id](schema.md#common-id), [RequirementLevel](schema.md#common-requirement-level), [Markdown](schema.md#common-markdown), [Example](schema.md#common-example), [targets](schema.md#common-ref-targets), [check](schema.md#sections-guidelines-check), [list](schema.md#common-ref-list), [Extensions](schema.md#common-extensions), [namespaced](schema.md#common-id-namespaced), [freeformEntry](schema.md#sections-section-freeformentry)

**Example:**

```yaml
- kind: guidelines
  for: agent
  framing: when-to-use
  title: When to use
  description: Whether button is the right choice for this action.
  context: acme.fit-check
  items:
    - statement: Do not use button when the action navigates to a new URL; use the link entry instead.
      level: must-not
      alternatives:
        - to: link
  freeform:
    - title: Why this matters
      body: A button that navigates breaks browser back/forward and "open in new tab."
  $extensions:
    com.acme: {...}
```

## guidelineItem {#sections-guidelines-guidelineitem}

One guideline - a rule paired with why it exists, or a pointer to where it's really stated.

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `statement` | [Markdown](schema.md#common-markdown) | at least 1 | An individual, concrete usage rule. |
| `refs` | [list](schema.md#common-ref-list) | at least 1 | Every other pointer from this guideline, each with its own `rel`. |
| `id` | [Id](schema.md#common-id) |  | A stable id for this guideline, so another item, like a refinement or a checklist entry, can point at it. `id` is optional, but a conforming consumer MUST derive one from this item's own text. |
| `level` | [RequirementLevel](schema.md#common-requirement-level) |  | How strict a rule is, from must to must-not. |
| `example` | [Example](schema.md#common-example) |  | An example illustrating this rule. It MUST reflect `level`. A `must-not` item's example MUST show what not to do. |
| `alternatives` | [targets](schema.md#common-ref-targets) |  | What to use instead, when this is a fit judgment (alternative-to). No `rel` is needed. |
| `evidence` | [targets](schema.md#common-ref-targets) |  | The outside standard this rule follows, like a WCAG criterion or MDN (cites). No `rel` is needed. |
| `checks` | [check](schema.md#sections-guidelines-check)[] |  | How this rule is checked. One entry per check: what runs it, and how it works. No `rel` is needed. (Min items: 1) |
| `tags` | string[] |  | Freeform keywords that relate guidelines across categories. (Min items: 1) |
| `refines` | [targets](schema.md#common-ref-targets) |  | A broader rule this one adds to, adjusts, or narrows (refines). No `rel` is needed. |
| `uses` | [targets](schema.md#common-ref-targets) |  | Entries this item is about or needs, like the components a step involves (uses). No `rel` is needed. |
| `$extensions` | [Extensions](schema.md#common-extensions) |  | Escape hatch for tool data scoped to just this one guideline, keyed by namespace. |

**Constraints:** at least one of:

- `statement` must be present
- `refs` must be present

**References:** [Id](schema.md#common-id), [RequirementLevel](schema.md#common-requirement-level), [Markdown](schema.md#common-markdown), [Example](schema.md#common-example), [targets](schema.md#common-ref-targets), [check](schema.md#sections-guidelines-check), [list](schema.md#common-ref-list), [Extensions](schema.md#common-extensions)

**Example:**

```yaml
level: must
statement: Give an icon-only button an accessible name that matches its visible tooltip.
checks:
  - kind: programmatic
    href: ./tests/button.a11y.test.ts
    role: test
    note: vitest + axe-core
tags: [accessibility, naming]
```

## check {#sections-guidelines-check}

How a guideline is checked, and by what: a test, a model or a person. It tells readers how to check if an implementation adheres to a guideline.

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `kind` | `"programmatic"` \| `"discriminative"` \| `"generative"` \| `"manual"` | ✓ | How the check works. `programmatic` is code, `discriminative` a trained model returning decisions, `generative` a model judging the statement, and `manual` a person. |
| `href` | [href](schema.md#common-ref-href) |  | A file or URL for this check. For `programmatic` and `discriminative`, what runs it (a test, a lint rule, a classifier config), and required. For `generative`, an eval config. For `manual`, a page that explains how to review it. |
| `to` | [to](schema.md#common-ref-to) |  | Something in the project behind this check: the tool that runs it, one of the tool's rules, or a checklist step that guides a person's review. |
| `role` | [role](schema.md#common-ref-role) |  | What kind of check the `href` points at, such as `test`, `lint-rule`, `classifier` or `agent-test`. |
| `note` | [note](schema.md#common-ref-note) |  | Anything else worth saying about this check. On a `manual` check, say which cases it covers, such as the ones an automated check flagged. |
| `platform` | [Platform](schema.md#common-platform) |  | The platform this check runs on. |

**References:** [href](schema.md#common-ref-href), [to](schema.md#common-ref-to), [role](schema.md#common-ref-role), [note](schema.md#common-ref-note), [Platform](schema.md#common-platform)

**Example:**

```yaml
kind: programmatic
href: ./tests/button.a11y.test.ts
role: test
note: vitest + axe-core
```
