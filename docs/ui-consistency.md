# UI consistency plan

Two surfaces, two themes, one set of rules.

| Surface                                        | Theme                          | Where                                           | Feel                           |
| ---------------------------------------------- | ------------------------------ | ----------------------------------------------- | ------------------------------ |
| **Site**: landing, models, workflows, showcase | **Atlas** (light, paper, teal) | `src/lib/styles/atlas.css`, `layout.css` tokens | Editorial, scientific, minimal |
| **Tool**: `/maker`                             | **Studio** (dark, amber)       | `src/lib/studio/`                               | Dense, precise, full screen    |

## Rules (both themes)

1. **Interactions never resize anything.** Hover, focus, selection, tab switches and loading
   states keep every box the same size. Content that swaps reserves its largest footprint up
   front. Verify by snapshotting element rects before and after.
2. **One control, one look.** Each kind of control has exactly one implementation per theme:
   - Site: `atlas-button` (primary / `secondary`), `atlas-text-link`, `IconButton`,
     `ButtonGroup` (segmented). No ad-hoc `.btn` / `.tool` classes in pages.
   - Studio: `Button`, `IconButton`, `Toggle`, `Select`, `NumberField`, `Chip`, `Tabs`,
     `Section`, `Field`, from `#lib/studio`.
3. **Same height in a row.** Controls that sit together share one height: 32px for site
   toolbars, 28px for studio fields, 26px for studio top-bar buttons. A segmented group is
   built from the same buttons as single icon buttons. It is never a padded pill holding
   smaller buttons next to bigger standalone ones.
4. **Hit areas ≥ 32px** and stable: an interactive SVG mark gets an invisible hit rect that
   covers its mark _and_ its label, so moving across it never flickers between states.
5. **Scrollbars are styled and rare.** Thin and rounded, with a transparent track, defined once
   per theme. Fixed-size areas only scroll when their content really overflows; prefer fitting
   (truncate with a title, wrap, or paginate) over adding a scroller.
6. **Disabled looks disabled the same way everywhere**: 40% opacity, default cursor, no hover.
7. **Focus is visible**: a 2px ring in the theme accent, offset 2px, on every interactive element.
8. **Icons are 14px in toolbars, 16px in buttons with text**, from `@lucide/svelte`.

## Inventory and fixes

| Where                                | Problem                                                                              | Fix                                                                                  |
| ------------------------------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Chart card toolbar (`ChartView`)     | Padded segmented group next to plain bordered buttons; different heights and borders | `ButtonGroup` + `IconButton`, all 32px with one border                               |
| Scrollbars (tables, panels, heatmap) | Browser default bars                                                                 | Global thin scrollbar styles; heatmap no longer scrolls (it fits)                    |
| Maker                                | Light form controls in a tool context; no full-screen layout                         | Rebuilt at `/maker` on the Studio system                                             |
| Showcase                             | Lived at `/charts` next to the tool                                                  | `/showcase`, a gallery of the same `ChartView` cards; "Edit" opens `/maker`          |
| Hero map                             | Hover targets are the small node marks: moving across a label flickers               | Fixed hit rect per node (mark + label), plus a 120ms leave grace                     |
| Buttons in auth pages                | shadcn `Button` next to `atlas-button` elsewhere                                     | Keep shadcn only inside shadcn composites (menus, dialogs); pages use `atlas-button` |

## Studio design system (from the reference tool)

Tokens live as CSS custom properties on `.studio` (see `src/lib/studio/studio.css`).

| Token                | Value                   | Use                                                            |
| -------------------- | ----------------------- | -------------------------------------------------------------- |
| `--st-bg`            | `#1a1a1a`               | App background, canvas frame                                   |
| `--st-panel`         | `#212121`               | Rail, inspector, top bar, drawer                               |
| `--st-raised`        | `#2a2a2a`               | Inputs, hover rows                                             |
| `--st-border`        | `#303030`               | Hairlines between panels and rows                              |
| `--st-border-strong` | `#3d3d3d`               | Input borders, outline buttons                                 |
| `--st-text`          | `#e6e3de`               | Primary text                                                   |
| `--st-muted`         | `#9a958d`               | Labels, secondary text                                         |
| `--st-faint`         | `#64605a`               | Disabled, placeholders                                         |
| `--st-accent`        | `#d6a25a`               | Amber: section headers, toggles on, primary button, active tab |
| `--st-accent-ink`    | `#1a1a1a`               | Text on amber                                                  |
| `--st-accent-soft`   | `rgb(214 162 90 / 14%)` | Selected rail item, pressed chips                              |
| `--st-danger`        | `#e0705f`               | Errors, destructive                                            |

- **Type**: UI in Manrope 12px (labels 11px); section headers 10px, uppercase, 0.12em
  tracking, amber; values, data grid and code in IBM Plex Mono 11px.
- **Shape**: radius 4px (fields), 6px (buttons), 999px (toggles, value pills).
- **Density**: rows 28px; panel padding 12px; 4px spacing grid.
- **Layout**: top bar 40px · rail 184px · inspector 280px · canvas (white chart surface on
  `--st-bg`) · data drawer 280px, collapsible.
