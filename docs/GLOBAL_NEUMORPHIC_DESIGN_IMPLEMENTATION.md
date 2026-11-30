# Global Neumorphic Design Implementation

Branch: `updates`
Status: **Partial.** The shared tokens and shared components (cards, buttons, inputs, popovers, sidebar colours) use the Neumorphic palette and shadows. Module-by-module review, browser checks and mobile checks have **not** been done.

This supersedes the flat theme in `GLOBAL_DESIGN_SYSTEM_IMPLEMENTATION.md`. Its palette and shadow tokens are replaced.

## Design tokens

Colours (`frontend/src/app/globals.css`):

| Token | Value | Used for |
|---|---|---|
| `--ivory` (canvas) | `#EEEEEE` | Workspace background |
| `--surface` | `#F5F5F5` | Cards, popovers |
| `--white` | `#FFFFFF` | Highlights |
| `--parchment` / `--surface-muted` | `#EAEAEA` | Recessed inputs, secondary surfaces |
| `--amethyst` | `#EAEAEA` | Secondary button |
| `--royal-ink` (ink) | `#505050` | Primary text |
| `--royal-slate` (ink muted) | `#777777` | Secondary text |
| `--ink-subtle` | `#999999` | Muted text, placeholders |
| `--stone` (border) | `#D0D0D0` | Borders |
| `--royal` (accent) | `#555555` | Primary action, active state |
| `--royal-hover` | `#464646` | Primary action hover |
| `--danger` | `#C15B58` | Errors |
| `--success` | `#39866B` | Success |
| `--warning` | `#C58B42` | Warnings |

Shadows (`frontend/tailwind.config.ts`):

- `shadow-card`: raised, `6px 6px 14px #c8c8c8, -6px -6px 14px #ffffff`
- `shadow-popover`: larger raised shadow for dropdowns and dialogs
- `shadow-inset`: recessed, for inputs

Typography: Inter (unchanged from the previous step).

## Shared components

- `.btn`: rounded `xl`, raised shadow. Primary and secondary variants share it.
- `.field-input`: recessed (`shadow-inset`) on the muted surface, no border.
- `.card`: raised shadow (via `shadow-card`).
- Sidebar: light grey panel, `#555555` active item with white text, charcoal text.

## Deliberately not changed

- **Logo and brand**: preserved.
- **Routes, permissions, business logic and APIs**: unchanged.
- **Status colours in tables**: kept on the status colours only.

## Verification

- `tsc --noEmit` (frontend): passes.
- `npm run build` (frontend): passes.
- `next lint`: not run (no ESLint configuration in the project).
- Browser checks at 1280×720, 1366×768, 1440×900, 1536×864, 1600×900, 1920×1080, tablet and mobile: **not done**.
- Module review (login, dashboard, all management modules, Admin Console, Appearance, Settings, My Account): **not done**.

## Known issues to check

- **Contrast:** `#999999` text on `#F5F5F5` is below WCAG AA for small text. Use it only for placeholders and disabled states.
- **Depth:** Neumorphic shadows can make the inner edges of large tables look busy. Tables should keep flat separators; only cards and controls get the raised shadow.
- **Inputs:** recessed inputs can look like disabled fields. Check focus and error states closely.
- **Hover states:** raised buttons need a visible pressed state. The current hover only changes colour.

## Remaining work

- Review every module and modal in the browser and fix any hard-coded styles that do not use the tokens.
- Check the login page and the Admin Console.
- Check contrast on every text colour.
- Configure ESLint so `next lint` can run.
