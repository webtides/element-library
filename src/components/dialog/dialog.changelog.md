# Change Log

All notable changes to this component live here. Versions refer to the parent `@webtides/element-library` release (see root [`CHANGELOG.md`](../../../CHANGELOG.md)); components no longer version independently.

The format is based on [Keep a Changelog](https://keepachangelog.com/).

<!--
   When your PR touches this component, add an entry under Unreleased and
   mirror it (prefixed with the component name) in root CHANGELOG.md.
   Uncomment headings as needed.
-->

## Unreleased

## [0.6.0] - 2026-12-01

### Fixed

- What is in a closed dialog the browser creates is not in the page before the dialog has rendered. A dialog a framework inserts after a navigation on the client has no shadow root of a server, and element-js gives an element its root with the first render, a frame after it has connected (and not while the tab is in the background). Until then the content lay in the page as if it were part of it: the buttons of a closed dialog had a box and took a click and the focus, and a test tool that asked right after the insert found them visible. The dialog attaches its shadow root when it connects now, where it has none: a root without a slot shows nothing of what is in the dialog, and the first render fills it. A server-rendered dialog keeps its root as it is, and a dialog that is created open opens as before. The time before the element is defined is the page's: the readme has the rule for it (`el-dialog:not(:defined)`). ([#216](https://github.com/webtides/element-library/issues/216))
- The dialog has no focus ring around its surface while the `<dialog>` itself has the focus. The platform gives it the focus where nothing in the dialog takes it, and one browser does where the controls are in a slot (two `el-button` in the footer of a dialog without a close button, in Safari on a phone). The browser drew its own ring around the whole surface then, in the colour of the system. The surface is no control; a control in the dialog keeps its ring, and a page that wants one around the surface writes it for the part (`::part(base):focus-visible`). ([#213](https://github.com/webtides/element-library/issues/213))

## [0.4.0] - 2026-11-27

### Fixed

- A dialog is never higher than what the browser shows. Its greatest height counted the address bar of a phone in (`100vh`), so the footer of a long dialog was below the edge while the bar was there. It follows the bar now (`100dvh`). ([#183](https://github.com/webtides/element-library/issues/183))
- On a phone whose page reaches under the notch and the home indicator (`viewport-fit=cover`), the dialog keeps out of the room the system takes at the edges of the screen, and is in the middle of what is left. Elsewhere nothing changes.

## [0.3.0] - 2026-11-17

### Changed

- On a touch screen (`@media (any-pointer: coarse)`) the close button is at least `--el-touch-target` wide and high (20 × 20 px before). Its icon keeps its size, and the header grows with the button. Unchanged on a fine pointer and without the token.
- `dialog-after-show` and `dialog-after-hide` fire only when the dialog has got there. A way that is cut short has none, so after `dialog-show` comes `dialog-after-show` or `dialog-hide`, and after `dialog-hide` comes `dialog-after-hide` or `dialog-show`; before, `dialog-after-show` could fire after the dialog had closed again. The promises of `show()` and `hide()` resolve when the dialog is at rest, at whichever end, and never reject; a `show()` while the dialog is still coming in waits for that way, where it resolved at once. Two changes of `open` before the next frame that cancel each other do nothing and fire nothing. Nothing changes for a dialog that opens and closes undisturbed. ([#110](https://github.com/webtides/element-library/issues/110))

### Fixed

- A dialog that is taken out of the page while it is open gives the page its scrolling back. Before, the page stayed locked (`overflow: hidden` on the document) with no dialog left to close, and a dialog opened later did not unlock it either, because the lock counts its holders. Put back into the page while `open`, the dialog opens as a modal again; before, it was shown in the flow of the page, without a backdrop and without taking the focus.
- An empty footer takes no room. The footer was meant to be left out without content, but the rule for it never matched, so a dialog without a footer had the padding of the footer (`--el-space-4`, 16 px with the shipped themes) as extra room under its body. A footer that gets content later appears with it, and the footer of a server-rendered dialog is shown.
- Opening and closing in quick succession no longer leaves the dialog out of step with `open`. A dialog that was closed and opened again while its way out was still running stayed closed with `open` still `true`: nothing was shown, the promise of `show()` never resolved, and the next `show()` did nothing. A button that toggles the dialog and is clicked twice got there. A dialog that was opened and closed again at once kept the class of its shown state, and came in without its transition the next time. Now the last value of `open` wins: a dialog that is closed on its way in turns back, one that is opened on its way out turns round and is shown again. ([#110](https://github.com/webtides/element-library/issues/110))
- A `<form method="dialog">` inside the dialog closes it, as the readme has said since 0.1.0. It never did: the form is a child of the element and the `<dialog>` is in the shadow root, so the platform found no dialog above the form to close. The dialog now closes for the `submit` of such a form itself: by its submit button, by `Enter` in one of its fields, by a button that belongs to it through the `form` attribute, and by a button with `formmethod="dialog"` in a form with another method. It closes without `dialog-request-close`; a listener that calls `preventDefault()` on the `submit` keeps it open, and so does a form that is not valid. There is no `returnValue`: the button that was used is `event.submitter` in the listener. ([#111](https://github.com/webtides/element-library/issues/111))
- `show()` and `hide()` wait for the dialog also when `open` got its value just before the call, in the same frame: set by hand, or by `requestClose()`. Such a call resolved at once, while the dialog was still shown (or still closed), because the dialog begins to move with the next frame. ([#112](https://github.com/webtides/element-library/issues/112))

## [0.1.2] - 2026-06-04

### Fixed

- The published package now ships the runtime `src/utils/transitions.js` and `src/utils/body-scroll.js` this component imports; `0.1.1` shipped only their type declarations, so importing `el-dialog` from the published package failed to resolve `../../utils/*.js`. Fixed via the root `files` allowlist (see root [`CHANGELOG.md`](../../../CHANGELOG.md)).

## [0.1.0] - 2026-06-03

### Added

- Initial release of `el-dialog` — a modal dialog built on the native `<dialog>` element. The platform provides focus trapping, background `inert`, top-layer rendering, focus restoration and `<form method="dialog">` auto-close; the component adds an animated, cancelable open/close lifecycle and ref-counted body-scroll locking that compensates for the removed scrollbar width (no layout shift on open).
- Properties `open` (reflected), `label`, `no-header` (reflected) and `close-label`.
- Methods `show()` / `hide()` (both resolve after their transition) and `requestClose(source)`.
- Events `dialog-show`, `dialog-after-show`, `dialog-hide`, `dialog-after-hide`, the cancelable `dialog-initial-focus`, and the cancelable `dialog-request-close` (with `detail.source` of `'close-button' | 'keyboard' | 'overlay'`).
- Slots: default (body), `label`, `header-actions` and `footer` (collapses when empty).
- CSS parts `base`, `header`, `title`, `header-actions`, `close-button`, `body`, `footer`; the `open` custom state; and the `--el-dialog-width`, `--el-dialog-overlay-background` and `--el-dialog-enter-offset` tokens on top of the shared `--el-*` vocabulary.
