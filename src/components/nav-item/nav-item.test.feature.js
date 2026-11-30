import { describe, it, expect, afterEach } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import axe from 'axe-core';
import {
    accessibleName,
    accessibleRole,
    fixture,
    nextFrame,
    realPointer,
    withAndWithoutPageReset,
} from '../../test-helpers.js';
import { activeElement } from '../../utils/focus.js';
import { define } from './nav-item.js';
import Events from './nav-item.events.js';
import { define as defineNav } from '../nav/nav.js';
import { define as defineDialog } from '../dialog/dialog.js';
import { define as defineMenu } from '../menu/menu.js';
import { define as defineMenuItem } from '../menu-item/menu-item.js';
define();
defineNav();
defineDialog();
defineMenu();
defineMenuItem();

// The destinations themselves, in a bar, a rail and a list, are in the tests of `el-nav`. These
// are the ones of an entry that opens something.

const wrappers = [];
afterEach(async () => {
    for (const wrapper of wrappers.splice(0)) {
        // A dialog that is open makes the rest of the page inert, for the tests after it as well.
        for (const open of wrapper.querySelectorAll('el-dialog, el-menu')) open.hide?.();
        wrapper.remove();
    }
    await realPointer().leave();
});

// A theme: a control height of 40px, borders of 1px, and colours that can be told apart.
const theme = `
    --el-radius-md: 6px; --el-border-width: 1px; --el-control-height: 40px; --el-touch-target: 44px;
    --el-space-1: 4px; --el-space-2: 8px; --el-space-3: 12px; --el-space-4: 16px;
    --el-font-size-xs: 12px; --el-font-size-sm: 14px; --el-font-size-md: 16px;
    --el-color-bg: rgb(255, 255, 255); --el-color-fg: rgb(10, 10, 10); --el-color-fg-muted: rgb(90, 90, 90);
    --el-color-bg-muted: rgb(230, 230, 230); --el-color-border: rgb(150, 150, 150);
    --el-color-accent: rgb(0, 0, 200); --el-color-focus-ring: rgb(0, 0, 200);
    font: 16px/24px sans-serif; color: rgb(10, 10, 10); background: rgb(255, 255, 255);
`;

const icon = `<svg slot="icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /></svg>`;
const entry = (name, attributes = '') =>
    `<el-nav-item id="${name.toLowerCase()}" ${attributes}>${icon}${name}</el-nav-item>`;
/** "More": an entry that opens a dialog, and leads to the footer of the page before the script. */
const more = (attributes = 'opens="dialog"') => entry('More', `href="#the-rest" ${attributes}`);

let fixtures = 0;
const nav = async (
    content,
    { attributes = 'label="Main"', width = 400, height = 0, style = theme, after = '' } = {},
) => {
    const wrapper = await fixture(`
        <div style="${style} width: ${width}px; ${height ? `height: ${height}px;` : ''}">
            <button class="before" type="button">Before</button>
            <el-nav ${attributes}>${content}</el-nav>
            ${after}
        </div>
    `);
    wrappers.push(wrapper);
    fixtures += 1;
    await nextFrame();
    await nextFrame();
    return wrapper.querySelector('el-nav');
};

const part = (el, name) => el.shadowRoot.querySelector(`[part~="${name}"]`);
const rendered = async () => {
    await nextFrame();
    await nextFrame();
};
const box = (origin, node) => {
    const from = origin.getBoundingClientRect();
    const { left, top, width, height } = node.getBoundingClientRect();
    return [left - from.left, top - from.top, width, height].map((value) => Math.round(value * 10) / 10);
};
/** The events an entry fires, and the clicks the page hears of it. */
const heard = (el) => {
    const events = [];
    const clicks = [];
    el.addEventListener(Events.TOGGLE, (event) => events.push(event));
    el.addEventListener('click', (event) => clicks.push(event));
    return { events, clicks };
};

