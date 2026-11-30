# Global Icon Removal Audit

Branch: `updates`
Status: **Partial.** The sidebar and the profile dropdown are done. The rest of the application still uses icons and has not been audited.

## Scope found

- 96 frontend files import icons.
- 452 icon uses in total.

## Done

### Sidebar (`frontend/src/components/sidebar.tsx`)

- Removed the navigation icons.
- Labels are the only navigation indicator.
- Collapsed desktop rail: each item shows a two-letter text marker in place of its icon (for example "VM" for Vendor Management). Labels are hidden in this mode.
- Kept: the collapse and close buttons, and the chevron on expandable groups (needed to show that a group can be opened).

### Profile dropdown (`frontend/src/components/account-menu.tsx`)

- Removed the icons from My account, Change profile photo and Sign out.
- Kept: the camera badge on the avatar (marks the photo as changeable).

## Retained functional indicators

- Sidebar collapse and expand chevrons.
- Profile avatar camera badge.

## Not yet audited

- Header: search, menu toggle and payment alert icons. The menu toggle and alert icon are functional and should stay.
- Dashboard cards and page headings.
- All management modules (Vendor through Delivery), reports, Admin Console, Appearance, Settings and My Account.
- Forms (password visibility toggle must stay), tables, filters, dropdowns, pagination, modals and empty states.
- Buttons across all modules.

## Verification

- `tsc --noEmit` (frontend): passes.
- `npm run build` (frontend): passes.
- Browser checks of the changed sidebar and dropdown: **not done**.

## Next steps

Remove the remaining decorative icons in batches, starting with the most-used shared components (buttons, `icon-btn`, table action columns, dropdowns, modals), then page headings and dashboard cards. Keep the functional indicators listed above.
