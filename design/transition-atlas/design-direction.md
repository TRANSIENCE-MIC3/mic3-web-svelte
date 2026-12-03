# MIC3 — Transition Atlas

Design direction v0.1 · 27 October 2026 · November demonstration

## The decision

Build MIC3 as a **transition atlas with a scientific workbench**. The public experience should make the interconnected system understandable and memorable. The workbench should make assumptions, execution and evidence easy to inspect.

The feeling: considered, curious, exact, quietly ambitious. Think a contemporary research exhibition paired with a well-made scientific instrument. Warm mineral paper, green-black typography, restrained teal actions, citron highlights, generous editorial headings, precise diagrams and an unusually clear treatment of provenance.

The distinctive move is a single visual language that follows the user's work: **pathways → model relationships → workflow → result → evidence**. An abstract pathway illustration on the landing page becomes an intelligible model map in the next section. The same geometry appears in the workflow inspector and the lineage attached to a result. This is the creative concept, not simply a palette.

This is a recommended direction, not a claim that a jury would award it. Award-level execution still depends on final content, original art direction, implementation, usability and performance.

## Grounding and boundaries

D7.3MIC3v0.01.pdf, PDF pages 8–10, describes six perspectives: socioeconomic, energy system, product/end-use, material, industrial and environmental. It identifies OPEN-GEM, the Product and Service Database, OPEN-PROM, EU-MFA, REMIND-MFA, FORECAST-Sites, ITOM and LCA-TRANSIENCE. Six perspectives are not six executable models: the database is a distinct kind of component, and several perspectives contain multiple models.

Pages 11–18 describe selected exchanges and mappings; several other interface sections are unfinished. The document is domain evidence, not a UI specification. Its template instructions, placeholder prose, report typography and colors are not requirements. Do not infer execution readiness, complete couplings or a validated end-to-end scientific workflow from it.

The current frontend supplies authentication and a placeholder dashboard. Its README explicitly describes its palette as provisional and its runs/artifact UI as not implemented. The files delivered with this direction do not change those application screens or imply that their backend exists.

## Reference study: what to take, and where to stop

