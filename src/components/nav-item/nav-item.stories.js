import { html } from '@webtides/element-js';
import readme from './nav-item.readme.md?raw';
import { define } from './nav-item.js';
import { define as defineNav } from '../nav/nav.js';
import { define as defineMenu } from '../menu/menu.js';
import { define as defineMenuItem } from '../menu-item/menu-item.js';
define();
defineNav();
defineMenu();
defineMenuItem();

const icon = html`
    <svg
        slot="icon"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
    >
        <path d="M4 13h4l2 3h4l2-3h4M4 13l2.5-8h11L20 13v6H4z" />
    </svg>
`;

export default {
    title: 'Components/NavItem',
    component: 'el-nav-item',
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component: readme,
            },
        },
    },
    args: {
        text: 'Inbox',
        href: '#inbox',
        current: true,
    },
};

export const Playground = {
    render: ({ text, href, current }) => html`
        <div style="max-width:8rem">
            <el-nav label="Example">
                <el-nav-item href="${href}" current="${current ? 'true' : 'false'}">${icon}${text}</el-nav-item>
            </el-nav>
        </div>
    `,
};

// What a page writes for an entry that opens a menu: it opens its menu at the entry, and tells the
// entry whether the menu is open. A press on the entry while the menu is open closes it: the menu
// does that itself when it is asked to open at the same element again.
const menuOf = (node) => node.closest('.nav-item-story').querySelector('el-menu');
const toggleMenu = (event) => menuOf(event.target).showAt(event.target);
const sayExpanded = (expanded) => (event) => {
    event.target.closest('.nav-item-story').querySelector('el-nav-item[opens]').expanded = expanded;
};

export const OpensAMenu = {
    name: 'An entry that opens something',
    parameters: {
        controls: { disable: true },
        docs: {
            description: {
                story: '`opens="menu"` (or `"dialog"`) makes the entry a button that says what it opens and whether that is open. A press fires `nav-item-toggle`, and the page answers: here it opens an `el-menu` at the entry with `showAt()`, and sets `expanded` when the menu shows and hides. Without an `href` the entry is a `<button>`.',
            },
        },
    },
    render: () => html`
        <div class="nav-item-story" style="display:flex;height:16rem">
            <el-nav label="Example" layout="rail">
                <el-nav-item href="#inbox" current="true">${icon}Inbox</el-nav-item>
                <el-nav-item slot="end" opens="menu" @nav-item-toggle="${toggleMenu}">${icon}Account</el-nav-item>
            </el-nav>
            <el-menu
                label="Account"
                placement="right-end"
                @menu-show="${sayExpanded(true)}"
                @menu-hide="${sayExpanded(false)}"
            >
                <el-menu-item value="settings">Settings</el-menu-item>
                <el-menu-item value="logout">Log out</el-menu-item>
            </el-menu>
        </div>
    `,
};
