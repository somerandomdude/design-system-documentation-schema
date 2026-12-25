"use strict";

const { readSpecVersion } = require("./nav");

// A short example per definition on the Schema page, keyed by the same anchor buildDefIndex()/
// renderSchemaPage() compute (root def: baseSlug; local $def: `${baseSlug}-${slug(defName)}`).
// A definition with no entry here just renders without the example column.

// The spec's current version, so the curated examples can't go stale (they were stuck on 0.20.0).
const CURRENT_SPEC_VERSION = readSpecVersion();

const CURATED_EXAMPLES = {
  base: {
    file: "examples/base/starter-kit.dsds.yaml",
    yaml: `schemaVersion: "${CURRENT_SPEC_VERSION}"
name: Acme Design System
$schema: https://designsystemdocspec.org/v${CURRENT_SPEC_VERSION}/dsds.bundled.yaml

entries:
  - id: acme-design-system
    kind: system
    ...

shared:
  - id: shared-a11y
    ...

refs:
  - href: ./starter-kit-fragments/button.dsds.yaml
    rel: file

$extensions:
  com.acme: {...}`,
  },
  shared: {
    file: "examples/base/starter-kit.dsds.yaml",
    yaml: `- id: shared-a11y
  name: Shared Accessibility Rules
  description: Cross-cutting accessibility rules, stated once and referenced from every entry they apply to.
  refs:
    - href: https://www.w3.org/WAI/WCAG21/quickref/
      rel: relates-to
  sections:
    - kind: guidelines
      for: all
      items:
        - id: touch-target
          statement: Minimum touch target 44x44px.
          level: must
  $extensions:
    com.acme: {...}`,
  },
  "common-combo": {
    file: "examples/entries/color-action-primary.yaml",
    yaml: `combos:
  - subject: "{color.action.primary}"
    level: must
    items: ["{color.surface.default}", "{color.surface.raised}"]
    note: Contrast is verified only against these surfaces; on any other background the label ratio is unproven.`,
  },
  "common-combo-target": {
    illustrative: "A list of the two forms a target takes, with comments.",
    file: "examples/entries/color-action-primary.yaml",
    yaml: `size.large               # a bare id
"{color.action.primary}"  # or a token reference`,
  },
  "common-example": {
    file: "examples/entries/button.yaml",
    yaml: `example:
  title: One primary action per surface
  description: A toolbar with one filled primary button and two lower-emphasis secondary buttons.
  showcase:
    kind: image
    url: https://cdn.acme.example/ds/showcase/button-primary-surface.png
    alt: A toolbar with one filled primary button and two lower-emphasis secondary buttons.
  ref:
    href: https://storybook.acme.example/?path=/story/button--primary
    rel: demo`,
  },
  "common-example-list": {
    file: "examples/entries/button.yaml",
    yaml: `- title: One primary action per surface
  showcase: {kind: image, url: https://cdn.acme.example/ds/showcase/button-primary-surface.png}
- title: Loading state
  ref: {href: ./stories/button.stories.tsx, rel: demo}`,
  },
  "common-extensions": {
    file: "examples/entries/button.yaml",
    yaml: `$extensions:
  com.acme:
    rationale: Multiple primary buttons compete for attention and force the user to guess which action is actually the recommended one.
    failureMode: A dialog ships with two primary-styled buttons (e.g. "Save" and "Save as draft"), and usability testing shows users default to the wrong one.`,
  },
  "common-id": {
    file: "examples/entries/color-action-primary.yaml",
    yaml: `id: color.action.primary`,
  },
  "common-id-tokenid": {
    file: "examples/entries/space-4.yaml",
    yaml: `color/action/primary`,
  },
  "common-id-namespaced": {
    file: "examples/entries/button.yaml",
    yaml: `acme.icon-library`,
  },
  "common-markdown": {
    file: "examples/entries/button.yaml",
    yaml: `statement: Do not use button when the action navigates to a new URL; use the link entry instead.`,
  },
  "common-ref": {
    file: "examples/entries/button.yaml",
    yaml: `- href: https://example.atlassian.net/browse/DS-482
  rel: relates-to
  role: Tracks the two-primary-buttons issue
  note: Filed after a usability test surfaced the ambiguity.
# or, pointing inside this document instead of outside it:
- to: shared-a11y#touch-target
  rel: same-as`,
  },
  "common-ref-list": {
    file: "examples/entries/button.yaml",
    yaml: `- to: getting-started
  rel: relates-to
- href: https://storybook.acme.example
  rel: demo`,
  },
  "common-ref-target": {
    file: "examples/entries/link.yaml",
    yaml: `# In a field named for one kind of pointer, like a guideline's evidence:
- href: https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html
  role: WCAG 2.2 SC 2.4.4 (A)
# or, the shorthand for an outside link:
- https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html`,
  },
  "common-ref-targets": {
    file: "examples/entries/button.yaml",
    yaml: `checks:
  - href: ./tests/button.a11y.test.ts
  - to: release-checklist#focus-visible-check`,
  },
  "common-requirement-level": {
    illustrative: "Shows `level` on two rules, not a level on its own.",
    file: "examples/entries/button.yaml",
    yaml: `- statement: Limit each surface to one primary button.
  level: should
- statement: Use buttons only for in-page actions, never navigation.
  level: must`,
  },
  "common-showcase": {
    file: "examples/entries/button.yaml",
    yaml: `showcase:
  kind: image
  url: https://cdn.acme.example/ds/showcase/button-primary-surface.png
  alt: A toolbar with one filled primary button and two lower-emphasis secondary buttons.
  note: Captured from the Storybook build, light theme.`,
  },
  "common-since": {
    file: "examples/entries/space-4.yaml",
    yaml: `since: 1.4.0`,
  },
  "metadata-metadata": {
    file: "examples/interop/my-element.dsds.yaml",
    yaml: `metadata:
  tags: [actions, button, cta]
  owner: ds@acme.example
  reviewed:
    - date: 2026-05-01
      by: human:ahormati
      note: Copy and contrast ratios re-checked; no changes needed.
  updated:
    date: 2026-06-02
    note: Added the loading trait and its guideline.
  origin:
    method: generated
    author: generated
    note: Generated from custom-elements.json (CEM schemaVersion 2.1.0) by cem-to-dsds.
  $extensions:
    com.acme: {...}`,
  },
  "metadata-metadata-note": {
    file: "examples/entries/button.yaml",
    yaml: `Reviewed against the latest Figma file; no changes needed.`,
  },
  "metadata-metadata-isodate": {
    file: "examples/entries/button.yaml",
    yaml: `2026-06-02`,
  },
  "metadata-entry-metadata": {
    file: "examples/entries/button.yaml",
    yaml: `metadata:
  status: {status: stable}
  since: 1.4.0
  group: color.action
  aliases: [btn]
  tags: [actions, button, cta, form-control]
  owner: ds@acme.example
  reviewed:
    - date: 2026-05-01
      by: human:ahormati
  updated: {date: 2026-06-02, note: Added the loading trait and its guideline.}
  origin: {method: authored, author: human}
  preview: {kind: image, url: https://cdn.acme.example/ds/showcase/button.png}
  $extensions:
    com.acme: {...}`,
  },
  "metadata-entry-metadata-statusvalue": {
    file: "examples/entries/button.yaml",
    yaml: `stable`,
  },
  "metadata-system-metadata": {
    file: "examples/base/starter-kit.dsds.yaml",
    yaml: `metadata:
  version: 1.4.0
  organization: Acme Corp
  url: https://design.acme.example
  license: MIT
  platforms: [react, web-component]
  tags: [design-system]
  owner: ds@acme.example
  reviewed:
    - date: 2026-05-01
      by: human:ahormati
  updated: {date: 2026-06-02}
  origin: {method: authored, author: human}
  $extensions:
    com.acme: {...}`,
  },
  "entries-entry": {
    file: "examples/entries/empty-state.yaml",
    yaml: `id: empty-state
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
  com.acme: {...}`,
  },
  "entries-entry-dispatch": {
    file: "examples/entries/empty-state.yaml",
    yaml: `- id: empty-state
  kind: entry
  name: Empty State
  description: Composition of components shown when a view has no content yet.
- id: button
  kind: component
  ...`,
  },
  "entries-component": {
    file: "examples/entries/button.yaml",
    yaml: `id: button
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
    paths:
      - ./src/Button.tsx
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
    role: DS Contracts`,
  },
  "entries-component-traitvalue": {
    file: "examples/entries/button.yaml",
    yaml: `id: loading
name: Loading
description: Shows a spinner in place of the label and blocks interaction while active, so an action can't be submitted twice.
examples:
  - title: Default loading state
    showcase: {kind: image, url: https://cdn.acme.example/ds/showcase/button-loading.png}
since: 1.4.0`,
  },
  "entries-system": {
    file: "examples/base/starter-kit.dsds.yaml",
    yaml: `id: acme-design-system
kind: system
name: Acme Design System
description: Acme's cross-platform design system. One source of truth for how Acme builds and documents interfaces.
metadata:
  version: 1.4.0
  organization: Acme Corp
  url: https://design.acme.example
  license: MIT
  platforms: [react, web-component]
  status: {status: stable}
extends: [{to: base-design-system}]
uses: [{to: button}]
refs: [{to: acme-brand-system, rel: relates-to}]
sections:
  - kind: section
    for: all
    title: Getting started
    freeform: [{title: Install, body: Add the package and its peer dependencies.}]
$extensions:
  com.acme: {...}`,
  },
  "entries-theme": {
    file: "examples/entries/dark.yaml",
    yaml: `id: dark
kind: theme
name: Dark
description: Inverted-luminance theme for low-light surfaces and user preference. Lets a product opt into a dark color scheme without redefining every token.
metadata: {status: {status: stable}}
extends:
  - to: light
refs:
  - href: https://www.figma.com/file/acme-dark-theme
    rel: design
sections:
  - kind: guidelines
    for: all
    items: [{statement: Test contrast against both themes before shipping., level: should}]
$extensions:
  com.acme: {...}
source: tokens/dark.tokens.json
colorScheme: dark`,
  },
  "entries-token": {
    file: "examples/entries/space-4.yaml",
    yaml: `id: space-4
kind: token
name: Space 4
description: A single step on the base spacing scale - 4 times the 4px base unit. Keeps spacing consistent across components without hand-picked pixel values.
metadata: {status: {status: stable}, group: space}
extends: [{to: space-base}]
alternatives: [{to: space-8}]
refs: [{href: https://www.figma.com/file/acme-spacing-scale, rel: design}]
sections:
  - kind: guidelines
    for: all
    items: [{statement: Use for default padding/gap; use space-8 for section spacing., level: should}]
$extensions:
  com.acme: {...}
tokenType: spacing
source: ./tokens.dtcg.json
combos:
  - subject: "{color.action.primary}"
    level: must
    items: ["{color.surface.default}", "{color.surface.raised}"]`,
  },
  "sections-definitions": {
    file: "examples/entries/button.yaml",
    yaml: `- kind: definitions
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
    com.acme: {...}`,
  },
  "sections-guidelines": {
    file: "examples/entries/button.yaml",
    yaml: `- kind: guidelines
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
    com.acme: {...}`,
  },
  "sections-steps": {
    file: "examples/entries/button.yaml",
    yaml: `- kind: steps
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
    com.acme: {...}`,
  },
  "entries-check": {
    file: "examples/entries/button-a11y-test.yaml",
    yaml: `kind: check
id: button-a11y-test
name: Button a11y test
description: Runs \`./tests/button.a11y.test.ts\` and fails when the rule doesn't hold.
source:
  - platform: react
    status:
      status: stable
    paths:
      - ./tests/button.a11y.test.ts
  - platform: ios
    status:
      status: planned
checkType: programmatic`,
  },
  "sections-guidelines-guidelineitem": {
    file: "examples/entries/button.yaml",
    yaml: `level: must
statement: Give an icon-only button an accessible name that matches its visible tooltip.
checks:
  - to: button-a11y-test
    note: vitest + axe-core
tags: [accessibility, naming]`,
  },
  "sections-definitions-definitionitem": {
    file: "examples/entries/button.yaml",
    yaml: `term: OK
definition: To confirm an action.`,
  },
  "sections-steps-stepitem": {
    file: "examples/entries/empty-state.yaml",
    yaml: `title: List loads with zero results
description: When a filter or search narrows the results to zero, the empty state renders in place of the list, with a heading, body text, and (if applicable) a primary action.
uses:
  - to: button
    role: Clears the filter or starts the relevant action.`,
  },
  "sections-examples": {
    file: "examples/entries/button.yaml",
    yaml: `- kind: examples
  for: all
  title: In use
  description: How the button looks and behaves in real screens.
  items:
    - id: button-loading
      title: Button while saving
      description: The label is replaced by a spinner, and the button ignores clicks until the save finishes.
      showcase:
        kind: image
        url: https://cdn.acme.example/ds/showcase/button-loading.png
        alt: A primary button showing a spinner in place of its label.
      ref:
        href: https://storybook.org/ds/button?path=/story/button--loading
        rel: demo`,
  },
  "sections-examples-exampleitem": {
    file: "examples/entries/button.yaml",
    yaml: `id: button-loading
title: Button while saving
description: The label is replaced by a spinner, and the button ignores clicks until the save finishes.
showcase:
  kind: image
  url: https://cdn.acme.example/ds/showcase/button-loading.png
  alt: A primary button showing a spinner in place of its label.
ref:
  href: https://storybook.org/ds/button?path=/story/button--loading
  rel: demo
uses:
  - to: color.action.primary`,
  },
  "sections-section": {
    file: "examples/entries/getting-started.yaml",
    yaml: `- kind: section
  for: all
  title: Troubleshooting
  description: Common problems and how to fix them.
  context: acme.troubleshooting
  items:
    - title: Note
      body: Generic items have no fixed fields - use freeform for prose instead.
  freeform:
    - title: Styles don't apply
      body: Confirm the base theme is imported before any component renders - a component's own CSS assumes the theme's custom properties already exist.
  $extensions:
    com.acme: {...}`,
  },
  "sections-section-dispatch": {
    file: "examples/entries/button.yaml",
    yaml: `- kind: guidelines
  for: all
  items:
    - statement: Limit each surface to one primary button.
      level: should
- kind: steps
  ...`,
  },
  "sections-section-freeformentry": {
    file: "examples/entries/getting-started.yaml",
    yaml: `title: Install
id: install
body: Add the package and its peer dependencies.
examples:
  - title: Install with the CLI
    ref: {href: ./install.sh, rel: file}
refs:
  - to: getting-started
    rel: relates-to
items:
  - title: Peer dependencies
    body: React 18+ and a theme provider higher in the tree.
$extensions:
  com.acme: {...}`,
  },
};

module.exports = { CURATED_EXAMPLES, CURRENT_SPEC_VERSION };
