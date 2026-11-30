# Nav Item

`nav-item` is one destination of an [`el-nav`](../nav/nav.readme.md): a link with an icon and a short text under it. The destination of the current view is marked. It is the same in a bar and in a rail.

An entry can open something instead of leading to a view: "More", with the destinations that have no room in a bar. See [An entry that opens something](#an-entry-that-opens-something).

## How to use

#### Install

```sh
npm i --save @webtides/element-library
```

#### Use

```js
import '@webtides/element-library/nav/define';
import '@webtides/element-library/nav-item/define';
```

```html
<el-nav label="Main">
    <el-nav-item href="/inbox" current="true">
        <svg slot="icon" aria-hidden="true">…</svg>
        Inbox
        <el-badge slot="badge" variant="danger" pill="true">12</el-badge>
    </el-nav-item>
</el-nav>
```

> Boolean attributes are passed as strings (`current="true"`), matching the rest of the library.

## API

#### Properties/Attributes

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `href` | `string` | `''` | The address the destination leads to. For an entry that opens something: where it leads until the element has started. |
| `target` | `string` | `''` | Where to open the address. |
| `rel` | `string` | `'noreferrer noopener'` | `rel` attribute for the link, written when `target` is set. |
| `current` | `boolean` | `false` | The destination of the current view: the link gets `aria-current="page"`, a heavier text and a shape behind its icon. On an entry that opens something: the current view is one of those it opens, with the same mark and `aria-current="true"`. |
| `opens` | `'' \| 'dialog' \| 'menu'` | `''` | What a press on the entry opens. With it the entry is a button that fires `nav-item-toggle`. |
| `expanded` | `boolean` | `false` | Whether what the entry opens is open. The page sets it. |

#### Methods

| Name              | Description                                                          |
| ----------------- | -------------------------------------------------------------------- |
| `focus(options?)` | Puts the focus on the entry: on the link or the button inside of it. |

#### Events

| Name | Detail | Description |
| --- | --- | --- |
| `nav-item-toggle` | `{ opens: 'dialog' \| 'menu', expanded: boolean }` | The user has pressed an entry that opens something. `expanded` is what the press asks for: `true` to open it, `false` while it is open. The page opens or closes it, and sets `expanded`. A link fires nothing. |

#### Slots

| Name      | Description                                                            |
| --------- | ---------------------------------------------------------------------- |
| (default) | The short text of the destination. One line: what does not fit is cut. |
| `icon`    | The icon of the destination: a decoration, the text is the name.       |
| `badge`   | A count or a dot, an `el-badge` as a rule: at the corner of the icon.  |

#### CSS Parts

| Name | Description |
| --- | --- |
| `base` | The entry of the list (`role="listitem"`). |
| `link` | The link: the whole destination is its target. A `<button>` for an entry that opens something and has no address. |
| `icon` | The icon, with the shape behind it that marks the current destination. |
| `label` | The text of the destination. |
| `badge` | The place of the badge: the corner of the icon, the end of a row. |

#### CSS Custom Properties

Reads `--el-color-fg-muted` for a destination and `--el-color-fg` for the current one, `--el-color-bg-muted` for the shape behind the icon, `--el-font-size-xs` for the text and `--el-font-size-md` for the icon, `--el-control-height`, `--el-space-1`, `--el-space-2` and `--el-space-3` for its sizes, `--el-focus-ring-width` and `--el-color-focus-ring` for the focus, and `--el-touch-target` on a touch screen. As a row of a list it reads `--el-font-size-sm` for its text and `--el-radius-md` for the corners of its surface.

## The icon and the text

The icon is a decoration: give it `aria-hidden="true"`. The text is the name of the destination, so keep it to a word or two. It is one line, and what does not fit is cut with an ellipsis. Assistive technology reads all of it.

Where the `el-nav` shows icons alone (`labels="false"`), the text is off the screen. It stays the name of the link, and the `el-nav` shows it as a tooltip. Write the text in every case.

## The current destination

`current="true"` marks the destination of the view the user is at. The link gets `aria-current="page"`, and for the eye:

- the colour of the text instead of the muted one,
- a heavier text,
- a shape behind the icon.

The weight and the shape are there for a user who does not see the difference of two colours. Where the user forces colours the shape is an outline: it has a border. Without a theme the weight is what marks the destination.

## An entry that opens something

The destinations that have no room among the five of a phone are behind "More": a sheet from the lower edge, or a menu. Such an entry leads to no view. `opens` names what it opens, `dialog` or `menu`:

```html
<el-nav-item href="#the-rest" opens="dialog">
    <svg slot="icon" aria-hidden="true">…</svg>
    More
</el-nav-item>

<el-dialog label="More">…</el-dialog>
```

```js
const more = document.querySelector('el-nav-item[opens]');
const dialog = document.querySelector('el-dialog');

more.addEventListener('nav-item-toggle', () => dialog.show());
dialog.addEventListener('dialog-show', () => (more.expanded = true));
dialog.addEventListener('dialog-hide', () => (more.expanded = false));
```

- **A button to assistive technology**, which says what it opens and whether that is open (`aria-haspopup`, `aria-expanded`). The Enter key and the Space key press it, as they press a button.
- **It opens nothing itself.** A press fires `nav-item-toggle`, and the page answers: it opens its `el-dialog` or its `el-menu`. `detail.expanded` is what the press asks for, `false` while what it opens is open.
- **The page sets `expanded`**, when what the entry opens shows and when it hides: a dialog closes with the Escape key as well, and the entry does not hear of that.
- **With an `href` it is a link until the element has started.** A server renders a link to that address, and it says nothing of what it will open. Give it the address of a place that lists the same destinations, the footer of the page: that is where a press leads before the script has run, and without one. From then on the address is not followed.
- **Without an `href` it is a `<button>`**, for a page that is not rendered on a server.
- **`current="true"` marks it** while the current view is one of those it opens, as the current destination is marked. It leads to no page, so it says `aria-current="true"` and not `page`.
- **It looks and sits as every other entry**, in a bar, a rail and a list. In the `more` slot of the `el-nav` it is the last destination of a bar, and left out of a rail and a list, which show those destinations as their second group: see the readme of [`el-nav`](../nav/nav.readme.md#more).
- **A value of `opens` the element does not know** leaves the entry a link.

A menu is opened at the entry, and closed by a press on it, with `showAt()`:

```js
account.addEventListener('nav-item-toggle', () => menu.showAt(account));
menu.addEventListener('menu-show', () => (account.expanded = true));
menu.addEventListener('menu-hide', () => (account.expanded = false));
```

The menu gives the focus back to the entry when it closes, and so does the dialog.

## In a bar, a rail and a list

What a destination looks like is the business of the `el-nav` around it, which says so in CSS properties that are inherited:

- **In a bar and in a rail** the icon is over the text, and the shape of the current destination is behind its icon.
- **In a list** (`layout="list"`, or `column="list"` in the column of a frame) the text is beside the icon, in a row that is as high as a control. The shape of the current destination is behind the whole row, and what is in the `badge` slot is at the end of the row, in the flow.

The markup is the same in all three.

## A count or a dot

An `el-badge` in the `badge` slot sits on the corner of the icon and takes no room. In a list it is at the end of the row. It is part of the link and comes after the text, so a screen reader reads it with the name: "Inbox 12". Say what a bare number counts, and give a dot a text, for assistive technology alone:

```html
<el-badge slot="badge" pill="true">12 <span class="el-visually-hidden">unread</span></el-badge>
```

## Accessibility

- An entry of a list (`role="listitem"`) with a link in it. The whole destination is the target of the link.
- An entry that opens something is a button in that entry of the list (a link with `role="button"`, or a `<button>`), with `aria-haspopup` and `aria-expanded`. Before the script has run it is the link, and says neither.
- The focus of the keyboard shows as a ring inside of the destination.
- On a touch screen the link is at least `--el-touch-target` wide and high. Without the token nothing changes.
- The shape of a destination under the pointer shows only where a pointer can hover.
