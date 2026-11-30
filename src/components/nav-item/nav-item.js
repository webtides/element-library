import { TemplateElement, defineElement, html, classMap } from '@webtides/element-js';
import Events from './nav-item.events.js';
import style from './nav-item.style.js';

/** What an entry can open, as `aria-haspopup` names it. */
const OPENS = ['dialog', 'menu'];

/**
 * One destination of an `el-nav`: a link with an icon and a short text under it. The destination
 * of the current view is marked: for assistive technology (`aria-current="page"`), and for the
 * eye by more than its colour.
 *
 * A count or a dot goes into the `badge` slot, an `el-badge` as a rule. It is part of the link and
 * comes after the text, so a screen reader reads it with the name of the destination: "Inbox 12".
 *
 * An entry can open something instead of leading to a view: "More", with the destinations that
 * have no room in a bar. `opens` names what it opens, a dialog or a menu. Such an entry is a
 * button to assistive technology, says what it opens and whether that is open (`aria-haspopup`,
 * `aria-expanded`), and a press fires `nav-item-toggle`, which the page answers: it opens its
 * dialog or its menu, and sets `expanded`. The entry opens nothing itself. With an `href` it is a
 * link to that address until the element has started, so a server-rendered page has a way to
 * those destinations without a script.
 *
 * @element el-nav-item
 *
 * @fires {CustomEvent<{ opens: 'dialog' | 'menu', expanded: boolean }>} nav-item-toggle - Fired
 *   when the user presses an entry that opens something. `detail.opens` is what it opens, and
 *   `detail.expanded` what the press asks for: `true` to open it, `false` while it is open. The
 *   page opens or closes it, and sets `expanded`.
 *
 * @slot - The short text of the destination. One line: a text that does not fit is cut.
 * @slot icon - The icon of the destination: a decoration, the text is the name.
 * @slot badge - A count or a dot at the corner of the icon, an `el-badge` as a rule.
 *
 * @csspart base - The entry of the list (`role="listitem"`).
 * @csspart link - The link: the whole destination is its target. A `<button>` for an entry that
 *   opens something and has no address.
 * @csspart icon - The icon, with the shape behind it that marks the current destination.
 * @csspart badge - The place of the badge, at the corner of the icon.
 * @csspart label - The text of the destination.
 *
 * @property {string} href - The address the destination leads to. For an entry that opens
 *   something: where it leads until the element has started.
 * @property {string} target - Where to open the address.
 * @property {string} rel - `rel` attribute for the link, written when `target` is set. Default
 *   `'noreferrer noopener'`.
 * @property {boolean} current - The destination of the current view: the link gets
 *   `aria-current="page"`, a heavier text and a shape behind its icon. On an entry that opens
 *   something it says that the current view is one of those it opens: the same mark, and
 *   `aria-current="true"`.
 * @property {'' | 'dialog' | 'menu'} opens - What a press on the entry opens, a `'dialog'` or a
 *   `'menu'`. With it the entry is a button that fires `nav-item-toggle`. Default `''`: a link.
 * @property {boolean} expanded - Whether what the entry opens is open. The page sets it. Default
 *   `false`.
 */
export default class NavItem extends TemplateElement {
    /**
     * Whether the element has started in a browser, see `connected()`.
     * @private
     */
    _started = false;

    /**
     * Whether the Space key went down on the link of an entry that opens something.
     * @private
     */
    _spaceDown = false;

    constructor() {
        super({ styles: [style], shadowRender: true });
    }

    properties() {
        return {
            href: '',
            target: '',
            rel: 'noreferrer noopener',
            current: false,
            opens: '',
            expanded: false,
        };
    }

    connected() {
        // An entry that opens something says so once it can open it. A server renders a link that
        // leads to its address, and the first render in the browser is the markup of the server.
        this._started = true;
        if (this._opens()) this.requestUpdate();
    }

