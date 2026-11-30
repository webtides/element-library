import { describe, it, expect, afterEach, beforeEach } from 'vite-plus/test';
import { page as browserPage, userEvent } from 'vite-plus/test/browser';
import axe from 'axe-core';
import {
    accessibleName,
    accessibleRole,
    aTimeout,
    fixture,
    forcePseudoClasses,
    nextFrame,
    oneEvent,
    realPointer,
    useForcedColors,
    useTouchScreen,
    withAndWithoutPageReset,
} from '../../test-helpers.js';
import { activeElement } from '../../utils/focus.js';
import { define } from './menu.js';
import { define as defineMenuItem } from '../menu-item/menu-item.js';
import { define as defineMenuGroup } from '../menu-group/menu-group.js';
import { define as defineButton } from '../button/button.js';
import { define as defineDivider } from '../divider/divider.js';
define();
defineMenuItem();
defineMenuGroup();
defineButton();
defineDivider();

// An open menu is in the top layer: every test takes its fixture out of the page again.
const wrappers = [];
afterEach(async () => {
    for (const wrapper of wrappers.splice(0)) wrapper.remove();
    await realPointer().leave();
});

// A theme: a control height of 40px, borders of 1px, and colours that can be told apart.
const theme = `
    --el-radius-md: 6px; --el-radius-lg: 8px; --el-border-width: 1px; --el-control-height: 40px;
    --el-touch-target: 44px; --el-space-1: 4px; --el-space-2: 8px; --el-space-3: 12px;
    --el-font-size-xs: 12px; --el-font-size-sm: 14px; --el-focus-ring-width: 2px;
    --el-color-bg: rgb(255, 255, 255); --el-color-fg: rgb(10, 10, 10); --el-color-fg-muted: rgb(90, 90, 90);
    --el-color-border: rgb(150, 150, 150); --el-color-danger: rgb(200, 0, 0);
    --el-color-focus-ring: rgb(0, 0, 200);
    font: 16px/24px sans-serif; color: rgb(10, 10, 10); background: rgb(255, 255, 255);
`;

const icon = `<svg slot="icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /></svg>`;
const three = `
    <el-menu-item id="edit" value="edit">Edit</el-menu-item>
    <el-menu-item id="duplicate" value="duplicate">Duplicate</el-menu-item>
    <el-menu-item id="delete" value="delete" variant="danger">Delete</el-menu-item>
`;

/**
 * A menu with a button, 100px from the corner of the page, and a button after it.
 * @param {string} [entries]
 * @param {object} [options]
 */
const menu = async (
    entries = three,
    {
        attributes = '',
        trigger = '<el-button slot="trigger">More</el-button>',
        style = theme,
        dir = 'ltr',
        place = 'padding: 100px;',
    } = {},
) => {
    const wrapper = await fixture(`
        <div dir="${dir}" style="${style} ${place}">
            <button class="before" type="button">Before</button>
            <el-menu ${attributes}>${trigger}${entries}</el-menu>
            <button class="after" type="button">After</button>
        </div>
    `);
    wrappers.push(wrapper);
    await nextFrame();
    await nextFrame();
    return wrapper.querySelector('el-menu');
};

const part = (el, name) => el.shadowRoot.querySelector(`[part~="${name}"]`);
const panelOf = (el) => part(el, 'panel');
const triggerOf = (el) => el.querySelector('[slot="trigger"]');
/** The control of a trigger: the button inside of an el-button, or the element itself. */
const control = (trigger) => trigger.shadowRoot?.querySelector('button') ?? trigger;
const isShown = (el) => panelOf(el).matches(':popover-open');
/** The entry that has the focus, by its id. */
const focused = () => activeElement()?.getRootNode().host?.id;
const rendered = async () => {
    await nextFrame();
    await nextFrame();
};
const openWith = async (el, key = '{Enter}') => {
    control(triggerOf(el)).focus();
    await userEvent.keyboard(key);
    await rendered();
};
const selections = (el) => {
    const chosen = [];
    el.addEventListener('menu-select', (event) => chosen.push([event.detail.value, event.detail.item.id]));
    return chosen;
};
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

