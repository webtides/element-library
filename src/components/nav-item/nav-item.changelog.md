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

### Added

- `opens`: an entry that opens something instead of leading to a view, "More" with the destinations that have no room in a bar. `opens="dialog"` or `opens="menu"` names what it opens. The entry is a button to assistive technology that says what it opens and whether that is open (`aria-haspopup`, `aria-expanded`), and the Enter key and the Space key press it. ([#215](https://github.com/webtides/element-library/issues/215))
- `nav-item-toggle`: what an entry that opens something fires when it is pressed, with what it opens and what the press asks for (`detail.opens`, `detail.expanded`). The page answers: it opens its `el-dialog` or its `el-menu`, and sets `expanded`, the new property that says whether what the entry opens is open. The entry opens nothing itself.
- With an `href` such an entry is a link to that address in server-rendered markup, and says nothing of what it will open: a press leads to a place of the page that lists the same destinations, before the script has run and without one. Once the element has started, the same link is the button and its address is not followed. Without an `href` the entry is a `<button>`.
- `current` on an entry that opens something marks it as the current destination is marked, while the current view is one of those it opens. It leads to no page and says `aria-current="true"`, not `page`.
- `focus()` puts the focus on the link or the button of the entry, so an `el-menu` that was opened at it gives the focus back.

## [0.4.0] - 2026-11-27

### Added

- Initial `el-nav-item`: one destination of an `el-nav`. A link with an icon (slot `icon`) and a short text under it, as an entry of a list. `href`, `target` and `rel` are the ones of the link. ([#179](https://github.com/webtides/element-library/issues/179))
- `current` marks the destination of the current view: the link gets `aria-current="page"`, the colour of the text instead of the muted one, a heavier text and a shape behind its icon. The shape has a border, so it stays where the user forces colours, and the weight marks the destination without a theme.
- The text is one line: what does not fit is cut with an ellipsis, and the whole text stays in the page for assistive technology.
- The `badge` slot takes a count or a dot, an `el-badge` as a rule, on the corner of the icon. It is part of the link and comes after the text, so a screen reader reads it with the name of the destination.
- On a touch screen the link is at least `--el-touch-target` wide and high.
- In an `el-nav` that shows icons alone (`labels="false"`) the text of the destination is off the screen and stays the name of its link. In a rail a destination is as high as it is, and in a bar a share of the width: the `el-nav` says which in CSS properties that are inherited. ([#181](https://github.com/webtides/element-library/issues/181))
- As a row of a list (`layout="list"` of the `el-nav`, or `column="list"` in the column of a frame) the text is beside the icon, the row is as high as a control, the shape of the current destination is behind the whole row, and what is in the `badge` slot is at the end of the row. The `el-nav` says so in CSS properties that are inherited: the markup of a destination is the same. ([#199](https://github.com/webtides/element-library/issues/199))
