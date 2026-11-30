# Global Design System Implementation

Branch: `updates`
Status: **Partial.** Shared tokens, typography and the shared button, card and field styles are updated. Module-by-module visual review and browser checks have **not** been done.

## Typography

- Font: **Inter** (self-hosted by Next.js through `next/font/google`), replacing IBM Plex Sans. Set in `frontend/src/app/layout.tsx` and applied in `frontend/src/app/globals.css` with a `system-ui, sans-serif` fallback.
- Weights loaded: 400, 500, 600, 700.
- Tables use tabular numerals (`font-variant-numeric: tabular-nums`) so amounts and IDs align.

## Colour tokens (`frontend/src/app/globals.css`)

| Token | Value | Used for |
|---|---|---|
| `--ivory` (canvas) | `#F7F7F5` | Main workspace |
| `--white` (surface) | `#FFFFFF` | Cards, forms, tables |
| `--parchment` | `#EEEEEC` | Secondary surfaces |
| `--amethyst` | `#EEEEEC` | Secondary button, soft tint |
| `--amethyst-hover` | `#E4E2DE` | Hover on soft tint |
| `--stone` (border) | `#E4E2DE` | Subtle borders |
| `--heather` (border strong) | `#CECBC5` | Input borders |
| `--royal-ink` (ink) | `#222222` | Primary text |
| `--royal-slate` (ink muted) | `#666666` | Secondary text |
| `--ink-subtle` | `#929292` | Muted text, placeholders, disabled |
| `--royal` (accent) | `#242424` | Primary action |
| `--royal-hover` | `#333333` | Primary action hover |
| `--danger` | `#C43A32` | Errors |
| `--success` | `#16865A` | Success |

The `--royal*` names are kept for compatibility. Their values changed; the names did not, so existing classes still work.

## Shared components

- `.btn` and `.btn-primary` / `.btn-secondary`: pill-shaped (`rounded-full`).
- `.card`: unchanged structure, uses the new border and surface tokens.
- `.field-input` and `.field-label`: unchanged structure, new tokens.
- `.field-hint`: now uses the secondary text colour for readability.

## Deliberately not changed

- **Sidebar colours** (deep indigo panel, gold accent): kept as part of the existing brand identity. The reference image is light, so this is a decision to confirm.
- **Kenzo logo and brand colours**: preserved.
- **Warning colour** (`--warning`): the reference value `#D99127` is too light for text on white. The existing darker value is kept for text; `#D99127` can be used for icons or backgrounds if needed.

## Files modified

- `frontend/src/app/layout.tsx` (font)
- `frontend/src/app/globals.css` (tokens, base font, tabular figures, button radius, hint colour)

## Verification

- `tsc --noEmit` (frontend): passes.
- `npm run build` (frontend): passes.
- `next lint`: not run (no ESLint configuration in the project).
- Visual checks at 1280×720, 1366×768, 1440×900, 1536×864, 1600×900, 1920×1080 and on mobile: **not done**.
- Module-by-module review (login, dashboard, all management modules, forms, modals, reports, Admin Console): **not done**.

## Remaining work

- Review every module and modal in the browser and fix spots that still look different (inline styles, custom components).
- Check contrast of `#929292` text on white; it is below WCAG AA for small text, so use it only for non-essential content.
- Decide whether the sidebar should move to the light palette.
- Configure ESLint so `next lint` can run.
