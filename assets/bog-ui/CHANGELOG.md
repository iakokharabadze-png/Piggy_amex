# BOG UI — changelog

Newest first. Every library update adds an entry here. Per-component notes also appear on the docs home page under **What's new** (`docs/components.js` → `BOG_UPDATES`).

## 2026-12-02 — Tour Popover: close button stays round

### Fixed
- **Tour Popover**: with a long text the close button in `.bog-tour__head` was squeezed into an oval. It no longer shrinks. Found while building the deposits prototype.

## 2026-11-16 — Illustration: inline SVG that follows dark mode

### Added
- **UI Elements › Illustration** accepts an inline `<svg>` as well as an `<img>`. Shapes with a class `f-illustration-<name>` (fill) or `s-illustration-<name>` (stroke) take their colour from the matching `--illustration-*` token, so the art switches with `data-theme="dark"` like the Figma illustrations do. An `<img>` can't read page tokens and stays light. Found while building the deposits prototype.

## 2026-11-13 — Radio Card fix

### Fixed
- **Radio / Checkbox Card with a list group:** the control no longer wraps below `.bog-choice-card__list` when right-aligned, and it now sits by the title instead of the vertical centre (`components/choice-card.css`). Found while building the deposits prototype.

## 2026-11-11 — Account Select, icons

### Changed
- **Account Select opens the Account Picker Page, never a Bottom Sheet.** `data-page="<id>"` points to a full-screen `.bog-account-page` (new `components/account-page.css`). Tap an account, then Choose (`data-page-choose`) to fill the field and go back; Back (`data-page-close`) or Escape leaves the value unchanged. Older `data-sheet` markup is converted into a page automatically. Plain Selects still open a Bottom Sheet.
- **The page uses the Account Picker motion** from the Figma Component Motion Guidelines (`BOG.pickerPageIn`):
  - **Open:** the screen slides in 190 px and fades in, the section title (`data-picker-title`) rises, then the cards rise in turn.
  - **Select:** the selected card's border fades in.
  - **Error:** with nothing chosen, the list shakes.
  - **Back:** the page load in reverse (250 ms). This one is a BOG UI choice, since the guide has no exit motion.
  - Pickers sit in a `.bog-picker-group`.

### Fixed
- **Icons that didn't show up.** `--icon: url(...)` written relative to the page or to a prototype's own CSS was looked up inside `bog-ui/components/`, so the icon 404'd and disappeared (Icon Button, Button, List items, everywhere `.bog-icon` is used). `bog-ui.js` now finds the file and pins its full URL.
- **`data-icon="name"`** now works for every icon in `icons/` (`name.svg`, `name-16.svg` or `name-24.svg`), not only the 12 with CSS rules.
- **A missing icon** now shows the placeholder and a `bog-ui:` console warning instead of an empty space.
- **Code Input keypad:** a keydown from a non-element target no longer throws.

### Docs
- Account Select page rebuilt around the Account Picker Page. README: new **Icons** section, updated Account Select and Account Picker Page rows.

## 2026-11-11 — Colour tokens and brand themes (shared package)

Merged from `bog-ui-update-2026-11-11`. It applied cleanly, and our own components and fixes were kept.
- **`tokens-colors.css`:** Retail light/dark, plus Business, SOLO, Wealth and Express Lombard through `<html data-bog-theme="…">`.
- **New motion:** Chip on/off, Asset Card load-in, Amount currency switch with the odometer (`components/odometer.css`), Numeric Stepper limit shake, Feature Notes layout.
- **UX audit fixes:** fields link their helper and error text, Escape closes only the top modal, read-only rows can't be changed, toast timings, chart summaries.
- **Radio Button:** unselecting the selected option is now opt-in (`data-deselectable`).
- **Docs:** brand picker, Colors section on the Tokens page, Radio Documentation tab.

## 2026-11-04 — Components update (shared package)

- Library reorganised into 76 components in categories.
- New or replaced components: Search, Segmented Control, Tabs, Tooltip, Progress, Tracker, Navigation Bar (`bog-navbar`), Sticky Bar (`bog-stickybar`), Tab Bar (`bog-tabbar`), OTP, PIN, Keyboard Numeric (`bog-keypad`), Choice Card.
- Kept from BOG UI: Wizard Progress, Code Input, Menu.

## 2026-11-03 — Motion update (shared package)

- Motion for Toggle, Radio, Checkbox, Bottom Sheet, Toasts and Result Page.
- Docs site redesigned, with What's new on the home page.
