# Profile Dropdown Layout Fix

Branch: `updates`
Status: **Fixed by code review and build. Not yet checked in a browser.**

## Root cause

The profile menu is positioned absolutely inside the sidebar. The sidebar panel had `overflow-hidden` (added in the floating-panel redesign), so the menu was clipped at the panel's edge. The same clip cut off the collapse button on the panel's right edge.

## Fix

- `frontend/src/components/sidebar.tsx`: removed `overflow-hidden` from the sidebar panel. The rounded corners are now applied to the background image layer instead, so the image still stays inside the panel.
- The menu now overlays the page. The sidebar keeps its stacking order (`z-30` on desktop) above the header, so the menu sits over the header as intended.

## Other changes

- `frontend/src/components/account-menu.tsx`: removed the icons from "My account", "Change profile photo" and "Sign out". The camera badge on the avatar is kept, because it marks the photo as changeable.

## Files modified

- `frontend/src/components/sidebar.tsx`
- `frontend/src/components/account-menu.tsx`

## Verification

- `tsc --noEmit` (frontend): passes.
- `npm run build` (frontend): passes.
- Browser checks at 1280×720, 1366×768, 1440×900, 1536×864, 1600×900, 1920×1080, sidebar collapsed and expanded, tablet and mobile: **not done**.
- Interaction checks (open, close on click outside and Escape, My account, Change profile photo, Sign out, keyboard focus): **not done**.

## Remaining issues

- Verify the menu in the browser at each size and at 100% zoom.
- Check the menu does not overlap the header in an awkward way when the sidebar is scrolled.
