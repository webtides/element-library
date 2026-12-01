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

### Changed

- A menu stays in the viewport when its button scrolls out of it, where it left the viewport with the button before. ([#212](https://github.com/webtides/element-library/issues/212))
- A menu at a point is placed at it again when the viewport has another size, a window that is resized or a phone that is turned. It was placed once before, and stayed where it was. ([#212](https://github.com/webtides/element-library/issues/212))

### Fixed

- A menu with room on neither side of what it is opened at is whole in the viewport. A menu of ten entries, opened at a row in the middle of a phone that lies on its side or of a low window, is higher than the room below the row and higher than the room above it: it went to the side with more room and left the viewport there, so its first or its last entries could be reached by no finger and no pointer, and nothing scrolled, as the menu was lower than the viewport. It is pushed back into the viewport now and lies over what it was opened at, as the menu of the system does. That holds at its own button, at an element and at a point (`show()`, `showAt()`), at the left and the right of a button as well, and whenever the menu is placed again: when the page scrolls, when the viewport has another size, when its entries change. A menu that is higher than the viewport scrolls in its panel, from its first entry to its last, as before. ([#212](https://github.com/webtides/element-library/issues/212))

## [0.5.0] - 2026-11-27

### Changed

- A page that gave the room back itself, with a margin for an `el-divider` in a menu, takes that rule out: the margin adds to the room now. ([#206](https://github.com/webtides/element-library/issues/206))
- The panel is no part of a row of joined buttons: it stops the property that pulls a button over its neighbour there (`--_el-group-overlap`), as the ones for the corners and the line. ([#206](https://github.com/webtides/element-library/issues/206))

### Fixed

- An `el-divider` between two entries has its room above and below on a page whose stylesheet takes the margin off every element (`* { margin: 0 }`, the reset of Tailwind CSS v4). The menu gave that room to the line as a margin (`::slotted`), and a rule of the page wins over such a rule: the line touched the entries. The menu names the room in a property that inherits now, and the line takes it in its own shadow root. ([#206](https://github.com/webtides/element-library/issues/206))
- An open menu keeps the keyboard wherever the focus is. `Escape` closes it and gives the focus back to what it was opened for, and the key does not reach the page behind; `ArrowDown` and `ArrowUp` bring the focus to its first and to its last entry; the Tab key closes it, and the focus moves on from where it is. The menu heard its keys on its panel alone: an open menu whose entries did not have the focus was left with no key, and `Escape` closed what was behind it. It hears them at the window now, for as long as it is open. ([#202](https://github.com/webtides/element-library/issues/202))
- A press on the heading of a group, on a line or on the padding of the panel leaves the focus on the entry that had it, and the arrow keys go on from there. The focus was nowhere in the page after such a press. Where no entry had the focus, the panel takes it itself: it has `tabindex="-1"`, and is no stop of the Tab key. ([#202](https://github.com/webtides/element-library/issues/202))
- A menu that is open at a point closes when what it was opened for scrolls away under it: the page, or a region around the row, also one in a shadow root the row is slotted into (the content of an `el-app-frame`). The menu stayed where it was, over another row and with the actions of the first one. The focus goes back to what the menu was opened for without scrolling to it, so the scroll goes on. A scroll inside of a long menu, and one of a region that does not move the row, leave the menu open, and a menu at an element follows the element as before. ([#204](https://github.com/webtides/element-library/issues/204))
- The button of a row closes the menu it has opened: a second press on the element the menu is open at closes it, and it stays closed, with the listener of the readme (`menu.showAt(button)` for a click) and nothing more. The press closed the menu when the pointer went down, as a press beside it, and the click of the same press opened it again: `menu-hide`, then `menu-show`, and a button that said `aria-expanded="true"` and could not collapse what it had expanded. The menu stays open now while the pointer is down on that element, and the `showAt()` that is called with the click closes it. A call with no press before it opens the menu as before. ([#203](https://github.com/webtides/element-library/issues/203))
- A menu that is opened with `showAt()` is where it was opened while its own element is out of view, below a long list for example. It was at its own element instead, off the screen: the element was placed once before it had taken its place from `showAt()`, and that placement, which had to try the other side, was done after the right one. The panel is placed once it is shown now, and one placement at a time.
- Entries that the page renders after the menu has opened, and entries whose element is defined after it, get the focus once they are there: the first one, or the last one where `ArrowUp` has opened the menu. The menu is placed again for its new size. The focus stayed where it was, and a menu at a point kept the place of an empty panel. ([#202](https://github.com/webtides/element-library/issues/202))

## [0.4.0] - 2026-11-27

### Added

- Initial `el-menu`: a menu button. A button of the page in the `trigger` slot opens a list of actions, which are `el-menu-item` elements. To assistive technology it is a menu (`role="menu"`) of menu items, and the button says that it opens one and whether it is open (`aria-haspopup="menu"`, `aria-expanded`). ([#167](https://github.com/webtides/element-library/issues/167))
- A click, `Enter`, `Space` and `ArrowDown` on the button open the menu and put the focus on its first entry, `ArrowUp` on its last. In the menu the arrow keys move through the entries and around the ends, `Home` and `End` go to the first and to the last, and a letter goes to the next entry that starts with it.
- `Escape` closes the menu and gives the focus back to the button. The Tab key closes it and moves on, and a click beside it closes it.
- Choosing an entry closes the menu and fires `menu-select`, with the entry in `detail.item` and its `value` in `detail.value`. `menu-show` and `menu-hide` tell of the menu itself, `open` (reflected) and `:state(open)` say whether it is shown, and `show()`, `hide()` and `toggle()` open and close it from a script.
- The panel is a native popover in the top layer: nothing clips it, and it moves nothing on the page. It is placed at the button with Floating UI, at the side `placement` names (`bottom-start` by default) with a gap of `distance`, on the other side without room there, and never outside of the viewport. A long menu scrolls in what the browser shows. The menu opens and closes that popover itself (`popover="manual"`): a pointer that goes down beside it closes it, `Escape` in the menu closes it and leaves a dialog around it open, and a menu that opens closes the one before it. One the platform closes (`auto`) would be gone when the finger of a long press is lifted.
- A surface, a border and a shadow from the tokens, with the colours of the system without a theme. `--el-menu-min-width` (`10rem`) and `--el-menu-max-width` (`20rem`) bound its width. An `el-divider` in the menu is a line between two entries.
- `showAt(place, opener)`: one menu for many things, the rows of a list. It opens the menu at a point of the viewport, for a right click or a long press, with the corner of the menu at the point and the menu inside of the viewport, or at an element of the page, the button of a row, placed as at its own button. ([#186](https://github.com/webtides/element-library/issues/186))
- What the menu is opened for is its `opener`: the property while the menu is open, `detail.opener` of `menu-select`, and what gets the focus back. An open menu moves when `showAt()` is called again, and tells of both rows (`menu-hide`, `menu-show`).
- A button of the page that says that it opens a menu (`aria-haspopup="menu"`) is told whether the menu is open for it (`aria-expanded`), and gives the menu its name while it has no `label`.