    events() {
        return {
            "[part~='link']": {
                click: (event) => this._onClick(event),
                keydown: (event) => this._onKeydown(event),
                keyup: (event) => this._onKeyup(event),
                blur: () => {
                    this._spaceDown = false;
                },
            },
        };
    }

    /**
     * Puts the focus on the entry: on the link or the button inside of it.
     * @param {FocusOptions} [options]
     */
    focus(options) {
        this.shadowRoot?.querySelector("[part~='link']")?.focus(options);
    }

    /**
     * What the entry opens, or nothing: a value the element does not know is none.
     * @private
     * @returns {'' | 'dialog' | 'menu'}
     */
    _opens() {
        return OPENS.includes(this.opens) ? this.opens : '';
    }

    /**
     * Whether what the entry opens is open: `expanded` is there as an attribute without a value,
     * or true.
     * @private
     * @returns {boolean}
     */
    _expanded() {
        return this.expanded === true || this.expanded === 'true' || this.expanded === '';
    }

    /**
     * A press on an entry that opens something. The address is where the entry leads before the
     * script has run: from here on the page opens what the entry names.
     * @private
     * @param {MouseEvent} event
     */
    _onClick(event) {
        const opens = this._opens();
        if (!this._started || !opens) return;

        event.preventDefault();
        this.dispatch(Events.TOGGLE, { opens, expanded: !this._expanded() });
    }

    /**
     * A button is pressed with the Space key as well, which a link does not hear. As for a button,
     * the key goes down without scrolling the page, and the press is its way up. A `<button>`
     * does all of that itself.
     * @private
     * @param {KeyboardEvent} event
     */
    _onKeydown(event) {
        if (event.key !== ' ' || !this._started || !this._opens() || !this.href) return;

        event.preventDefault();
        this._spaceDown = true;
    }

    /**
     * @private
     * @param {KeyboardEvent} event
     */
    _onKeyup(event) {
        if (event.key !== ' ' || !this._spaceDown) return;

        this._spaceDown = false;
        event.preventDefault();
        // A click, as the Enter key is one: a listener of the page hears the same for both keys.
        event.currentTarget.click();
    }

    template() {
        const opens = this._opens();
        // What the entry opens it says once it can open it: not on a server, and not before the
        // element has started.
        const opener = this._started && !!opens;
        const haspopup = opener ? opens : null;
        const expanded = opener ? String(this._expanded()) : null;
        // An entry that opens something leads to no page. Marked, it says that the current view
        // is one of those it opens, which holds before the script has run as well.
        const current = this.current ? (opens ? 'true' : 'page') : null;
        const classes = classMap({
            item: true,
            'item--current': !!this.current,
        });
        const content = html`
            <span part="icon" class="icon"><slot name="icon"></slot></span>
            <span part="label" class="label"><slot></slot></span>
            <span part="badge" class="badge"><slot name="badge"></slot></span>
        `;

        // The role of an entry is inside of the shadow root, not on the element: it is part of
        // the server-rendered markup that way, and needs no script.
        // Without an address there is no link to fall back to: a button, on a server as well.
        if (opens && !this.href) {
            return html`
                <div part="base" class="${classes}" role="listitem">
                    <button
                        part="link"
                        class="link"
                        type="button"
                        aria-haspopup="${haspopup}"
                        aria-expanded="${expanded}"
                        aria-current="${current}"
                    >
                        ${content}
                    </button>
                </div>
            `;
        }

        // The attributes of the link are plain bindings, which leave an attribute out while its
        // value is null. A link with an address can be a button to assistive technology.
        return html`
            <div part="base" class="${classes}" role="listitem">
                <a
                    part="link"
                    class="link"
                    href="${this.href || null}"
                    target="${this.target || null}"
                    rel="${this.target ? this.rel : null}"
                    role="${opener ? 'button' : null}"
                    aria-haspopup="${haspopup}"
                    aria-expanded="${expanded}"
                    aria-current="${current}"
                >
                    ${content}
                </a>
            </div>
        `;
    }
}

export function define() {
    defineElement('el-nav-item', NavItem);
}

export { Events };