| Reference                                                                                                                                        | Observation / source basis                                                                                                                                    | Adaptation for MIC3                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Awwwards](https://www.awwwards.com/)                                                                                                            | Visually inspected the live homepage: outsized typography, generous whitespace, strongly framed media and compact navigation.                                 | Strong compositional hierarchy and one memorable hero. Keep ordinary navigation visible; avoid copying an agency portfolio's interaction cost into research tasks. |
| [Codegrid: scroll animation tutorial](https://www.youtube.com/watch?v=Y4jt0WLf8UM)                                                               | The published description covers clip-path reveals, SplitText and ScrollTrigger. Description reviewed; this is not a claim of frame-by-frame video analysis.  | One masked reveal and one explanatory scroll sequence. Use motion to disclose relationships; avoid animating every word or delaying access to content.             |
| [Codegrid: GSAP & ScrollTrigger](https://www.youtube.com/watch?v=1iVRHjreOUI)                                                                    | Tutorial description explicitly develops scroll animation from an Awwwards accordion reference.                                                               | Progressive disclosure is a useful model for explaining interfaces between models. Use real headings and native controls underneath the animation.                 |
| [Breakthrough Energy — State of the Transition 2023](https://2023.breakthroughenergy.org/)                                                       | Reviewed its intro and navigation: immersive staging, sector chapters, an explicit entry gate and a drag-to-navigate instruction.                             | Borrow the sense of an interconnected industrial system and distinct chapters. MIC3 should open directly and remain usable with ordinary scrolling and links.      |
| [ONTO — Science](https://studio-onto.com/science)                                                                                                | Studio case study describes organic visual objects that invite curiosity about technical subject matter. Case-study evidence, not an independent award audit. | Commission or generate purposeful system imagery later; keep the November signature achievable with vector geometry.                                               |
| [Our World in Data — interactive visualization redesign](https://ourworldindata.org/redesigning-our-interactive-data-visualizations)             | Documents chart controls, reuse and downloading graphics/data.                                                                                                | Every result combines interpretation, inspectable data and an export route.                                                                                        |
| [Our World in Data — FAQs](https://ourworldindata.org/faqs)                                                                                      | Explains chart citations, underlying providers and source access.                                                                                             | Place source and model version beside the result, and include provenance in exports.                                                                               |
| [GSAP ScrollTrigger documentation](https://gsap.com/docs/v3/Plugins/ScrollTrigger/)                                                              | Supports pinning, scrubbed timelines and triggered animation.                                                                                                 | Optional implementation tool for the public story only; introduce it after the static composition works.                                                           |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [animation guidance](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) | Accessibility baseline and guidance for disabling nonessential motion.                                                                                        | Target AA; also adopt reduced-motion behaviour from the AAA interaction-animation criterion. No conformance claim until tested.                                    |

These sources inform separate decisions. They do not demonstrate that an animation-heavy research platform is automatically effective.

## Directions considered

**Immersive observatory:** dark, cinematic, full-screen system imagery. Strong first impression, but expensive to execute and tiring for tables, forms and sustained analysis. Keep its dramatic contrast for one public chapter.

**Editorial research journal:** warm paper, serif headlines, structured articles. Excellent credibility and reading rhythm, but needs a distinctive interaction to communicate a modelling platform.

**Technical control room:** dense panels, graph canvas, monospace labels. Good for experienced modellers, but a poor introduction for policymakers and first-time visitors.

**Selected: Transition Atlas.** Use the journal's clarity as the foundation, the observatory's sense of scale in the public story, and the control room's precision inside the workbench. Both modes share tokens, model identities and the same evidence patterns.

## Visual specification

### Color and surface

| Token          | Value     | Role                                                      |
| -------------- | --------- | --------------------------------------------------------- |
| Paper          | `#F5F4EE` | Main public and workbench background                      |
| Surface        | `#FFFFFF` | Editable fields, result sheets, raised panels             |
| Surface quiet  | `#ECEFE7` | Selected neutral rows, secondary regions                  |
| Ink            | `#172B2A` | Headings, body, primary numerals                          |
| Muted ink      | `#596B66` | Secondary information and metadata                        |
| Teal           | `#00665C` | Primary light-surface actions and selected data           |
| Citron         | `#D8ED8A` | Dark-section primary action and focused editorial accents |
| Night          | `#102D2B` | One immersive public section; optional dark workbench     |
| Night text     | `#F0F4E9` | Content on dark surfaces                                  |
| Night muted    | `#A8BEB4` | Secondary dark-surface content                            |
| Divider        | `#D6DDD3` | Nonessential separators                                   |
| Control border | `#71847C` | Input boundaries requiring visible contrast               |
| Error          | `#B53C35` | Validation and failed execution                           |
| Warning        | `#825600` | Cautions and incomplete configuration                     |

Keep most of a working screen neutral. Teal identifies the next useful action; citron is a small emphasis, never body text on paper. Decorative gradients may occur within the hero artwork only. No glass behind editable fields or charts.

Calculated contrast against paper: ink **13.46:1**, muted ink **5.12:1**, teal **6.24:1**, input border **3.60:1**. Night text on night is **13.14:1**, night muted **7.46:1**, and night ink on citron **11.45:1**. These are pair checks, not full accessibility certification. Do not use the faint divider as the sole indication of a control.

Light is the default workbench. The optional dark theme is a complete semantic remapping, not an inversion filter. Exports remain white-background unless explicitly selected otherwise. The November scope can ship light workbench plus a fixed dark story section.

### Typography

Use **Manrope** for navigation, interface and most headings. **Newsreader** supplies occasional editorial emphasis on public headings; use a short phrase, not a whole application. **IBM Plex Mono** supplies run identifiers, versions, units and code. Bundle fonts locally for the demo; fallbacks are system sans, Georgia and system monospace.

| Role                   | Desktop size / line height    | Small-screen size / line height | Weight  |
| ---------------------- | ----------------------------- | ------------------------------- | ------- |
| Public display         | 88 / 90 px, −0.055em tracking | 44 / 46 px, −0.035em            | 500     |
| Public section heading | 48 / 54 px                    | 32 / 38 px                      | 500     |
| Workbench page heading | 32 / 40 px                    | 28 / 36 px                      | 500     |
| Panel heading          | 20 / 28 px                    | Same                            | 600     |
| Reading copy           | 18 / 29 px                    | 16 / 26 px                      | 400     |
| Interface body         | 14 / 21 px                    | 16 / 24 px for inputs           | 400–500 |
| Metadata               | 12 / 18 px                    | 12 / 18 px                      | 400     |

Use tabular numbers for data columns. Sentence case throughout. All-caps is limited to short 12px section labels. Reading columns are 60–70 characters wide. Avoid tiny gray metadata, especially in figures intended for projection.

### Radius, grid, space and depth

The standard card is **12px radius**. Buttons and inputs are **8px**. Small status labels are **4px**. Dialogs and large framed media are **16px**. Chart plotting areas and tables are square. Only identity dots and occasional status capsules are fully round. This deliberately makes the interface feel precise without looking severe.

Use a 4px spacing base: **4, 8, 12, 16, 24, 32, 48, 64, 96, 128**. Public sections use 96–128px vertical space, falling to 64px on small screens. Cards use 24px padding; compact panels use 16px. Related field label/control/help text use 8px gaps.

Public grid: 12 columns, 24px gutters, max width 1440px, 64px outer padding at wide desktop, 32px at tablet and 20px on phones. Workbench: 224px navigation, flexible center, optional 320px inspector; center stays useful without the inspector. At less than 1200px the inspector opens as a drawer. Below 900px navigation becomes a disclosure. At phone widths, workflows become ordered steps and result panels stack.

Use 1px dividers, 2px active indicators and a 2px focus ring with 3px offset. Cards mostly sit flat; reserve `0 8px 24px rgba(16,45,43,.08)` for popovers and `0 20px 64px rgba(16,45,43,.16)` for dialogs. Hover never changes an element's measured size.

### Graphic language

Use fine trajectories, registration ticks, sparse coordinate guides and annotated connection points. The pattern must relate to model structure, scenario paths or measurement. Decorative contours carry an “Illustrative system view” label if they could be mistaken for measured data. Do not put fictitious axes, geography or causal claims into the hero.

Diagram nodes have model names, component type and a short role; edges show direction and the exchanged variable when selected. A data source/database uses a separate shape or explicit type label. An overview of perspectives must not be mistaken for an executable dependency graph.

Use Lucide icons at 16/20/24px with consistent stroke. Always label important actions. Favor real industrial/product imagery with clear captions when available; avoid generic leaves, globes, laboratory stock images and decorative AI brain imagery. Photography should explain a sector or material. Consortium/funder marks belong in an accurate, readable footer, using supplied assets and required lockups.

## Information architecture and complete journey

Public navigation: **Explore · Models · Results · About** with **Open workspace** as the main action. Public browsing should not require sign-in. Workspace navigation: **Overview · Workflows · Runs · Results**; models remain accessible from workflow configuration. Keep help in a stable position.

| Stage      | Screen and key pattern                                             | What the user must understand                                                 |
| ---------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Arrive     | Editorial landing, short purpose statement and system artwork      | What MIC3 studies and why its connected models matter                         |
| Understand | Perspective overview with selectable model roles                   | Which component answers which question; what is a database versus a model     |
| Discover   | Model catalogue, searchable list or cards with meaningful filters  | Scope, inputs, outputs, documentation, access and actual availability         |
| Inspect    | Model detail with Overview / Inputs & outputs / Methods / Versions | Whether this model is appropriate and what assumptions it carries             |
| Start      | Workflow template selection                                        | What will execute and what is merely a conceptual relationship                |
| Configure  | Guided steps with an optional graph inspector                      | Scenario, geography, horizon, inputs, mappings and editable parameters        |
| Review     | Explicit pre-run summary                                           | Exact configuration, model versions, warnings and expected resources if known |
| Execute    | Run detail with ordered events and node states                     | Queued/running/completed/failed; last update; safe next actions               |
| Interpret  | Results explorer with baseline comparison and a data table         | What changed, units, context and limitations                                  |
| Trace      | Evidence drawer and input lineage                                  | Which model, run, assumptions and transformations produced the value          |
| Reuse      | Download chart/data/manifest, citation and duplicate configuration | How to reproduce or communicate this result                                   |

Model cards need name, perspective, one-sentence role, geographical/temporal scope where verified, current version where supplied, documentation and availability. Availability values should be separate from scientific validation: “Demo replay”, “Executable”, “Documentation only”. Never invent a “Validated” badge.

A workflow should begin from a curated template, not an empty infinite canvas. Use progressive disclosure: essential assumptions first, advanced parameters second. Preserve values when moving between steps. Show units beside fields. Inputs need labels, allowed ranges and inline errors. File mapping errors should identify the offending variable or row where possible.

Execution states: draft → validating → ready → queued → running → succeeded, with blocked, failed and cancelled alternatives. Cache reuse should be explicit (“Reused stored result”), not shown as a new computation. If progress is unknown, show elapsed time and the active stage, not a fabricated percentage. Reconnecting must preserve the run ID; rerun/duplicate must create an intentional new run.

Failure state example: “Energy price mapping is missing for Hydrogen. Review the mapping before starting this workflow.” Retain the configuration and offer a direct action. Empty state example: “No runs yet. Start with a workflow template.” A public result is a consciously published artifact; finishing a private run must not publish it automatically.

## Screen choreography

**Landing:** top navigation; “Explore how industry can change.”; two-line explanation; Explore the models and View demo results; a large trajectory plate. Follow with the six perspectives, one research question, a worked example, the model catalogue and accurate consortium attribution. Each section should make one point.

**Model catalogue:** a restrained list with a compact diagram preview. Search plus perspective and availability filters. Details open on a dedicated page so they can be linked and read. Avoid a decorative grid of identical cards when a comparison table is clearer.

**Workflow workspace:** left navigation, a visible workflow title and “Demo replay” marker, a compact stepper, central configuration or execution view, an optional right inspector. Review is a separate stage before execution. A graph has a synchronized accessible list; drag-and-drop is optional.

**Result:** a question-led title, context strip, dominant chart and two comparison metrics at most. Place interpretation directly below the figure. Data, methods and provenance remain one step away. Use one right inspector rather than several competing drawers. On a presentation screen, enlarge the chart and hide editing chrome without removing the demo label or source.

## Data visualization contract

1. Always show quantity, unit, region, scenario, time horizon, model/run and source context. Indices must state their base year. Percent difference and percentage-point difference are distinct.
2. Two scenarios first: baseline uses gray/dashed marks; selected scenario uses teal/solid marks. Additional series use stable categorical colors plus direct labels or line styles. A scenario's color persists across panels. Success/error colors belong to execution status, not political desirability.
3. Use line charts for trajectories, bars for category comparison, small multiples for several regions, and Sankey only for actual balanced flows with known units. Use maps only when geography answers the question. No decorative 3D charts.
4. Bar charts use zero baselines. If a line chart truncates its axis, make that visible. Shared comparisons use the same domain. Distinguish missing values from zero; do not bridge gaps silently.
5. Show uncertainty only when supplied with a defined meaning. Do not fabricate confidence bands. Different model outputs are not automatically statistically comparable.
6. Crosshair details should align the same year across series. Provide keyboard-selectable years and an equivalent table; hover cannot be the only access path. User-selected series should update chart, legend and table consistently.
7. Exports include visible context and a manifest: model/version, run/configuration ID, input dataset versions, transformations/mappings, geography, units, scenario and creation time. Publication citations use a verified DOI if one exists; never synthesize one.
8. Synthetic preview values carry “Illustrative data — not model output” beside the figure and in the download. A replay of real results instead identifies its archived run and original execution date.

## Motion and scrolling

Motion has three purposes: orient, connect and confirm. The application remains usable with motion off.

| Event                      | Specification                                                                            | Reduced-motion treatment        |
| -------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------- |
| Hover / pressed            | 120ms color or border; no magnetic displacement                                          | Immediate                       |
| Tab / small disclosure     | 180ms opacity, optional 4px offset                                                       | Immediate content swap          |
| Inspector                  | 240ms, 12px maximum travel, ease-out                                                     | Immediate                       |
| Public heading reveal      | 600ms line mask, 60ms stagger, once per visit                                            | Fully visible from first paint  |
| System story               | Three scroll chapters; at most 1200px extra scroll at desktop; preserve native scrolling | Three static annotated figures  |
| Model connection selection | 240ms emphasis change; one purposeful edge trace if helpful                              | Static highlighted edge         |
| Result change              | 240ms interpolate compatible shapes; preserve axes                                       | Immediate redraw                |
| Run status                 | Update only when status changes; polite announcement                                     | Same information without motion |

Default ease: `cubic-bezier(.22,1,.36,1)`. Fast easing: `cubic-bezier(.2,0,0,1)`. No bounce in scientific controls. No intro loader that waits for a decorative animation; no autoplay audio, continuous particle field, cursor replacement, forced snapping, horizontal-scroll trap or scroll hijacking. Disable sticky story sequences on small screens and with reduced motion.

Storyboard: **0–35%**, pathways suggest connected perspectives; **35–70%**, labeled model roles are disclosed; **70–100%**, one selected relationship connects to a result example. A visible “Skip to models” link bypasses the sequence. Labels stay as real text. At any scroll position, the visitor can reach the primary action.

Use CSS transitions for controls. Add GSAP only for the public narrative, dynamically loaded and cleaned up on navigation. Do not use a second smooth-scrolling library by default. A paused/static page should consume essentially no animation work. The concept preview demonstrates local state changes; it is not an implementation of this full scroll sequence.

## Component and interaction checklist

- Button: primary filled teal on paper; citron on night; secondary outlined; text action with underline. Heights 40px desktop / 44px touch. Loading preserves width and names the action. Disabled states explain their reason when needed.
- Field: 44px height; 8px radius; persistent label; unit suffix; help/error below. Required status in text. Never use placeholder as label.
- Card: 12px radius; one primary purpose; 24px padding. A clickable card exposes a real link and a visible focus state. Avoid nested competing click targets.
- Table: square geometry; 44–48px row; numeric alignment; sortable headers with direction and accessible labels. Horizontal scrolling stays within the table region only.
- Badge: compact text plus symbol when useful. Do not communicate running/failure/availability using hue alone.
- Dialog/drawer: descriptive heading, focus containment, Escape to close, return focus to opener. Never hide the close action behind hover.
- Toast: supplementary confirmation; errors and execution outcomes persist in the relevant view. Do not make a disappearing toast the only record of a failed run.
- Navigation: visible active indication plus text; deep links for models/results; browser back works; filters preserve meaningful state in URLs when supported.

## Accessibility and quality gates

Target WCAG 2.2 AA, native keyboard navigation, visible focus, 44px touch targets as a design goal, legible error text, accessible chart tables and live announcements only for meaningful state changes. Support 200% zoom and narrow reflow. Test the graph's list alternative and the entire workflow without a mouse. Check fonts and scientific symbols, including CO₂, on the demonstration machine.

Performance targets for the eventual site: LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 under representative conditions. These are acceptance targets, not measurements of the current frontend. The public hero should have a static initial representation, explicit dimensions and no dependency on a heavy canvas. Do not load animation machinery into routine workspace screens.

Content gate: every plotted value has an honest source status; model availability is correct; no unsupported coupling or scientific conclusion is presented as fact. Visual gate: compare landing, catalogue, workflow, error and result at 1440, 1024, 768 and 390px. Usability gate: a new visitor can explain MIC3, locate an appropriate model and interpret the demo's result without verbal rescue.

## November demo: smallest convincing vertical slice

Build **one complete, rehearsable story**: learn what MIC3 does → inspect a model → open a curated workflow → review assumptions → replay execution → compare an outcome → inspect its evidence → download the displayed data.

The domain candidate is the OPEN-GEM / OPEN-PROM relationship because the brief describes it in detail. The exact executable order, feedback iteration and approved variables require model-owner confirmation. A two-node diagram alone is not a complete scientific coupling implementation.

If approved model output is available, use an archived run with its metadata. Otherwise use a clearly marked illustrative dataset and a visible “Demo replay” execution mode. Changing assumptions must either select a corresponding known fixture or tell the user that the demo cannot compute that configuration. Never let an arbitrary slider imply a live scientific model.

| Priority  | Deliverable                                                                                                                                                                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Essential | Responsive landing with one signature system illustration; catalogue of supplied component roles; model detail; one curated workflow; review and replay; two-scenario result; data table; evidence panel; working CSV export; accessible static fallback |
| Next      | One polished scroll chapter, shareable demo result, presentation mode, a rehearsed validation failure and recovery                                                                                                                                       |
| Later     | Arbitrary workflow graph authoring, full asynchronous orchestration, genuine caching UI, teams/permissions, collaborative editing, every model connected, 3D/WebGL, full dark-mode workbench                                                             |

Proposed schedule, assuming a late-November demonstration: **27–30 October**, settle direction and obtain model-owner data/flow review; **2–6 November**, build static screens and fixtures; **9–13 November**, complete the vertical slice; **16–20 November**, motion, accessibility, performance and content review; **23–27 November**, rehearsal and freeze. If the event is early November, retain the static screens plus replay and omit the custom scroll sequence. These are planning dates, not a confirmed event date or a delivery guarantee.

Demo acceptance: rehearse a 3–4 minute journey on the actual presentation machine; keep local fonts and fixtures; test refresh/back, failure/recovery and CSV; verify that every “demo” label remains visible; retain a screenshot/video backup. No dead primary action should be on the demonstration path.

## Implementation handoff

`tokens.css` is the canonical proposed token sheet. It is scoped to `.mic3-atlas`, so it is safe to review before integration. It includes semantic aliases for existing shadcn components, radius, type, spacing, motion and dark-mode values. It has not been imported into `app/globals.css`.

Integrate tokens first, then establish Button, Field, ModelCard, RunStatus, EvidencePanel, ResultFigure and WorkflowStep. Build the public composition and workbench from those primitives. Keep data and run state separate from presentation. Real runs and demo fixtures must have distinct metadata, not just different button labels.

The proposed product needs model-owner decisions about executable availability, approved workflow order/iterations, valid input ranges and dataset versions. Visual direction can proceed now; scientific behaviour must follow those decisions.

**Design rule to carry into every implementation:** make the system compelling at a glance, and make the evidence inspectable on the next click.

## Concept verification

The accompanying interactive concept covers Explore, Workflow, Results and Design system. Checked the light desktop composition at 1024px, dark desktop composition, phone results at 390px, configure/review/replay, year selection, evidence disclosure and data-table contents. Key palette pairs were calculated using relative luminance; preview JavaScript passed a syntax check and element IDs were checked for duplicates. The final concept offers an inspectable CSV preview, not a verified file download. It uses remote font delivery for convenience; production/demo fonts should be local. Full scroll choreography, backend execution, scientific validity, comprehensive accessibility and the performance targets remain future implementation checks.