describe('Feature | Menu', () => {
    describe('the button', () => {
        it('says that it opens a menu, and whether the menu is open', async () => {
            const el = await menu();
            const trigger = triggerOf(el);

            expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
            expect(trigger.getAttribute('aria-expanded')).toBe('false');
            // An el-button passes both on to the control inside of it, which is what is announced.
            expect(control(trigger).getAttribute('aria-haspopup')).toBe('menu');
            expect(control(trigger).getAttribute('aria-expanded')).toBe('false');

            el.open = true;
            await rendered();
            expect(trigger.getAttribute('aria-expanded')).toBe('true');
            expect(control(trigger).getAttribute('aria-expanded')).toBe('true');

            el.open = false;
            await rendered();
            expect(trigger.getAttribute('aria-expanded')).toBe('false');
        });

        it('can be a native button of the page', async () => {
            const el = await menu(three, { trigger: '<button slot="trigger" type="button">More</button>' });
            const trigger = triggerOf(el);

            expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
            await openWith(el);
            expect(trigger.getAttribute('aria-expanded')).toBe('true');
            expect(focused()).toBe('edit');
        });

        it('opens the menu with a click, and puts the focus on its first entry', async () => {
            const el = await menu();

            await userEvent.click(triggerOf(el));
            await rendered();

            expect(el.open).toBe(true);
            expect(isShown(el)).toBe(true);
            expect(focused()).toBe('edit');
        });

        it('closes the menu with a second click', async () => {
            const el = await menu();
            await userEvent.click(triggerOf(el));
            await rendered();

            await userEvent.click(triggerOf(el));
            await rendered();

            expect(el.open).toBe(false);
            expect(isShown(el)).toBe(false);
        });

        it('opens the menu with Enter, Space and ArrowDown at its first entry, and with ArrowUp at its last', async () => {
            for (const [key, entry] of [
                ['{Enter}', 'edit'],
                [' ', 'edit'],
                ['{ArrowDown}', 'edit'],
                ['{ArrowUp}', 'delete'],
            ]) {
                const el = await menu();
                await openWith(el, key);

                expect(el.open, key).toBe(true);
                expect(focused(), key).toBe(entry);
                el.open = false;
                await rendered();
            }
        });

        it('leaves an arrow key with a modifier to the browser', async () => {
            const el = await menu();
            control(triggerOf(el)).focus();

            await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
            await rendered();

            expect(el.open).toBe(false);
        });
    });

    describe('the menu', () => {
        it('is a menu of menu items to assistive technology, with the name of its button', async () => {
            const el = await menu();
            await openWith(el);

            expect(await accessibleRole(panelOf(el))).toBe('menu');
            expect(await accessibleName(panelOf(el))).toBe('More');
            for (const item of el.querySelectorAll('el-menu-item')) {
                expect(await accessibleRole(part(item, 'base'))).toBe('menuitem');
            }
            expect(await accessibleName(part(el.querySelector('#duplicate'), 'base'))).toBe('Duplicate');
        });

        it('has the name the page gives it', async () => {
            const el = await menu(three, { attributes: 'label="Actions for the invoice"' });
            await openWith(el);
            expect(await accessibleName(panelOf(el))).toBe('Actions for the invoice');

            el.label = '';
            await rendered();
            expect(panelOf(el).hasAttribute('aria-label')).toBe(false);
            expect(await accessibleName(panelOf(el))).toBe('More');
        });

        it('says whether it is open: on the host, to a stylesheet and with an event', async () => {
            const el = await menu();
            const told = [];
            el.addEventListener('menu-show', () => told.push('show'));
            el.addEventListener('menu-hide', () => told.push('hide'));

            el.show();
            await rendered();
            expect([el.getAttribute('open'), el.matches(':state(open)'), isShown(el)]).toEqual(['true', true, true]);

            el.hide();
            await rendered();
            expect([el.getAttribute('open'), el.matches(':state(open)'), isShown(el)]).toEqual(['false', false, false]);

            el.toggle();
            await rendered();
            expect(isShown(el)).toBe(true);
            expect(told).toEqual(['show', 'hide', 'show']);
        });

        it('is open from the start where the page says so', async () => {
            const el = await menu(three, { attributes: 'open="true"' });

            expect(isShown(el)).toBe(true);
            expect(triggerOf(el).getAttribute('aria-expanded')).toBe('true');
        });
    });

    describe('the keyboard in the menu', () => {
        it('moves through the entries with the arrow keys, around the ends', async () => {
            const el = await menu();
            await openWith(el);
            const seen = [focused()];

            for (const key of ['{ArrowDown}', '{ArrowDown}', '{ArrowDown}', '{ArrowUp}', '{ArrowUp}']) {
                await userEvent.keyboard(key);
                seen.push(focused());
            }

            expect(seen).toEqual(['edit', 'duplicate', 'delete', 'edit', 'delete', 'duplicate']);
        });

        it('goes to the first and to the last entry with Home and End', async () => {
            const el = await menu();
            await openWith(el);

            await userEvent.keyboard('{End}');
            expect(focused()).toBe('delete');
            await userEvent.keyboard('{Home}');
            expect(focused()).toBe('edit');
        });

        it('goes to the next entry that starts with a letter', async () => {
            const el = await menu();
            await openWith(el);
            const seen = [];

            // Two entries start with a D: the letter goes from one to the other and round.
            for (const key of ['d', 'd', 'D', 'e', 'x']) {
                await userEvent.keyboard(key);
                seen.push(focused());
            }

            expect(seen).toEqual(['duplicate', 'delete', 'duplicate', 'edit', 'edit']);
        });

        it('compares a letter with the text of an entry, not with its icon', async () => {
            const el = await menu(`
                <el-menu-item id="archive">${icon.replace('aria-hidden="true"', 'aria-hidden="true"><title>Zip</title')}Archive</el-menu-item>
                <el-menu-item id="zoom">Zoom</el-menu-item>
            `);
            await openWith(el);

            await userEvent.keyboard('z');

            expect(focused()).toBe('zoom');
        });

        it('keeps the entries out of the order of the Tab key: the menu moves the focus', async () => {
            const el = await menu();

            for (const item of el.querySelectorAll('el-menu-item')) {
                expect(part(item, 'base').getAttribute('tabindex')).toBe('-1');
            }
            // Closed, the Tab key goes from the button to what follows the menu.
            control(triggerOf(el)).focus();
            await userEvent.keyboard('{Tab}');
            expect(document.activeElement).toBe(el.parentElement.querySelector('.after'));
        });

        it('reaches an entry that came later', async () => {
            const el = await menu();
            el.insertAdjacentHTML('beforeend', '<el-menu-item id="print" value="print">Print</el-menu-item>');
            await rendered();
            await openWith(el);

            await userEvent.keyboard('{End}');

            expect(focused()).toBe('print');
        });

        it('leaves out an entry the page has hidden', async () => {
            const el = await menu(`
                <el-menu-item id="edit">Edit</el-menu-item>
                <el-menu-item id="secret" hidden>Secret</el-menu-item>
                <el-menu-item id="delete">Delete</el-menu-item>
            `);
            await openWith(el);

            await userEvent.keyboard('{ArrowDown}');

            expect(focused()).toBe('delete');
        });
    });

    describe('closing', () => {
        it('closes with Escape, and gives the focus back to the button', async () => {
            const el = await menu();
            await openWith(el);
            await userEvent.keyboard('{ArrowDown}');

            await userEvent.keyboard('{Escape}');
            await rendered();

            expect(el.open).toBe(false);
            expect(isShown(el)).toBe(false);
            expect(document.activeElement).toBe(triggerOf(el));
            expect(triggerOf(el).getAttribute('aria-expanded')).toBe('false');
        });

        it('closes with the Tab key, and the focus moves on', async () => {
            const el = await menu();
            await openWith(el);

            await userEvent.keyboard('{Tab}');
            await rendered();

            expect(el.open).toBe(false);
            expect(document.activeElement).toBe(el.parentElement.querySelector('.after'));
        });

        it('closes with Shift and Tab, and the focus is on the button', async () => {
            const el = await menu();
            await openWith(el);

            await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
            await rendered();

            expect(el.open).toBe(false);
            expect(document.activeElement).toBe(triggerOf(el));
        });

        it('closes with a click beside it', async () => {
            const el = await menu();
            await openWith(el);

            await userEvent.click(el.parentElement, { position: { x: 5, y: 5 } });
            await rendered();

            expect(el.open).toBe(false);
            expect(isShown(el)).toBe(false);
        });

        it('closes alone with Escape in a dialog: the dialog stays open', async () => {
            const wrapper = await fixture(`
                <div style="${theme}">
                    <dialog id="around">
                        <el-menu><button slot="trigger" type="button">More</button>${three}</el-menu>
                    </dialog>
                </div>
            `);
            wrappers.push(wrapper);
            const dialog = wrapper.querySelector('#around');
            dialog.showModal();
            await rendered();
            const el = wrapper.querySelector('el-menu');
            await openWith(el);

            await userEvent.keyboard('{Escape}');
            await rendered();

            expect(el.open).toBe(false);
            expect(dialog.open).toBe(true);
            expect(document.activeElement).toBe(triggerOf(el));
            dialog.close();
        });

        it('gives the focus back when a script closes it while an entry has the focus', async () => {
            const el = await menu();
            await openWith(el);

            el.hide();
            await rendered();

            expect(document.activeElement).toBe(triggerOf(el));
        });

        it('opens again after every way of closing', async () => {
            const el = await menu();
            for (const close of ['{Escape}', '{Tab}']) {
                await openWith(el);
                await userEvent.keyboard(close);
                await rendered();
                expect(el.open, close).toBe(false);
            }

            await userEvent.click(triggerOf(el));
            await rendered();

            expect(el.open).toBe(true);
            expect(focused()).toBe('edit');
        });
    });

    describe('an open menu that has not the focus', () => {
        const grouped = `
            <el-menu-item id="open" value="open">Open</el-menu-item>
            <el-menu-item id="save" value="save">Save</el-menu-item>
            <el-divider></el-divider>
            <el-menu-group id="share" label="Share">
                <el-menu-item id="mail" value="mail">Mail</el-menu-item>
                <el-menu-item id="link" value="link">Copy link</el-menu-item>
            </el-menu-group>
        `;
        /** What the page behind the menu hears of the keys. */
        const keysOfThePage = () => {
            const heard = [];
            const hear = (event) => heard.push(event.key);
            window.addEventListener('keydown', hear);
            document.addEventListener('keydown', hear);
            return {
                heard,
                stop() {
                    window.removeEventListener('keydown', hear);
                    document.removeEventListener('keydown', hear);
                },
            };
        };

        for (const [where, leave] of [
            ['on another control of the page', (el) => el.parentElement.querySelector('.after').focus()],
            ['nowhere in the page', () => activeElement().blur()],
        ]) {
            it(`closes with Escape while the focus is ${where}, and the page behind does not get the key`, async () => {
                const el = await menu();
                el.show();
                await rendered();
                leave(el);
                expect(el.open).toBe(true);
                expect(focused()).toBe(undefined);
                const page = keysOfThePage();

                await userEvent.keyboard('{Escape}');
                await rendered();
                page.stop();

                expect(el.open).toBe(false);
                expect(isShown(el)).toBe(false);
                expect(document.activeElement).toBe(triggerOf(el));
                expect(page.heard).toEqual([]);
            });
        }

        it('closes alone with Escape in a dialog while the focus is beside it: the dialog stays open', async () => {
            const wrapper = await fixture(`
                <div style="${theme}">
                    <dialog id="around">
                        <button id="other" type="button">Other</button>
                        <el-menu><button slot="trigger" type="button">More</button>${three}</el-menu>
                    </dialog>
                </div>
            `);
            wrappers.push(wrapper);
            const dialog = wrapper.querySelector('#around');
            dialog.showModal();
            await rendered();
            const el = wrapper.querySelector('el-menu');
            el.show();
            await rendered();
            wrapper.querySelector('#other').focus();

            await userEvent.keyboard('{Escape}');
            await rendered();

            expect(el.open).toBe(false);
            expect(dialog.open).toBe(true);
            expect(document.activeElement).toBe(triggerOf(el));
            dialog.close();
        });

        it('goes to its first entry with ArrowDown and to its last with ArrowUp from anywhere in the page', async () => {
            for (const [key, entry] of [
                ['{ArrowDown}', 'edit'],
                ['{ArrowUp}', 'delete'],
            ]) {
                const el = await menu();
                el.show();
                await rendered();
                // The second entry had the focus: the menu is entered at its end all the same.
                await userEvent.keyboard('{ArrowDown}');
                el.parentElement.querySelector('.after').focus();
                const page = keysOfThePage();

                await userEvent.keyboard(key);
                page.stop();

                expect(el.open, key).toBe(true);
                expect(focused(), key).toBe(entry);
                expect(page.heard, key).toEqual([]);
            }
        });

        it('leaves every other key to the page while the focus is not in it', async () => {
            const el = await menu();
            el.show();
            await rendered();
            el.parentElement.querySelector('.after').focus();
            const page = keysOfThePage();

            await userEvent.keyboard('d{Home}');
            page.stop();

            expect(focused()).toBe(undefined);
            expect(page.heard).toEqual(['d', 'd', 'Home', 'Home']);
        });

        it('closes with the Tab key from anywhere in the page, and the focus moves on from there', async () => {
            const el = await menu();
            el.show();
            await rendered();
            el.parentElement.querySelector('.before').focus();

            await userEvent.keyboard('{Tab}');
            await rendered();

            expect(el.open).toBe(false);
            expect(document.activeElement).toBe(triggerOf(el));
        });

        for (const [what, at] of [
            [
                'the heading of a group',
                (el) => el.querySelector('#share').shadowRoot.querySelector('[part~="label"]').getBoundingClientRect(),
            ],
            ['a line between two entries', (el) => el.querySelector('el-divider').getBoundingClientRect()],
            [
                'the padding of the panel',
                (el) => {
                    const { left, top } = panelOf(el).getBoundingClientRect();
                    return new DOMRect(left + 1, top + 1, 4, 4);
                },
            ],
        ]) {
            it(`keeps the keyboard after a press on ${what}: the arrow keys go on from the entry that had the focus`, async () => {
                const el = await menu(grouped);
                const chosen = selections(el);
                await openWith(el);
                await userEvent.keyboard('{ArrowDown}');
                expect(focused()).toBe('save');
                const { left, top, width, height } = at(el);
                const mouse = realPointer();

                await mouse.down(left + width / 2, top + height / 2);
                await mouse.up();
                await rendered();

                expect(el.open).toBe(true);
                expect(chosen).toEqual([]);
                expect(focused()).toBe('save');

                await userEvent.keyboard('{ArrowDown}');

                expect(focused()).toBe('mail');
            });
        }

        it('has the focus on its panel after a press beside the entries while no entry had it, and the keys go on', async () => {
            const el = await menu(grouped);
            const chosen = selections(el);
            el.show();
            await rendered();
            el.querySelector('#open').remove();
            await rendered();
            const { left, top } = panelOf(el).getBoundingClientRect();
            const mouse = realPointer();

            await mouse.down(left + 3, top + 3);
            await mouse.up();
            await rendered();

            expect(activeElement()).toBe(panelOf(el));
            // The space bar chooses nothing there, and the Tab key does not stop at the panel.
            await userEvent.keyboard(' ');
            expect(chosen).toEqual([]);
            expect(el.open).toBe(true);
            expect(panelOf(el).tabIndex).toBe(-1);

            await userEvent.keyboard('{ArrowUp}');

            expect(focused()).toBe('link');
        });

        it('puts the focus on the first entry once the page has rendered the entries', async () => {
            const el = await menu('');
            triggerOf(el).focus();

            el.show();
            await rendered();
            expect(el.open).toBe(true);
            expect(document.activeElement).toBe(triggerOf(el));

            el.insertAdjacentHTML('beforeend', three);
            await rendered();

            expect(focused()).toBe('edit');
        });

        it('enters at the last entry once the entries are there, where ArrowUp has opened the menu', async () => {
            const el = await menu('');

            await openWith(el, '{ArrowUp}');
            el.insertAdjacentHTML('beforeend', three);
            await rendered();

            expect(focused()).toBe('delete');
        });

        it('is placed again at its point once the entries are there: it stays inside of the viewport', async () => {
            const el = await menu('');

            el.showAt({ x: innerWidth - 5, y: innerHeight - 5 });
            await rendered();
            el.insertAdjacentHTML('beforeend', three);
            await rendered();
            await rendered();
            const { right, bottom, height } = panelOf(el).getBoundingClientRect();

            expect(height).toBeGreaterThan(100);
            expect(right).toBeLessThanOrEqual(innerWidth);
            expect(bottom).toBeLessThanOrEqual(innerHeight);
            expect(focused()).toBe('edit');
        });

        it('leaves the focus where the user has put it in the menu before its other entries came', async () => {
            const el = await menu('<el-menu-item id="edit" value="edit" hidden>Edit</el-menu-item>');
            el.show();
            await rendered();
            panelOf(el).focus();

            el.insertAdjacentHTML('beforeend', '<el-menu-item id="delete" value="delete">Delete</el-menu-item>');
            await rendered();

            expect(activeElement()).toBe(panelOf(el));
        });

        it('puts the focus on the first entry once the element of an entry is defined', async () => {
            // In a page of its own: an element that is defined in this one stays defined.
            const frame = document.createElement('iframe');
            frame.style.cssText = 'display: block; width: 400px; height: 300px; border: 0;';
            document.body.append(frame);
            wrappers.push(frame);
            const page = frame.contentWindow;
            const load = (file) => page.eval(`import(${JSON.stringify(new URL(file, import.meta.url).href)})`);
            const frames = async () => {
                await new Promise((resolve) => page.requestAnimationFrame(resolve));
                await new Promise((resolve) => page.requestAnimationFrame(resolve));
            };
            (await load('./menu.js')).define();
            page.document.body.innerHTML = `
                <button id="row" type="button">Row</button>
                <el-menu label="Actions">${three}</el-menu>
            `;
            await frames();
            const el = page.document.querySelector('el-menu');
            const row = page.document.querySelector('#row');
            row.focus();

            el.showAt({ x: 20, y: 40 }, row);
            await frames();
            expect(el.open).toBe(true);
            expect(page.document.activeElement).toBe(row);

            (await load('../menu-item/menu-item.js')).define();
            await frames();

            expect(page.document.activeElement.id).toBe('edit');
        });
    });

    describe('choosing an entry', () => {
        it('closes the menu, tells the page which one it was, and gives the focus back', async () => {
            const el = await menu();
            const chosen = selections(el);
            await openWith(el);

            await userEvent.keyboard('{ArrowDown}{Enter}');
            await rendered();

            expect(chosen).toEqual([['duplicate', 'duplicate']]);
            expect(el.open).toBe(false);
            expect(document.activeElement).toBe(triggerOf(el));
        });

        it('chooses with the space bar and with a click', async () => {
            const el = await menu();
            const chosen = selections(el);

            await openWith(el);
            await userEvent.keyboard(' ');
            await rendered();
            await openWith(el);
            await userEvent.click(el.querySelector('#delete'));
            await rendered();

            expect(chosen).toEqual([
                ['edit', 'edit'],
                ['delete', 'delete'],
            ]);
            expect(el.open).toBe(false);
        });

        it('is a click on the entry, which the page can hear there as well', async () => {
            const el = await menu();
            let clicks = 0;
            el.querySelector('#edit').addEventListener('click', () => (clicks += 1));
            await openWith(el);

            await userEvent.keyboard('{Enter}');

            expect(clicks).toBe(1);
        });

        it('tells of the choice before the menu closes, and the event crosses a shadow root', async () => {
            const el = await menu();
            let state;
            el.parentElement.addEventListener('menu-select', (event) => {
                state = [el.open, event.composed, event.bubbles];
            });
            await openWith(el);

            await userEvent.keyboard('{Enter}');

            expect(state).toEqual([true, true, true]);
        });

        it('follows an entry that is a link, and closes', async () => {
            const el = await menu(`
                <el-menu-item id="edit">Edit</el-menu-item>
                <el-menu-item id="docs" value="docs" href="#menu-docs">Documentation</el-menu-item>
            `);
            const chosen = selections(el);
            const before = location.hash;
            const link = part(el.querySelector('#docs'), 'base');

            expect(link.localName).toBe('a');
            expect(link.getAttribute('href')).toBe('#menu-docs');
            await openWith(el);
            expect(await accessibleRole(link)).toBe('menuitem');
            await userEvent.keyboard('{ArrowDown}{Enter}');
            await rendered();

            expect(location.hash).toBe('#menu-docs');
            expect(chosen).toEqual([['docs', 'docs']]);
            expect(el.open).toBe(false);
            history.replaceState(null, '', before || location.pathname + location.search);
        });

        it('follows a link with the space bar as well: in a menu the key chooses every entry', async () => {
            const el = await menu(`<el-menu-item id="docs" href="#menu-space">Documentation</el-menu-item>`);
            const before = location.hash;
            await openWith(el);

            await userEvent.keyboard(' ');
            await rendered();

            expect(location.hash).toBe('#menu-space');
            history.replaceState(null, '', before || location.pathname + location.search);
        });

        it('opens a link where the page says, with a rel for it', async () => {
            const el = await menu(`<el-menu-item id="docs" href="/docs" target="_blank">Documentation</el-menu-item>`);
            const link = part(el.querySelector('#docs'), 'base');

            expect(link.getAttribute('target')).toBe('_blank');
            expect(link.getAttribute('rel')).toBe('noreferrer noopener');
        });
    });

    describe('an entry that is disabled', () => {
        const entries = `
            <el-menu-item id="edit" value="edit">Edit</el-menu-item>
            <el-menu-item id="move" value="move" disabled="true">Move</el-menu-item>
            <el-menu-item id="docs" value="docs" href="#menu-disabled" disabled="true">Documentation</el-menu-item>
        `;

        it('says so, and is reached by the keyboard all the same', async () => {
            const el = await menu(entries);
            await openWith(el);

            await userEvent.keyboard('{ArrowDown}');

            expect(focused()).toBe('move');
            expect(part(el.querySelector('#move'), 'base').getAttribute('aria-disabled')).toBe('true');
            expect(part(el.querySelector('#edit'), 'base').hasAttribute('aria-disabled')).toBe(false);
        });

        it('cannot be chosen: nothing is told, and the menu stays open', async () => {
            const el = await menu(entries);
            const chosen = selections(el);
            let clicks = 0;
            el.querySelector('#move').addEventListener('click', () => (clicks += 1));
            await openWith(el);

            await userEvent.keyboard('{ArrowDown}{Enter}');
            await userEvent.keyboard(' ');
            await userEvent.click(el.querySelector('#move'));
            await rendered();

            expect(chosen).toEqual([]);
            expect(clicks).toBe(0);
            expect(el.open).toBe(true);
        });

        it('is no link while it is disabled', async () => {
            const el = await menu(entries);
            const before = location.hash;
            const docs = part(el.querySelector('#docs'), 'base');

            expect(docs.localName).toBe('button');
            expect(docs.hasAttribute('href')).toBe(false);
            await openWith(el);
            await userEvent.keyboard('{End}{Enter}');

            expect(location.hash).toBe(before);
            expect(el.open).toBe(true);
        });

        it('looks like it', async () => {
            const el = await menu(entries);
            await openWith(el);
            const move = getComputedStyle(part(el.querySelector('#move'), 'base'));

            expect(move.opacity).toBe('0.55');
            expect(move.cursor).toBe('not-allowed');
        });

        it('can be chosen again once it is enabled', async () => {
            const el = await menu(entries);
            const chosen = selections(el);
            el.querySelector('#move').disabled = false;
            await rendered();
            await openWith(el);

            await userEvent.keyboard('{ArrowDown}{Enter}');

            expect(chosen).toEqual([['move', 'move']]);
        });
    });

    describe('icons, groups and a danger', () => {
        it('has the icon of an entry in front of its text, and no room for one that is not there', async () => {
            const el = await menu(`
                <el-menu-item id="edit">${icon}Edit</el-menu-item>
                <el-menu-item id="plain">Plain</el-menu-item>
            `);
            await openWith(el);
            const edit = el.querySelector('#edit');
            const plain = el.querySelector('#plain');
            const left = (item, name) =>
                part(item, name).getBoundingClientRect().left - item.getBoundingClientRect().left;

            expect(left(edit, 'icon')).toBe(12);
            expect(left(edit, 'label')).toBe(12 + 16 + 8);
            expect(part(plain, 'icon').hidden).toBe(true);
            expect(left(plain, 'label')).toBe(12);
        });

        it('gives a line between two entries room above and below, with a reset of the page as without', async () => {
            const { plain, reset } = await withAndWithoutPageReset(async () => {
                const el = await menu(`
                    <el-menu-item id="edit">Edit</el-menu-item>
                    <el-divider></el-divider>
                    <el-menu-item id="delete">Delete</el-menu-item>
                `);
                await openWith(el);
                const box = (node) => node.getBoundingClientRect();
                const line = box(part(el.querySelector('el-divider'), 'base'));
                const measures = {
                    above: Math.round(line.top - box(el.querySelector('#edit')).bottom),
                    line: Math.round(line.height),
                    below: Math.round(box(el.querySelector('#delete')).top - line.bottom),
                    panel: Math.round(box(panelOf(el)).height),
                };
                el.parentElement.remove();
                return measures;
            });

            // --el-space-1 above and below a line of --el-border-width.
            expect(plain).toMatchObject({ above: 4, line: 1, below: 4 });
            expect(reset).toEqual(plain);
        });

        it('divides its entries into groups, each a group with its heading as its name', async () => {
            const el = await menu(`
                <el-menu-item id="edit">Edit</el-menu-item>
                <el-menu-group id="share" label="Share">
                    <el-menu-item id="mail">Mail</el-menu-item>
                    <el-menu-item id="link">Copy link</el-menu-item>
                </el-menu-group>
                <el-menu-group id="rest">
                    <el-menu-item id="delete" variant="danger">Delete</el-menu-item>
                </el-menu-group>
            `);
            await openWith(el);
            const share = part(el.querySelector('#share'), 'base');
            const rest = part(el.querySelector('#rest'), 'base');

            expect(await accessibleRole(share)).toBe('group');
            expect(await accessibleName(share)).toBe('Share');
            expect(part(el.querySelector('#share'), 'label').textContent.trim()).toBe('Share');
            // The heading the eye sees is not read a second time.
            expect(part(el.querySelector('#share'), 'label').getAttribute('aria-hidden')).toBe('true');
            // A group without a heading has no name, and no room for one.
            expect(rest.hasAttribute('aria-label')).toBe(false);
            expect(part(el.querySelector('#rest'), 'label').hidden).toBe(true);
            // A line over each: something is before them in the menu.
            expect(getComputedStyle(share).borderTopWidth).toBe('1px');
            expect(getComputedStyle(rest).borderTopWidth).toBe('1px');
        });

        it('has no line over a group that is the first thing in the menu', async () => {
            const el = await menu(`
                <el-menu-group id="first" label="File">
                    <el-menu-item id="open">Open</el-menu-item>
                </el-menu-group>
                <el-menu-group id="second" label="Edit">
                    <el-menu-item id="undo">Undo</el-menu-item>
                </el-menu-group>
            `);
            await openWith(el);

            // The button of the menu is a child before it, in a slot of its own: not counted.
            expect(getComputedStyle(part(el.querySelector('#first'), 'base')).borderTopWidth).toBe('0px');
            expect(getComputedStyle(part(el.querySelector('#second'), 'base')).borderTopWidth).toBe('1px');
        });

        it('moves through the entries of the groups as through one row', async () => {
            const el = await menu(`
                <el-menu-item id="edit">Edit</el-menu-item>
                <el-menu-group label="Share"><el-menu-item id="mail">Mail</el-menu-item></el-menu-group>
                <el-divider></el-divider>
                <el-menu-item id="delete">Delete</el-menu-item>
            `);
            await openWith(el);
            const seen = [focused()];

            for (let i = 0; i < 3; i++) {
                await userEvent.keyboard('{ArrowDown}');
                seen.push(focused());
            }

            expect(seen).toEqual(['edit', 'mail', 'delete', 'edit']);
        });

        it('shows an entry for something that cannot be undone in the colour of a danger', async () => {
            const el = await menu();
            await openWith(el);
            const colour = (id) => getComputedStyle(part(el.querySelector(id), 'base')).color;

            expect(colour('#delete')).toBe('rgb(200, 0, 0)');
            expect(colour('#edit')).toBe('rgb(10, 10, 10)');
            expect(el.querySelector('#delete').getAttribute('variant')).toBe('danger');
        });
    });

    describe('entries that are checked', () => {
        const view = `
            <el-menu-group id="layout" label="Layout">
                <el-menu-item id="list" type="radio" value="list" checked="true">List</el-menu-item>
                <el-menu-item id="grid" type="radio" value="grid">Grid</el-menu-item>
                <el-menu-item id="board" type="radio" value="board" disabled="true">Board</el-menu-item>
            </el-menu-group>
            <el-menu-group>
                <el-menu-item id="archived" type="checkbox" value="archived">Show archived</el-menu-item>
            </el-menu-group>
        `;
        const stateOf = (el, id) => part(el.querySelector(id), 'base').getAttribute('aria-checked');

        it('are radios and checkboxes of the menu to assistive technology, which say their state', async () => {
            const el = await menu(view);
            await openWith(el);
            const role = (id) => accessibleRole(part(el.querySelector(id), 'base'));

            expect(await role('#list')).toBe('menuitemradio');
            expect(await role('#archived')).toBe('menuitemcheckbox');
            expect(['#list', '#grid', '#board', '#archived'].map((id) => stateOf(el, id))).toEqual([
                'true',
                'false',
                'false',
                'false',
            ]);
            expect(await accessibleName(part(el.querySelector('#grid'), 'base'))).toBe('Grid');
        });

        it('tell the page of a choice as every entry does, and the page sets the state', async () => {
            const el = await menu(view);
            const told = [];
            // What a page does: the chosen one of its group is checked, a checkbox is flipped.
            el.addEventListener('menu-select', ({ detail: { item, value } }) => {
                told.push([value, item.type, item.checked]);
                if (item.type === 'radio') {
                    for (const other of item.parentElement.querySelectorAll('el-menu-item')) {
                        other.checked = other === item;
                    }
                } else {
                    item.checked = !item.checked;
                }
            });
            await openWith(el);

            await userEvent.keyboard('{ArrowDown}{Enter}');
            await rendered();
            expect(el.open).toBe(false);
            expect(document.activeElement).toBe(triggerOf(el));

            await openWith(el);
            await userEvent.keyboard('{End}');
            await userEvent.keyboard(' ');
            await rendered();

            // The state the entry had when it was chosen: the menu has changed nothing.
            expect(told).toEqual([
                ['grid', 'radio', false],
                ['archived', 'checkbox', false],
            ]);
            expect(['#list', '#grid', '#archived'].map((id) => stateOf(el, id))).toEqual(['false', 'true', 'true']);
        });

        it('leaves the state as it is where the page does not set it', async () => {
            const el = await menu(view);
            const chosen = selections(el);
            await openWith(el);

            await userEvent.click(el.querySelector('#grid'));
            await rendered();

            expect(chosen).toEqual([['grid', 'grid']]);
            expect(stateOf(el, '#grid')).toBe('false');
            expect(stateOf(el, '#list')).toBe('true');
        });

        it('have the keys of the menu, and one that is disabled is reached and cannot be chosen', async () => {
            const el = await menu(view);
            const chosen = selections(el);
            await openWith(el);
            const seen = [focused()];

            for (const key of ['{ArrowDown}', '{ArrowDown}', '{ArrowDown}', '{ArrowDown}', '{Home}', 'b']) {
                await userEvent.keyboard(key);
                seen.push(focused());
            }
            await userEvent.keyboard('{Enter}');
            await rendered();

            expect(seen).toEqual(['list', 'grid', 'board', 'archived', 'list', 'list', 'board']);
            expect(chosen).toEqual([]);
            expect(el.open).toBe(true);
            expect(stateOf(el, '#board')).toBe('false');
        });

        it('have their texts on one line in a group, and the mark in front of them', async () => {
            const el = await menu(view);
            await openWith(el);
            const textOf = (id) => part(el.querySelector(id), 'label').getBoundingClientRect().left;
            const markOf = (id) => part(el.querySelector(id), 'mark').getBoundingClientRect();

            expect(textOf('#grid')).toBe(textOf('#list'));
            expect(textOf('#board')).toBe(textOf('#list'));
            expect(markOf('#list').width).toBeGreaterThan(0);
            expect(markOf('#list').right).toBeLessThanOrEqual(textOf('#list'));
            expect(getComputedStyle(part(el.querySelector('#list'), 'mark'), '::before').content).toBe('""');
            expect(getComputedStyle(part(el.querySelector('#grid'), 'mark'), '::before').content).toBe('none');
        });

        it('pass axe in an open menu', async () => {
            const el = await menu(view);
            await openWith(el);

            const results = await axe.run(el.parentElement);

            expect(results.violations).toEqual([]);
        });
    });

    describe('the panel', () => {
        const boxOf = (node) => {
            const { left, top, right, bottom, width, height } = node.getBoundingClientRect();
            return { left, top, right, bottom, width, height };
        };

        it('is in the top layer, below its button and in line with the start of it', async () => {
            const el = await menu();
            await openWith(el);
            const trigger = boxOf(triggerOf(el));
            const panel = boxOf(panelOf(el));

            expect(panelOf(el).matches(':popover-open')).toBe(true);
            expect(getComputedStyle(panelOf(el)).position).toBe('fixed');
            expect(Math.round(panel.left)).toBe(Math.round(trigger.left));
            expect(Math.round(panel.top)).toBe(Math.round(trigger.bottom + 4));
            expect(panelOf(el).dataset.placement).toBe('bottom-start');
        });

        it('moves nothing on the page, and takes no room', async () => {
            const el = await menu();
            const before = [boxOf(el), boxOf(el.parentElement.querySelector('.after')), boxOf(el.parentElement)];

            await openWith(el);

            expect([boxOf(el), boxOf(el.parentElement.querySelector('.after')), boxOf(el.parentElement)]).toEqual(
                before,
            );
        });

        it('is not clipped by an element around it that clips', async () => {
            const el = await menu(three, {
                place: 'padding: 100px; height: 20px; overflow: hidden; position: relative;',
            });
            await openWith(el);
            const panel = boxOf(panelOf(el));
            const item = el.querySelector('#delete');
            const { left, top, width, height } = item.getBoundingClientRect();

            expect(panel.height).toBeGreaterThan(100);
            // What is at the place of the last entry is the entry.
            const hit = document.elementFromPoint(left + width / 2, top + height / 2);
            expect(hit).toBe(item);
        });

        it('is at the side the page names', async () => {
            const el = await menu(three, { attributes: 'placement="right-start" distance="10"' });
            await openWith(el);
            const trigger = boxOf(triggerOf(el));
            const panel = boxOf(panelOf(el));

            expect(Math.round(panel.left)).toBe(Math.round(trigger.right + 10));
            expect(Math.round(panel.top)).toBe(Math.round(trigger.top));
        });

        it('goes to the other side where it has no room', async () => {
            const el = await menu(three, { place: 'position: fixed; bottom: 10px; left: 100px;' });
            await openWith(el);
            const trigger = boxOf(triggerOf(el));
            const panel = boxOf(panelOf(el));

            expect(panelOf(el).dataset.placement).toBe('top-start');
            expect(Math.round(panel.bottom)).toBe(Math.round(trigger.top - 4));
        });

        it('stays inside of the viewport', async () => {
            const el = await menu(
                `<el-menu-item id="long">An action with a name that is long enough to leave the viewport</el-menu-item>`,
                { place: 'position: fixed; top: 10px; right: 0;' },
            );
            await openWith(el);
            const panel = boxOf(panelOf(el));

            expect(panel.right).toBeLessThanOrEqual(innerWidth - 8);
            expect(panel.left).toBeGreaterThanOrEqual(8);
        });

        it('is in line with the right edge of its button in a right-to-left page', async () => {
            const el = await menu(three, { dir: 'rtl' });
            await openWith(el);

            expect(Math.round(boxOf(panelOf(el)).right)).toBe(Math.round(boxOf(triggerOf(el)).right));
        });

        it('follows a new placement while it is open', async () => {
            const el = await menu();
            await openWith(el);

            el.placement = 'right-start';
            await rendered();
            await rendered();

            expect(panelOf(el).dataset.placement).toBe('right-start');
        });

        it('scrolls a long menu in what the browser shows', async () => {
            const many = Array.from(
                { length: 60 },
                (_, i) => `<el-menu-item id="e${i}">Entry ${i}</el-menu-item>`,
            ).join('');
            const el = await menu(many, { place: 'position: fixed; top: 10px; left: 10px;' });
            await openWith(el);
            const panel = panelOf(el);

            expect(panel.getBoundingClientRect().height).toBeLessThanOrEqual(innerHeight - 16);
            expect(panel.scrollHeight).toBeGreaterThan(panel.clientHeight);
            await userEvent.keyboard('{End}');
            const last = el.querySelector('#e59').getBoundingClientRect();
            expect(last.bottom).toBeLessThanOrEqual(panel.getBoundingClientRect().bottom);
        });
    });

    describe('a menu with room on neither side of what it is opened at', () => {
        // A low viewport: a phone that lies on its side, a low window. The button is in the
        // middle of it, and a menu of ten entries is higher than the room above the button and
        // higher than the room below it.
        const LOW = 420;
        let size;
        const entriesOf = (count) =>
            Array.from({ length: count }, (_, i) => `<el-menu-item id="e${i}">Entry ${i}</el-menu-item>`).join('');
        const inTheMiddle = async (entries = entriesOf(10), { attributes = '', left = '100px' } = {}) => {
            const wrapper = await fixture(`
                <div style="${theme}">
                    <div style="position: absolute; top: ${LOW / 2 - 20}px; left: ${left}; height: 3000px;">
                        <button id="row-more" type="button" aria-haspopup="menu" aria-label="Actions for the row">…</button>
                        <el-menu label="Actions" ${attributes}><el-button slot="trigger">More</el-button>${entries}</el-menu>
                    </div>
                </div>
            `);
            wrappers.push(wrapper);
            await rendered();
            return { el: wrapper.querySelector('el-menu'), more: wrapper.querySelector('#row-more') };
        };
        // The three ways a menu opens, and what it is placed at.
        const ways = {
            'show()': ({ el }) => (el.show(), triggerOf(el)),
            'showAt(element)': ({ el, more }) => (el.showAt(more), more),
            'showAt({ x, y })': ({ el }) => (el.showAt({ x: 150, y: LOW / 2 }), undefined),
        };
        const placed = async () => {
            await rendered();
            await rendered();
        };
        const edges = (node) => {
            const { left, top, right, bottom } = node.getBoundingClientRect();
            return { left, top, right, bottom };
        };
        /** Whether all of the panel is in the viewport, and no closer to its edge than a menu comes. */
        const expectWhole = (el) => {
            const { left, top, right, bottom } = edges(panelOf(el));
            expect(top).toBeGreaterThanOrEqual(8);
            expect(left).toBeGreaterThanOrEqual(8);
            expect(bottom).toBeLessThanOrEqual(innerHeight - 8);
            expect(right).toBeLessThanOrEqual(innerWidth - 8);
        };
        /** What a pointer finds in the middle of an entry. */
        const hitAt = (item) => {
            const { left, top, width, height } = item.getBoundingClientRect();
            return document.elementFromPoint(left + width / 2, top + height / 2);
        };

        beforeEach(async () => {
            size = [innerWidth, innerHeight];
            await browserPage.viewport(size[0], LOW);
        });
        afterEach(async () => {
            window.scrollTo(0, 0);
            await browserPage.viewport(...size);
        });

        for (const [way, open] of Object.entries(ways)) {
            it(`is whole in the viewport after ${way}, and lies over what it was opened at`, async () => {
                const fixtures = await inTheMiddle();
                const { el } = fixtures;

                const at = open(fixtures);
                await placed();
                const panel = edges(panelOf(el));

                // Higher than the room on either side, and lower than the viewport.
                expect(panel.bottom - panel.top).toBeGreaterThan(innerHeight / 2);
                expect(panel.bottom - panel.top).toBeLessThan(innerHeight - 16);
                expectWhole(el);
                // Nothing of it scrolls: every entry is there to be chosen.
                expect(panelOf(el).scrollHeight).toBeLessThanOrEqual(panelOf(el).clientHeight);
                expect(hitAt(el.querySelector('#e0'))).toBe(el.querySelector('#e0'));
                expect(hitAt(el.querySelector('#e9'))).toBe(el.querySelector('#e9'));
                if (at) {
                    const anchor = edges(at);
                    expect(panel.top).toBeLessThan(anchor.bottom);
                    expect(panel.bottom).toBeGreaterThan(anchor.top);
                }
            });

            it(`scrolls a menu that is higher than the viewport after ${way}, from its first entry to its last`, async () => {
                const fixtures = await inTheMiddle(entriesOf(40));
                const { el } = fixtures;

                open(fixtures);
                await placed();
                const panel = panelOf(el);

                expectWhole(el);
                expect(panel.scrollHeight).toBeGreaterThan(panel.clientHeight);
                expect(edges(el.querySelector('#e0')).top).toBeGreaterThanOrEqual(edges(panel).top);
                expect(hitAt(el.querySelector('#e0'))).toBe(el.querySelector('#e0'));

                await userEvent.keyboard('{End}');
                await rendered();

                expect(focused()).toBe('e39');
                expect(edges(el.querySelector('#e39')).bottom).toBeLessThanOrEqual(edges(panel).bottom);
                expect(hitAt(el.querySelector('#e39'))).toBe(el.querySelector('#e39'));
                expectWhole(el);
            });

            it(`is whole again after ${way} once it has more entries`, async () => {
                const fixtures = await inTheMiddle(entriesOf(3));
                const { el } = fixtures;
                open(fixtures);
                await placed();
                expectWhole(el);

                el.insertAdjacentHTML(
                    'beforeend',
                    Array.from(
                        { length: 7 },
                        (_, i) => `<el-menu-item id="e${i + 3}">Entry ${i + 3}</el-menu-item>`,
                    ).join(''),
                );
                await placed();
                await placed();

                expect(edges(panelOf(el)).bottom - edges(panelOf(el)).top).toBeGreaterThan(innerHeight / 2);
                expectWhole(el);
            });

            it(`is whole again after ${way} once the viewport is lower`, async () => {
                await browserPage.viewport(...size);
                const fixtures = await inTheMiddle();
                const { el } = fixtures;
                open(fixtures);
                await placed();
                expectWhole(el);
                const before = edges(panelOf(el)).top;

                await browserPage.viewport(size[0], LOW);
                await placed();

                await expect.poll(() => edges(panelOf(el)).top).toBeLessThan(before);
                expectWhole(el);
            });
        }

        it('is whole again once the page has scrolled, at its button and at an element', async () => {
            for (const way of ['show()', 'showAt(element)']) {
                const fixtures = await inTheMiddle();
                const { el } = fixtures;
                ways[way](fixtures);
                await placed();

                window.scrollBy(0, 60);
                await expect.poll(() => scrollY).toBe(60);
                await placed();

                expect(el.open).toBe(true);
                expectWhole(el);

                el.hide();
                await rendered();
                window.scrollTo(0, 0);
                await rendered();
            }
        });

        it('stays in the viewport once its button has scrolled out of it', async () => {
            const { el } = await inTheMiddle();
            el.show();
            await placed();

            window.scrollBy(0, 1000);
            await expect.poll(() => scrollY).toBe(1000);
            await placed();

            expect(edges(triggerOf(el)).bottom).toBeLessThan(0);
            expect(el.open).toBe(true);
            expectWhole(el);
        });

        it('is whole in a narrow viewport at the side of its button, where it is wider than the room at either side', async () => {
            const wide = `<el-menu-item id="e0">An action with a name that is long enough to need its room</el-menu-item>`;
            const { el } = await inTheMiddle(wide, {
                attributes: 'placement="right-start"',
                left: `${Math.round(innerWidth / 2) - 30}px`,
            });

            el.show();
            await placed();
            const panel = edges(panelOf(el));
            const trigger = edges(triggerOf(el));

            // Wider than the room at the left of the button and at the right of it.
            expect(panel.right - panel.left).toBeGreaterThan(trigger.left);
            expect(panel.right - panel.left).toBeGreaterThan(innerWidth - trigger.right);
            expectWhole(el);
        });
    });

    describe('look', () => {
        it('has a surface, a border and its entries from the tokens', async () => {
            const el = await menu();
            await openWith(el);
            const panel = getComputedStyle(panelOf(el));
            const item = part(el.querySelector('#duplicate'), 'base');

            expect(panel.backgroundColor).toBe('rgb(255, 255, 255)');
            expect([panel.borderTopWidth, panel.borderTopColor, panel.borderTopLeftRadius]).toEqual([
                '1px',
                'rgb(150, 150, 150)',
                '8px',
            ]);
            expect(panel.fontSize).toBe('14px');
            // An entry is as wide as the menu inside of its padding, and a little lower than a control.
            expect(item.getBoundingClientRect().height).toBe(34);
            expect(item.getBoundingClientRect().width).toBe(panelOf(el).clientWidth - 8);
            expect(getComputedStyle(item).backgroundColor).toBe(TRANSPARENT);
        });

        it('shows the entry that has the focus of the keyboard, with a ring inside of it', async () => {
            const el = await menu();
            await openWith(el);
            const item = part(el.querySelector('#edit'), 'base');
            await forcePseudoClasses(item, ['focus-visible']);
            const style = getComputedStyle(item);

            expect([style.outlineStyle, style.outlineWidth, style.outlineColor, style.outlineOffset]).toEqual([
                'solid',
                '2px',
                'rgb(0, 0, 200)',
                '-2px',
            ]);
            expect(style.backgroundColor).not.toBe(TRANSPARENT);
        });

        it('is no wider than it is told, and wraps a text that is longer', async () => {
            const el = await menu(
                `<el-menu-item id="long">An action with a name that is much longer than a menu is wide by default</el-menu-item>`,
            );
            await openWith(el);

            expect(panelOf(el).getBoundingClientRect().width).toBe(320);
            expect(el.querySelector('#long').getBoundingClientRect().height).toBeGreaterThan(34);
        });

        it('is at least as wide as the page says', async () => {
            const el = await menu(`<el-menu-item id="a">A</el-menu-item>`, {
                style: `${theme} --el-menu-min-width: 240px;`,
            });
            await openWith(el);

            expect(panelOf(el).getBoundingClientRect().width).toBe(240);
        });
    });

    describe('without a theme', () => {
        it('reads in a light and in a dark scheme', async () => {
            for (const scheme of ['light', 'dark']) {
                const el = await menu(three, {
                    style: `color-scheme: ${scheme}; background: Canvas; color: CanvasText; font: 16px/24px sans-serif;`,
                });
                await openWith(el);

                expect(getComputedStyle(panelOf(el)).backgroundColor).not.toBe(TRANSPARENT);
                const results = await axe.run(el.parentElement, { runOnly: ['color-contrast'] });
                expect(results.violations, scheme).toEqual([]);
                el.open = false;
                await rendered();
            }
        });
    });

    describe('where the user forces colours', () => {
        useForcedColors();

        it('shows the entry that has the focus by its ring, and the line over a group', async () => {
            const el = await menu(
                `
                <el-menu-item id="edit">Edit</el-menu-item>
                <el-menu-group id="rest"><el-menu-item id="delete">Delete</el-menu-item></el-menu-group>
            `,
                { style: 'font: 16px/24px sans-serif;' },
            );
            await openWith(el);
            const item = part(el.querySelector('#edit'), 'base');
            await forcePseudoClasses(item, ['focus-visible']);
            const style = getComputedStyle(item);

            expect(style.outlineStyle).toBe('solid');
            expect(parseFloat(style.outlineWidth)).toBeGreaterThanOrEqual(2);
            expect(style.outlineColor).not.toBe(TRANSPARENT);
            expect(getComputedStyle(part(el.querySelector('#rest'), 'base')).borderTopWidth).toBe('1px');
        });
    });

    describe('on a touch screen', () => {
        useTouchScreen();

        it('makes every entry at least as high as a finger needs', async () => {
            const el = await menu();
            el.open = true;
            await rendered();

            for (const item of el.querySelectorAll('el-menu-item')) {
                expect(part(item, 'base').getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
            }
        });
    });

    describe('more than one menu', () => {
        it('closes one when another opens', async () => {
            const wrapper = await fixture(`
                <div style="${theme} padding: 100px;">
                    <el-menu id="one"><el-button slot="trigger">One</el-button><el-menu-item>First</el-menu-item></el-menu>
                    <el-menu id="two"><el-button slot="trigger">Two</el-button><el-menu-item>Second</el-menu-item></el-menu>
                </div>
            `);
            wrappers.push(wrapper);
            await rendered();
            const [one, two] = wrapper.querySelectorAll('el-menu');

            one.open = true;
            await rendered();
            two.open = true;
            await rendered();

            expect([one.open, two.open]).toEqual([false, true]);
            expect(triggerOf(one).getAttribute('aria-expanded')).toBe('false');
        });
    });

    describe('one menu for many rows', () => {
        // A list of rows, each with a button for its actions, and one menu after the list.
        const rows = async ({ label = 'label="Actions"', trigger = '' } = {}) => {
            const wrapper = await fixture(`
                <div style="${theme} padding: 100px;">
                    <ul id="list" style="list-style: none; margin: 0; padding: 0; width: 300px">
                        ${[1, 2, 3]
                            .map(
                                (n) => `
                            <li id="row${n}" tabindex="0" style="display: flex; gap: 8px; height: 40px">
                                Row ${n}
                                <button id="more${n}" type="button" aria-haspopup="menu" aria-label="Actions for row ${n}">…</button>
                            </li>`,
                            )
                            .join('')}
                    </ul>
                    <el-menu ${label}>${trigger}${three}</el-menu>
                </div>
            `);
            wrappers.push(wrapper);
            await rendered();
            const find = (selector) => wrapper.querySelector(selector);
            return { el: find('el-menu'), find };
        };
        const corner = (el) => {
            const { left, top } = panelOf(el).getBoundingClientRect();
            return [Math.round(left), Math.round(top)];
        };

        it('opens at a point of the viewport, with its corner there and the focus on its first entry', async () => {
            const { el, find } = await rows();

            el.showAt({ x: 150, y: 120 }, find('#row1'));
            await rendered();

            expect(el.open).toBe(true);
            expect(isShown(el)).toBe(true);
            expect(corner(el)).toEqual([150, 120]);
            expect(focused()).toBe('edit');
            expect(await accessibleRole(panelOf(el))).toBe('menu');
        });

        it('stays inside of the viewport at a point near its edge', async () => {
            const { el, find } = await rows();

            el.showAt({ x: innerWidth - 5, y: innerHeight - 5 }, find('#row1'));
            await rendered();
            const { left, top, right, bottom } = panelOf(el).getBoundingClientRect();

            expect(left).toBeGreaterThanOrEqual(0);
            expect(top).toBeGreaterThanOrEqual(0);
            expect(right).toBeLessThanOrEqual(innerWidth);
            expect(bottom).toBeLessThanOrEqual(innerHeight);
        });

        it('is where it was opened while its own place in the page is out of view, below a long list', async () => {
            const wrapper = await fixture(`
                <div style="${theme} padding: 100px;">
                    <div id="long-row" tabindex="0" style="display: flex; gap: 8px; height: 40px">
                        Row
                        <button id="long-more" type="button" aria-haspopup="menu" aria-label="Actions for the row">…</button>
                    </div>
                    <div style="height: 3000px"></div>
                    <el-menu label="Actions">${three}</el-menu>
                </div>
            `);
            wrappers.push(wrapper);
            await rendered();
            const el = wrapper.querySelector('el-menu');
            const button = wrapper.querySelector('#long-more');
            expect(el.getBoundingClientRect().top).toBeGreaterThan(innerHeight);

            el.showAt({ x: 150, y: 120 }, wrapper.querySelector('#long-row'));
            await rendered();
            await rendered();

            expect(corner(el)).toEqual([150, 120]);

            el.hide();
            await rendered();
            el.showAt(button);
            await rendered();
            await rendered();
            const at = button.getBoundingClientRect();

            expect(corner(el)).toEqual([Math.round(at.left), Math.round(at.bottom + 4)]);
        });

        it('opens for a right click on a row, and stays open when the button is let go', async () => {
            const { el, find } = await rows();
            const row = find('#row2');
            find('#list').addEventListener('contextmenu', (event) => {
                event.preventDefault();
                el.showAt({ x: event.clientX, y: event.clientY }, event.target.closest('li'));
            });
            const mouse = realPointer('mouse', { button: 'right' });
            const { left, top } = row.getBoundingClientRect();

            await mouse.down(left + 30, top + 10);
            await mouse.up();
            await rendered();

            expect(el.open).toBe(true);
            expect(el.opener).toBe(row);
            expect(corner(el)).toEqual([Math.round(left + 30), Math.round(top + 10)]);
        });

        it('opens at a button of a row, placed as at its own button', async () => {
            const { el, find } = await rows();
            const button = find('#more2');

            el.showAt(button);
            await rendered();
            const at = button.getBoundingClientRect();

            expect(corner(el)).toEqual([Math.round(at.left), Math.round(at.bottom + 4)]);
            expect(panelOf(el).dataset.placement).toBe('bottom-start');
            expect(el.opener).toBe(button);
            expect(focused()).toBe('edit');
        });

        it('follows the placement of the page at a button, and not at a point', async () => {
            const { el, find } = await rows();
            el.placement = 'bottom-end';
            const button = find('#more1');

            el.showAt(button);
            await rendered();
            expect(Math.round(panelOf(el).getBoundingClientRect().right)).toBe(
                Math.round(button.getBoundingClientRect().right),
            );

            el.showAt({ x: 150, y: 120 }, find('#row1'));
            await rendered();
            expect(corner(el)).toEqual([150, 120]);
        });

        it('tells the page which row it was opened for when an entry is chosen', async () => {
            const { el, find } = await rows();
            const chosen = [];
            el.addEventListener('menu-select', (event) => chosen.push([event.detail.value, event.detail.opener.id]));

            el.showAt({ x: 150, y: 120 }, find('#row3'));
            await rendered();
            await userEvent.keyboard('{End}{Enter}');
            await rendered();
            el.showAt(find('#more1'));
            await rendered();
            await userEvent.keyboard('{Enter}');
            await rendered();

            expect(chosen).toEqual([
                ['delete', 'row3'],
                ['edit', 'more1'],
            ]);
            expect(el.open).toBe(false);
            expect(el.opener).toBeUndefined();
        });

        it('gives the focus back to the row or the button that opened it', async () => {
            const { el, find } = await rows();

            el.showAt({ x: 150, y: 120 }, find('#row2'));
            await rendered();
            await userEvent.keyboard('{Escape}');
            await rendered();
            expect(document.activeElement).toBe(find('#row2'));

            el.showAt(find('#more3'));
            await rendered();
            await userEvent.keyboard('{Enter}');
            await rendered();
            expect(document.activeElement).toBe(find('#more3'));
        });

        it('has the keys of the menu, and an entry that is disabled cannot be chosen', async () => {
            const { el, find } = await rows();
            el.querySelector('#duplicate').disabled = true;
            await rendered();
            const chosen = selections(el);

            el.showAt({ x: 150, y: 120 }, find('#row1'));
            await rendered();
            await userEvent.keyboard('{ArrowDown}');
            expect(focused()).toBe('duplicate');
            await userEvent.keyboard('{Enter}');
            expect(el.open).toBe(true);
            await userEvent.keyboard('d');
            expect(focused()).toBe('delete');
            await userEvent.keyboard('{Tab}');
            await rendered();

            expect(chosen).toEqual([]);
            expect(el.open).toBe(false);
        });

        it('moves to another row for a right click there while it is open', async () => {
            const { el, find } = await rows();
            find('#list').addEventListener('contextmenu', (event) => {
                event.preventDefault();
                el.showAt({ x: event.clientX, y: event.clientY }, event.target.closest('li'));
            });
            const mouse = realPointer('mouse', { button: 'right' });
            const at = (id) => find(id).getBoundingClientRect();

            await mouse.down(at('#row1').left + 30, at('#row1').top + 10);
            await mouse.up();
            await rendered();
            expect(el.opener).toBe(find('#row1'));

            // Beside the open menu, which lies over the start of the rows below.
            await mouse.down(at('#row3').left + 250, at('#row3').top + 10);
            await mouse.up();
            await rendered();

            expect(el.open).toBe(true);
            expect(isShown(el)).toBe(true);
            expect(el.opener).toBe(find('#row3'));
            // In line with the pointer, and moved in from the edge of the viewport.
            expect(corner(el)[1]).toBe(Math.round(at('#row3').top + 10));
            expect(panelOf(el).getBoundingClientRect().right).toBeLessThanOrEqual(innerWidth);
        });

        it('opens for a long press of a finger, and stays open when the finger is lifted', async () => {
            const { el, find } = await rows();
            const row = find('#row2');
            const { left, top } = row.getBoundingClientRect();
            const finger = realPointer('touch');

            // What a page does for a long press: the menu opens while the finger is down.
            await finger.down(left + 30, top + 10);
            el.showAt({ x: left + 30, y: top + 10 }, row);
            await rendered();
            await finger.up();
            await rendered();

            expect(el.open).toBe(true);
            expect(isShown(el)).toBe(true);
            expect(corner(el)).toEqual([Math.round(left + 30), Math.round(top + 10)]);
        });

        it('closes when a finger goes down beside it', async () => {
            const { el, find } = await rows();
            el.showAt({ x: 150, y: 120 }, find('#row1'));
            await rendered();
            const finger = realPointer('touch');

            await finger.down(20, 20);
            await rendered();

            expect(el.open).toBe(false);
            await finger.up();
        });

        it('moves to another row without being closed by the page first', async () => {
            const { el, find } = await rows();
            const told = [];
            el.addEventListener('menu-show', () => told.push(`show for ${el.opener.id}`));
            el.addEventListener('menu-hide', () => told.push('hide'));

            el.showAt({ x: 150, y: 120 }, find('#row1'));
            await rendered();
            el.showAt({ x: 160, y: 170 }, find('#row2'));
            await rendered();

            expect(told).toEqual(['show for row1', 'hide', 'show for row2']);
            expect(el.open).toBe(true);
            expect(corner(el)).toEqual([160, 170]);
            expect(focused()).toBe('edit');
        });

        describe('at a point, while something scrolls under it', () => {
            // A page that scrolls, with a row at its top, a region that scrolls a row of its own
            // and one that scrolls nothing the menu is opened for.
            const page = async (entries = three) => {
                const wrapper = await fixture(`
                    <div style="${theme} padding: 100px;">
                        <div id="top-row" tabindex="0" style="height: 40px">Row</div>
                        <button id="top-more" type="button" aria-haspopup="menu" aria-label="Actions for the row">…</button>
                        <div id="around" style="height: 100px; overflow: auto">
                            <div id="inner-row" tabindex="0" style="height: 40px">Row in a region</div>
                            <div style="height: 600px"></div>
                        </div>
                        <div id="beside" style="height: 100px; overflow: auto"><div style="height: 600px"></div></div>
                        <div style="height: 3000px"></div>
                        <el-menu label="Actions">${entries}</el-menu>
                    </div>
                `);
                wrappers.push(wrapper);
                await rendered();
                const find = (selector) => wrapper.querySelector(selector);
                return { el: find('el-menu'), find };
            };
            afterEach(() => window.scrollTo(0, 0));

            it('closes when the wheel scrolls the page, and the scroll goes on: the focus does not bring the row back', async () => {
                const { el, find } = await page();
                const row = find('#top-row');
                el.showAt({ x: 150, y: 120 }, row);
                await rendered();
                expect(focused()).toBe('edit');

                // Beside the menu and beside the regions: the page scrolls.
                await realPointer().wheel(50, 300, 400);
                await expect.poll(() => el.open).toBe(false);
                await expect.poll(() => scrollY).toBeGreaterThan(350);
                await rendered();
                const reached = scrollY;
                await aTimeout(200);

                expect(isShown(el)).toBe(false);
                // The row has the focus again, and is out of view where the scroll has left it.
                expect(document.activeElement).toBe(row);
                expect(row.getBoundingClientRect().bottom).toBeLessThan(0);
                expect(scrollY).toBe(reached);
            });

            it('closes when a region around what it was opened for scrolls, and leaves the region where it is', async () => {
                const { el, find } = await page();
                const region = find('#around');
                el.showAt({ x: 150, y: 120 }, find('#inner-row'));
                await rendered();

                region.scrollTop = 200;
                await rendered();
                await rendered();

                expect(el.open).toBe(false);
                expect(document.activeElement).toBe(find('#inner-row'));
                expect(region.scrollTop).toBe(200);
            });

            it('closes when a region in a shadow root scrolls the row that is in its slot', async () => {
                const { el, find } = await page();
                const host = document.createElement('div');
                host.attachShadow({ mode: 'open' }).innerHTML =
                    '<div id="scroller" style="height: 100px; overflow: auto"><slot></slot></div>';
                host.innerHTML =
                    '<div id="slotted-row" tabindex="0" style="height: 40px">Row</div><div style="height: 600px"></div>';
                find('#top-row').before(host);
                await rendered();
                el.showAt({ x: 150, y: 220 }, host.querySelector('#slotted-row'));
                await rendered();

                host.shadowRoot.querySelector('#scroller').scrollTop = 50;
                await rendered();
                await rendered();

                expect(el.open).toBe(false);
            });

            it('stays open while a region scrolls that does not move what it was opened for', async () => {
                const { el, find } = await page();
                el.showAt({ x: 150, y: 120 }, find('#top-row'));
                await rendered();

                find('#beside').scrollTop = 200;
                find('#around').scrollTop = 200;
                await rendered();
                await rendered();

                expect(el.open).toBe(true);
                expect(focused()).toBe('edit');
            });

            it('closes for every scroll beside it where it was opened for nothing', async () => {
                const { el, find } = await page();
                el.showAt({ x: 150, y: 120 });
                await rendered();

                find('#beside').scrollTop = 200;
                await rendered();
                await rendered();

                expect(el.open).toBe(false);
            });

            it('stays open while a long menu scrolls in its panel, and at the end of it', async () => {
                const many = Array.from(
                    { length: 40 },
                    (_, index) => `<el-menu-item id="e${index}">Entry ${index}</el-menu-item>`,
                );
                const { el, find } = await page(many.join(''));
                el.showAt({ x: 150, y: 20 }, find('#top-row'));
                await rendered();
                const panel = panelOf(el);
                const { left, top } = panel.getBoundingClientRect();
                expect(panel.scrollHeight).toBeGreaterThan(panel.clientHeight);
                const mouse = realPointer();

                await mouse.wheel(left + 40, top + 40, 200);
                await expect.poll(() => panel.scrollTop).toBeGreaterThan(150);
                expect(el.open).toBe(true);

                // To its end and on: the page behind does not take the scroll over.
                panel.scrollTop = panel.scrollHeight;
                await rendered();
                await mouse.wheel(left + 40, top + 40, 400);
                await aTimeout(300);

                expect(el.open).toBe(true);
                expect(scrollY).toBe(0);
            });

            it('follows an element it was opened at while the page scrolls, as before', async () => {
                const { el, find } = await page();
                const button = find('#top-more');
                el.showAt(button);
                await rendered();
                const before = corner(el)[1];

                window.scrollBy(0, 60);
                await expect.poll(() => corner(el)[1]).toBe(before - 60);

                expect(el.open).toBe(true);
                expect(corner(el)[1]).toBe(Math.round(button.getBoundingClientRect().bottom + 4));
            });

            it('leaves the focus where it is when it was not in the menu', async () => {
                const { el, find } = await page();
                el.showAt({ x: 150, y: 120 }, find('#top-row'));
                await rendered();
                find('#top-more').focus();

                window.scrollBy(0, 300);
                await rendered();
                await rendered();

                expect(el.open).toBe(false);
                expect(document.activeElement).toBe(find('#top-more'));
            });

            it('stays open when it moves from a point to an element, and closes again once it is at a point', async () => {
                const { el, find } = await page();
                el.showAt({ x: 150, y: 120 }, find('#top-row'));
                await rendered();
                el.showAt(find('#top-more'));
                await rendered();

                window.scrollBy(0, 40);
                await rendered();
                await rendered();
                expect(el.open).toBe(true);

                el.showAt({ x: 150, y: 120 }, find('#top-row'));
                await rendered();
                window.scrollBy(0, 40);
                await rendered();
                await rendered();

                expect(el.open).toBe(false);
            });
        });

        describe('the button of a row, with the listener of the readme', () => {
            // What the readme has for the button of a row, and nothing more.
            const withButtons = async () => {
                const { el, find } = await rows();
                find('#list').addEventListener('click', (event) => {
                    const button = event.target.closest('[aria-haspopup="menu"]');
                    if (button) el.showAt(button);
                });
                const told = [];
                el.addEventListener('menu-show', () => told.push(`show for ${el.opener.id}`));
                el.addEventListener('menu-hide', () => told.push('hide'));
                return { el, find, told };
            };
            const press = async (pointer, element) => {
                const { left, top, width, height } = element.getBoundingClientRect();
                await pointer.down(left + width / 2, top + height / 2);
                await pointer.up();
                await rendered();
                await rendered();
            };

            for (const type of ['mouse', 'touch']) {
                it(`closes the menu it has opened with a second press of a ${type === 'mouse' ? 'mouse' : 'finger'}, and the menu stays closed`, async () => {
                    const { el, find, told } = await withButtons();
                    const button = find('#more2');
                    const pointer = realPointer(type);

                    await press(pointer, button);
                    expect(el.open).toBe(true);
                    expect(el.opener).toBe(button);
                    expect(button.getAttribute('aria-expanded')).toBe('true');

                    await press(pointer, button);
                    await aTimeout(100);

                    expect(el.open).toBe(false);
                    expect(isShown(el)).toBe(false);
                    expect(button.getAttribute('aria-expanded')).toBe('false');
                    expect(told).toEqual(['show for more2', 'hide']);

                    // And opens it again with a third one.
                    await press(pointer, button);

                    expect(el.open).toBe(true);
                    expect(told).toEqual(['show for more2', 'hide', 'show for more2']);
                });
            }

            it('stays open while the pointer is down on its button, and closes with the click', async () => {
                const { el, find } = await withButtons();
                const button = find('#more2');
                const mouse = realPointer();
                await press(mouse, button);
                const { left, top } = button.getBoundingClientRect();

                await mouse.down(left + 5, top + 5);
                await rendered();
                expect(el.open).toBe(true);

                await mouse.up();
                await rendered();
                expect(el.open).toBe(false);
            });

            it('moves the menu to the button of another row with a press there', async () => {
                const { el, find, told } = await withButtons();
                const mouse = realPointer();
                // The menu lies below its button: the button of a row above it is beside it.
                await press(mouse, find('#more3'));

                await press(mouse, find('#more1'));

                expect(el.open).toBe(true);
                expect(el.opener).toBe(find('#more1'));
                expect(find('#more3').getAttribute('aria-expanded')).toBe('false');
                expect(find('#more1').getAttribute('aria-expanded')).toBe('true');
                expect(told).toEqual(['show for more3', 'hide', 'show for more1']);
            });

            it('opens the menu with Enter and with the space bar', async () => {
                for (const key of ['{Enter}', ' ']) {
                    const { el, find } = await withButtons();
                    const button = find('#more2');
                    button.focus();

                    await userEvent.keyboard(key);
                    await rendered();

                    expect(el.open, key).toBe(true);
                    expect(el.opener, key).toBe(button);
                    expect(focused(), key).toBe('edit');
                    el.hide();
                    await rendered();
                }
            });

            it('closes for a press on the element it is open at, also where it was opened for the row', async () => {
                const { el, find } = await rows();
                find('#list').addEventListener('click', (event) => {
                    const button = event.target.closest('[aria-haspopup="menu"]');
                    if (button) el.showAt(button, button.closest('li'));
                });
                const mouse = realPointer();
                await press(mouse, find('#more2'));
                expect(el.opener).toBe(find('#row2'));

                await press(mouse, find('#more2'));

                expect(el.open).toBe(false);
            });

            it('stays open for a script that asks for the same button again, with no press before it', async () => {
                const { el, find, told } = await withButtons();
                const button = find('#more2');

                el.showAt(button);
                await rendered();
                el.showAt(button);
                await rendered();

                expect(el.open).toBe(true);
                expect(told).toEqual(['show for more2', 'hide', 'show for more2']);
            });

            it('opens at the pointer for a right click on the row whose button it is open at', async () => {
                const { el, find } = await withButtons();
                find('#list').addEventListener('contextmenu', (event) => {
                    event.preventDefault();
                    el.showAt({ x: event.clientX, y: event.clientY }, event.target.closest('li'));
                });
                await press(realPointer(), find('#more2'));
                const mouse = realPointer('mouse', { button: 'right' });
                const { left, top } = find('#more2').getBoundingClientRect();

                await mouse.down(left + 5, top + 5);
                await mouse.up();
                await rendered();

                expect(el.open).toBe(true);
                expect(el.opener).toBe(find('#row2'));
                expect(corner(el)).toEqual([Math.round(left + 5), Math.round(top + 5)]);
            });

            it('takes Enter on its button for no second press, after a press that ended beside the button', async () => {
                const { el, find } = await withButtons();
                const button = find('#more2');
                const mouse = realPointer();
                await press(mouse, button);
                // The pointer goes down on the button and is let go beside it: no click.
                const { left, top } = button.getBoundingClientRect();
                await mouse.down(left + 5, top + 5);
                await mouse.move(left - 150, top + 5);
                await mouse.up();
                await rendered();
                expect(el.open).toBe(true);

                button.focus();
                await userEvent.keyboard('{Enter}');
                await rendered();

                expect(el.open).toBe(true);
                expect(focused()).toBe('edit');
            });
        });

        it('tells a button of the page that says it opens a menu whether the menu is open', async () => {
            const { el, find } = await rows();

            el.showAt(find('#more1'));
            await rendered();
            expect(find('#more1').getAttribute('aria-expanded')).toBe('true');
            expect(find('#more2').hasAttribute('aria-expanded')).toBe(false);

            el.showAt(find('#more2'));
            await rendered();
            expect(find('#more1').getAttribute('aria-expanded')).toBe('false');
            expect(find('#more2').getAttribute('aria-expanded')).toBe('true');

            el.hide();
            await rendered();
            expect(find('#more2').getAttribute('aria-expanded')).toBe('false');
        });

        it('writes nothing onto a row: a row is no control', async () => {
            const { el, find } = await rows();

            el.showAt({ x: 150, y: 120 }, find('#row1'));
            await rendered();

            expect(find('#row1').hasAttribute('aria-expanded')).toBe(false);
            expect(find('#row1').hasAttribute('aria-haspopup')).toBe(false);
        });

        it('has the name the page gives it, or the one of the button it is open for', async () => {
            const named = await rows();
            named.el.showAt(named.find('#more2'));
            await rendered();
            expect(await accessibleName(panelOf(named.el))).toBe('Actions');
            named.el.hide();
            await rendered();

            const unnamed = await rows({ label: '' });
            unnamed.el.showAt(unnamed.find('#more2'));
            await rendered();
            expect(await accessibleName(panelOf(unnamed.el))).toBe('Actions for row 2');
        });

        it('keeps its own button, which does not say that the menu is open while it is open elsewhere', async () => {
            const { el, find } = await rows({ trigger: '<button slot="trigger" type="button">All rows</button>' });
            const trigger = triggerOf(el);

            el.showAt(find('#more1'));
            await rendered();
            expect(trigger.getAttribute('aria-expanded')).toBe('false');
            await userEvent.keyboard('{Escape}');
            await rendered();
            expect(document.activeElement).toBe(find('#more1'));

            await userEvent.click(trigger);
            await rendered();
            const at = trigger.getBoundingClientRect();
            expect(trigger.getAttribute('aria-expanded')).toBe('true');
            expect(el.opener).toBe(trigger);
            expect(corner(el)).toEqual([Math.round(at.left), Math.round(at.bottom + 4)]);
        });

        it('closes with a click beside it, and for a row that cannot take the focus nothing goes wrong', async () => {
            const { el, find } = await rows();
            find('#row1').removeAttribute('tabindex');

            el.showAt({ x: 150, y: 120 }, find('#row1'));
            await rendered();
            await userEvent.click(el.parentElement, { position: { x: 5, y: 5 } });
            await rendered();
            expect(el.open).toBe(false);

            el.showAt({ x: 150, y: 120 }, find('#row1'));
            await rendered();
            await userEvent.keyboard('{Escape}');
            await rendered();
            expect(el.open).toBe(false);
        });

        it('opens at a point without anything it is opened for', async () => {
            const { el } = await rows();
            const chosen = [];
            el.addEventListener('menu-select', (event) => chosen.push(event.detail.opener));

            el.showAt({ x: 150, y: 120 });
            await rendered();
            await userEvent.keyboard('{Enter}');

            expect(chosen).toEqual([undefined]);
        });

        it('passes axe while it is open at a point and at a button', async () => {
            const { el, find } = await rows();

            el.showAt({ x: 150, y: 120 }, find('#row1'));
            await rendered();
            expect((await axe.run(el.parentElement)).violations).toEqual([]);

            el.showAt(find('#more2'));
            await rendered();
            expect((await axe.run(el.parentElement)).violations).toEqual([]);
        });
    });

    describe('accessibility', () => {
        it('passes axe while it is closed', async () => {
            const el = await menu();
            const results = await axe.run(el.parentElement);
            expect(results.violations).toEqual([]);
        });

        it('passes axe while it is open, with groups, a link, an icon and an entry that is disabled', async () => {
            const el = await menu(`
                <el-menu-item id="edit">${icon}Edit</el-menu-item>
                <el-menu-item id="docs" href="#docs">Documentation</el-menu-item>
                <el-menu-item id="move" disabled="true">Move</el-menu-item>
                <el-divider></el-divider>
                <el-menu-group label="Danger">
                    <el-menu-item id="delete" variant="danger">Delete</el-menu-item>
                </el-menu-group>
            `);
            await openWith(el);

            const results = await axe.run(el.parentElement);
            expect(results.violations).toEqual([]);
        });

        it('passes axe with a button that shows an icon alone', async () => {
            const el = await menu(three, {
                trigger: `<el-button slot="trigger" circle="true" aria-label="Actions"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /></svg></el-button>`,
            });
            await openWith(el);

            expect(await accessibleName(panelOf(el))).toBe('Actions');
            const results = await axe.run(el.parentElement);
            expect(results.violations).toEqual([]);
        });
    });

    it('tells of a menu that has opened once it is shown', async () => {
        const el = await menu();
        const shown = oneEvent(el, 'menu-show');

        el.open = true;
        await shown;

        expect(isShown(el)).toBe(true);
    });
});