describe('Feature | NavItem', () => {
    describe('an entry that opens something', () => {
        it('is a button that says what it opens, and whether that is open', async () => {
            const el = await nav(`${entry('Inbox', 'href="#inbox"')}${more()}`);
            const item = el.querySelector('#more');
            const control = part(item, 'link');

            expect(await accessibleRole(control)).toBe('button');
            expect(await accessibleName(control)).toBe('More');
            expect(control.getAttribute('aria-haspopup')).toBe('dialog');
            expect(control.getAttribute('aria-expanded')).toBe('false');
            // It is an entry of the list as every other.
            expect(await accessibleRole(part(item, 'base'))).toBe('listitem');

            item.expanded = true;
            await rendered();
            expect(control.getAttribute('aria-expanded')).toBe('true');

            item.setAttribute('expanded', 'false');
            await rendered();
            expect(control.getAttribute('aria-expanded')).toBe('false');
        });

        it('names a menu as what it opens', async () => {
            const el = await nav(more('opens="menu"'));
            const control = part(el.querySelector('#more'), 'link');

            expect(await accessibleRole(control)).toBe('button');
            expect(control.getAttribute('aria-haspopup')).toBe('menu');
        });

        it('fires an event the page answers when it is pressed, and does not follow its address', async () => {
            const el = await nav(`${entry('Inbox', 'href="#inbox"')}${more()}`);
            const item = el.querySelector('#more');
            const { events, clicks } = heard(el);
            const before = location.hash;

            // A real press, in the middle of the entry.
            const { left, top, width, height } = item.getBoundingClientRect();
            const mouse = realPointer();
            await mouse.down(left + width / 2, top + height / 2);
            await mouse.up();
            await rendered();

            // Heard at the navigation: the event leaves the entry.
            expect(events).toHaveLength(1);
            expect(events[0].target).toBe(item);
            expect(events[0].detail).toEqual({ opens: 'dialog', expanded: true });
            expect(clicks).toHaveLength(1);
            expect(clicks[0].defaultPrevented).toBe(true);
            expect(location.hash).toBe(before);
            // The page says whether it is open. The entry does not.
            expect(item.expanded).toBe(false);
            expect(part(item, 'link').getAttribute('aria-expanded')).toBe('false');
        });

        it('asks to close what it opens while that is open', async () => {
            const el = await nav(more('opens="menu" expanded="true"'));
            const item = el.querySelector('#more');
            const { events } = heard(item);

            part(item, 'link').click();

            expect(events.map((event) => event.detail)).toEqual([{ opens: 'menu', expanded: false }]);
            expect(item.expanded).toBe(true);
        });

        it('is pressed with the Enter key, and with the Space key as a button is', async () => {
            const el = await nav(`${entry('Inbox', 'href="#inbox"')}${more()}`);
            const item = el.querySelector('#more');
            const { events, clicks } = heard(item);
            const before = location.hash;

            part(item, 'link').focus();
            await userEvent.keyboard('{Enter}');
            expect(events).toHaveLength(1);

            // The key goes down and nothing happens yet. The press is its way up.
            await userEvent.keyboard('[Space>]');
            expect(events).toHaveLength(1);
            await userEvent.keyboard('[/Space]');
            expect(events).toHaveLength(2);

            // Both keys are a click to a listener of the page.
            expect(clicks).toHaveLength(2);
            expect(location.hash).toBe(before);
        });

        it('does not scroll the page with the Space key, which a link does', async () => {
            const tall = '<div style="height: 3000px"></div>';
            const el = await nav(`${entry('Inbox', 'href="#inbox"')}${more()}`, { after: tall });
            const scroller = document.scrollingElement;

            // The browser scrolls over some frames: at rest once the place has not changed for ten.
            const atRest = async () => {
                for (let same = 0, last = scroller.scrollTop; same < 10;) {
                    await nextFrame();
                    same = scroller.scrollTop === last ? same + 1 : 0;
                    last = scroller.scrollTop;
                }
            };

            // What a link does with the key: the page scrolls. The test sees a scroll.
            part(el.querySelector('#inbox'), 'link').focus({ preventScroll: true });
            await userEvent.keyboard(' ');
            await expect.poll(() => scroller.scrollTop).toBeGreaterThan(0);
            await atRest();
            scroller.scrollTop = 0;
            await atRest();

            part(el.querySelector('#more'), 'link').focus({ preventScroll: true });
            await userEvent.keyboard(' ');
            await atRest();
            expect(scroller.scrollTop).toBe(0);
        });

        it('does not take a Space key that went down somewhere else for a press', async () => {
            const el = await nav(more());
            const item = el.querySelector('#more');
            const { events } = heard(item);

            el.parentElement.querySelector('.before').focus();
            await userEvent.keyboard('[Space>]');
            part(item, 'link').focus();
            await userEvent.keyboard('[/Space]');

            expect(events).toHaveLength(0);
        });

        it('is a button of its own without an address, which the keyboard reaches and presses', async () => {
            const el = await nav(`${entry('Inbox', 'href="#inbox"')}${entry('More', 'opens="dialog"')}`);
            const item = el.querySelector('#more');
            const control = part(item, 'link');
            const { events } = heard(item);

            expect(control.localName).toBe('button');
            expect(control.type).toBe('button');
            expect(await accessibleRole(control)).toBe('button');
            expect(await accessibleName(control)).toBe('More');
            expect(control.getAttribute('aria-haspopup')).toBe('dialog');
            expect(control.getAttribute('aria-expanded')).toBe('false');

            el.parentElement.querySelector('.before').focus();
            await userEvent.keyboard('{Tab}');
            await userEvent.keyboard('{Tab}');
            expect(activeElement()).toBe(control);

            await userEvent.keyboard('{Enter}');
            await userEvent.keyboard(' ');
            control.click();
            expect(events.map((event) => event.detail)).toEqual([
                { opens: 'dialog', expanded: true },
                { opens: 'dialog', expanded: true },
                { opens: 'dialog', expanded: true },
            ]);
        });

        it('is a link as before with a value it does not know, and without one', async () => {
            const el = await nav(`${entry('Inbox', 'href="#inbox"')}${more('opens="panel"')}`);
            const { events, clicks } = heard(el);

            for (const id of ['#inbox', '#more']) {
                const control = part(el.querySelector(id), 'link');
                expect(await accessibleRole(control)).toBe('link');
                expect(control.hasAttribute('aria-haspopup')).toBe(false);
                expect(control.hasAttribute('aria-expanded')).toBe(false);
                control.click();
            }

            expect(events).toHaveLength(0);
            expect(clicks.map((event) => event.defaultPrevented)).toEqual([false, false]);
            expect(location.hash).toBe('#the-rest');
            history.replaceState(null, '', location.pathname + location.search);
        });

        it('becomes one, and a link again, when the page says so later', async () => {
            const el = await nav(entry('More', 'href="#the-rest"'));
            const item = el.querySelector('#more');
            const { events } = heard(item);

            item.opens = 'dialog';
            await rendered();
            expect(await accessibleRole(part(item, 'link'))).toBe('button');
            part(item, 'link').click();
            expect(events).toHaveLength(1);

            item.opens = '';
            await rendered();
            expect(await accessibleRole(part(item, 'link'))).toBe('link');
            expect(part(item, 'link').hasAttribute('aria-expanded')).toBe(false);
        });

        it('takes the focus when the page gives it to the entry', async () => {
            const el = await nav(`${more()}${entry('Account', 'opens="menu"')}`);

            el.querySelector('#more').focus();
            expect(activeElement()).toBe(part(el.querySelector('#more'), 'link'));

            el.querySelector('#account').focus();
            expect(activeElement()).toBe(part(el.querySelector('#account'), 'link'));
        });
    });

    describe('the mark of an entry that opens something', () => {
        it('is the one of the current destination, and names no page', async () => {
            const el = await nav(
                `${entry('Inbox', 'href="#inbox" current="true"')}${more('opens="dialog" current="true"')}${entry('Account', 'opens="menu" current="true"')}${entry('Today', 'href="#today"')}`,
            );
            const paint = (id) => {
                const link = getComputedStyle(part(el.querySelector(id), 'link'));
                const shape = getComputedStyle(part(el.querySelector(id), 'icon'));
                return [link.color, link.fontWeight, shape.backgroundColor, shape.borderTopWidth, shape.paddingTop];
            };

            expect(part(el.querySelector('#inbox'), 'link').getAttribute('aria-current')).toBe('page');
            // One of the views it opens is the current one. It is no page itself.
            expect(part(el.querySelector('#more'), 'link').getAttribute('aria-current')).toBe('true');
            expect(part(el.querySelector('#account'), 'link').getAttribute('aria-current')).toBe('true');

            expect(paint('#inbox')).toEqual(['rgb(10, 10, 10)', '600', 'rgb(230, 230, 230)', '1px', '2px']);
            expect(paint('#more')).toEqual(paint('#inbox'));
            expect(paint('#account')).toEqual(paint('#inbox'));
            expect(paint('#today')).not.toEqual(paint('#inbox'));
        });

        it('is the surface behind the whole row in a list', async () => {
            const el = await nav(
                `${entry('Inbox', 'href="#inbox" current="true"')}${more('opens="dialog" current="true"')}${entry('Account', 'opens="menu" current="true"')}`,
                { attributes: 'label="Main" layout="list"', width: 300, height: 400 },
            );
            const paint = (id) => {
                const link = getComputedStyle(part(el.querySelector(id), 'link'));
                return [
                    link.backgroundColor,
                    link.borderTopWidth,
                    link.borderTopColor,
                    link.paddingLeft,
                    link.fontWeight,
                ];
            };

            expect(paint('#inbox')).toEqual(['rgb(230, 230, 230)', '1px', 'rgba(0, 0, 0, 0)', '12px', '600']);
            expect(paint('#more')).toEqual(paint('#inbox'));
            expect(paint('#account')).toEqual(paint('#inbox'));
        });

        it('is not there while it is not marked', async () => {
            const el = await nav(`${more()}${entry('Account', 'opens="menu"')}`);

            expect(part(el.querySelector('#more'), 'link').hasAttribute('aria-current')).toBe(false);
            expect(part(el.querySelector('#account'), 'link').hasAttribute('aria-current')).toBe(false);
        });
    });

    describe('beside the other entries', () => {
        // A link, an entry that opens something with an address, and one without: a button. With
        // one text, so the three differ in nothing but what they are.
        const same = (id, attributes) => `<el-nav-item id="${id}" ${attributes}>${icon}Entry</el-nav-item>`;
        const three = `${same('inbox', 'href="#inbox"')}${same('more', 'href="#the-rest" opens="dialog"')}${same('account', 'opens="menu"')}`;
        // What a button of the browser does not inherit, and a link does.
        const text = 'letter-spacing: 1px; word-spacing: 2px; text-transform: uppercase; text-align: end;';
        const look = (el) =>
            [...el.querySelectorAll('el-nav-item')].map((item) => {
                const link = getComputedStyle(part(item, 'link'));
                return {
                    // Where the parts of an entry are, from the corner of the entry.
                    size: box(el, item).slice(2),
                    link: box(item, part(item, 'link')),
                    icon: box(item, part(item, 'icon')),
                    label: box(item, part(item, 'label')),
                    text: [
                        link.color,
                        link.fontFamily,
                        link.fontSize,
                        link.fontWeight,
                        link.lineHeight,
                        link.letterSpacing,
                        link.wordSpacing,
                        link.textTransform,
                        link.textAlign,
                    ],
                    surface: [
                        link.backgroundColor,
                        link.borderTopWidth,
                        link.borderRadius,
                        link.padding,
                        link.margin,
                        link.cursor,
                    ],
                };
            });
        const layouts = {
            bar: { attributes: 'label="Main" layout="bar"', width: 300 },
            rail: { attributes: 'label="Main" layout="rail"', width: 300, height: 400 },
            list: { attributes: 'label="Main" layout="list"', width: 300, height: 400 },
        };

        for (const [layout, options] of Object.entries(layouts)) {
            it(`looks and sits like every other entry in a ${layout}`, async () => {
                const el = await nav(three, { ...options, style: `${theme} ${text}` });
                const [link, withAddress, button] = look(el);

                expect(link.size[0]).toBeGreaterThan(40);
                expect(link.size[1]).toBeGreaterThanOrEqual(40);
                expect(withAddress).toEqual(link);
                expect(button).toEqual(link);
            });
        }

        it('has a row as wide as the list, with its text at the start', async () => {
            const el = await nav(three, layouts.list);
            const rows = [...el.querySelectorAll('el-nav-item')];

            expect(rows.map((row) => box(el, part(row, 'link')).slice(2))).toEqual([
                [283, 40],
                [283, 40],
                [283, 40],
            ]);
            // After the room of the mark, the padding of the row, the icon and the gap.
            expect(rows.map((row) => box(row, part(row, 'label'))[0])).toEqual([49, 49, 49]);
        });

        it('shows the focus of the keyboard as every other entry', async () => {
            const el = await nav(three);
            const rings = [];

            el.parentElement.querySelector('.before').focus();
            for (const id of ['#inbox', '#more', '#account']) {
                await userEvent.keyboard('{Tab}');
                const control = part(el.querySelector(id), 'link');
                expect(activeElement()).toBe(control);
                const { outlineStyle, outlineWidth, outlineColor, outlineOffset } = getComputedStyle(control);
                rings.push([outlineStyle, outlineWidth, outlineColor, outlineOffset]);
            }

            expect(rings[0]).toEqual(['solid', '2px', 'rgb(0, 0, 200)', '-2px']);
            expect(rings[1]).toEqual(rings[0]);
            expect(rings[2]).toEqual(rings[0]);
        });

        it('is the same on a page that resets every margin, padding and border', async () => {
            const { plain, reset } = await withAndWithoutPageReset(async () => {
                const looks = [];
                for (const options of Object.values(layouts)) looks.push(look(await nav(three, options)));
                return looks;
            });

            expect(reset).toEqual(plain);
        });
    });

    describe('with what it opens', () => {
        it('opens a dialog of the page, and has the focus again when the dialog closes', async () => {
            const id = `the-rest-${fixtures}`;
            const el = await nav(`${entry('Inbox', 'href="#inbox"')}${more()}`, {
                after: `<el-dialog id="${id}" label="More"><a href="#news">News</a></el-dialog>`,
            });
            const item = el.querySelector('#more');
            const dialog = el.parentElement.querySelector('el-dialog');
            // What a page writes: it opens its dialog, and says whether that is open.
            item.addEventListener(Events.TOGGLE, () => dialog.show());
            dialog.addEventListener('dialog-show', () => (item.expanded = true));
            dialog.addEventListener('dialog-hide', () => (item.expanded = false));

            part(item, 'link').focus();
            await userEvent.keyboard('{Enter}');
            await expect.poll(() => dialog.open).toBe(true);
            await rendered();
            expect(part(item, 'link').getAttribute('aria-expanded')).toBe('true');

            await userEvent.keyboard('{Escape}');
            await expect.poll(() => dialog.open).toBe(false);
            await expect.poll(() => activeElement()).toBe(part(item, 'link'));
            await rendered();
            expect(part(item, 'link').getAttribute('aria-expanded')).toBe('false');
        });

        it('opens a menu of the page at itself, which gives the focus back to it', async () => {
            const el = await nav(`${entry('Inbox', 'href="#inbox"')}${entry('Account', 'opens="menu"')}`, {
                after: `<el-menu label="Account"><el-menu-item value="out">Log out</el-menu-item></el-menu>`,
            });
            const item = el.querySelector('#account');
            const menu = el.parentElement.querySelector('el-menu');
            item.addEventListener(Events.TOGGLE, () => menu.showAt(item));
            menu.addEventListener('menu-show', () => (item.expanded = true));
            menu.addEventListener('menu-hide', () => (item.expanded = false));

            part(item, 'link').focus();
            await userEvent.keyboard('{Enter}');
            await expect.poll(() => menu.open).toBe(true);
            await rendered();
            expect(part(item, 'link').getAttribute('aria-expanded')).toBe('true');
            // The menu has the focus on its first entry.
            await expect.poll(() => activeElement()?.getRootNode().host).toBe(menu.querySelector('el-menu-item'));

            await userEvent.keyboard('{Escape}');
            await expect.poll(() => menu.open).toBe(false);
            await expect.poll(() => activeElement()).toBe(part(item, 'link'));
            await rendered();
            expect(part(item, 'link').getAttribute('aria-expanded')).toBe('false');
        });
    });

    describe('accessibility', () => {
        it('passes axe as a link with a button role, as a button, open and marked', async () => {
            const el = await nav(
                `${entry('Inbox', 'href="#inbox" current="true"')}${more('opens="dialog" expanded="true" current="true"')}${entry('Account', 'opens="menu"')}`,
            );
            await rendered();

            const results = await axe.run(el.parentElement);
            expect(results.violations).toEqual([]);
        });
    });
});
