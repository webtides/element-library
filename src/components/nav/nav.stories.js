import { html } from '@webtides/element-js';
import readme from './nav.readme.md?raw';
import { define } from './nav.js';
import { define as defineNavItem } from '../nav-item/nav-item.js';
import { define as defineBadge } from '../badge/badge.js';
import { define as defineDialog } from '../dialog/dialog.js';
import { define as defineList } from '../list/list.js';
import { define as defineListItem } from '../list-item/list-item.js';
define();
defineNavItem();
defineBadge();
defineDialog();
defineList();
defineListItem();

// Icons of the stories: decorations, the destinations have their names. Each is a whole <svg>: a
// part of one that is put in from another template would be no part of the drawing.
const icon = (path) => html`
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
        <path d="${path}" />
    </svg>
`;
const icons = {
    inbox: 'M4 13h4l2 3h4l2-3h4M4 13l2.5-8h11L20 13v6H4z',
    today: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4M9 14h2v2H9z',
    upcoming: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18',
    done: 'm5 12 5 5 9-10',
    more: 'M5 12h.01M12 12h.01M19 12h.01',
};

const phone = (content) => html`
    <div style="max-width:390px;border:1px solid var(--el-color-border, currentColor)">${content}</div>
`;

export default {
    title: 'Components/Nav',
    component: 'el-nav',
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component: readme,
            },
        },
    },
    args: {
        label: 'Main',
        layout: 'bar',
        labels: true,
    },
    argTypes: {
        layout: { options: ['auto', 'bar', 'rail', 'list'], control: { type: 'inline-radio' } },
    },
};

export const Playground = {
    render: ({ label, layout, labels }) =>
        phone(html`
            <el-nav
                label="${label}"
                layout="${layout}"
                labels="${labels ? 'true' : 'false'}"
                style="${layout === 'rail' || layout === 'list' ? 'height:24rem' : ''}"
            >
                <el-nav-item href="#inbox" current="true">${icon(icons.inbox)}Inbox</el-nav-item>
                <el-nav-item href="#today">${icon(icons.today)}Today</el-nav-item>
                <el-nav-item href="#upcoming">${icon(icons.upcoming)}Upcoming</el-nav-item>
                <el-nav-item href="#done">${icon(icons.done)}Done</el-nav-item>
            </el-nav>
        `),
};

export const Counts = {
    name: 'A count and a dot',
    parameters: {
        controls: { disable: true },
        docs: {
            description: {
                story: 'What is in the `badge` slot sits on the corner of the icon. It is part of the link: a screen reader reads "Inbox 12 unread". A dot has no text for the eye and one for assistive technology.',
            },
        },
    },
    render: () =>
        phone(html`
            <el-nav label="Main">
                <el-nav-item href="#inbox" current="true">
                    ${icon(icons.inbox)}Inbox
                    <el-badge slot="badge" variant="danger" pill="true"
                        >12<span
                            style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap"
                        >
                            unread</span
                        ></el-badge
                    >
                </el-nav-item>
                <el-nav-item href="#today">
                    ${icon(icons.today)}Today
                    <span
                        slot="badge"
                        style="display:block;width:0.5rem;height:0.5rem;border-radius:50%;background:var(--el-color-accent, currentColor)"
                        ><span
                            style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap"
                            >has news</span
                        ></span
                    >
                </el-nav-item>
                <el-nav-item href="#done">${icon(icons.done)}Done</el-nav-item>
            </el-nav>
        `),
};

export const FiveDestinations = {
    name: 'Five destinations, and a long text',
    parameters: {
        controls: { disable: true },
        docs: {
            description: {
                story: 'Three to five destinations share the width in equal parts. A text that does not fit is cut: it does not wrap, and the bar keeps its height.',
            },
        },
    },
    render: () =>
        phone(html`
            <el-nav label="Main">
                <el-nav-item href="#inbox">${icon(icons.inbox)}Inbox</el-nav-item>
                <el-nav-item href="#today" current="true">${icon(icons.today)}Today</el-nav-item>
                <el-nav-item href="#upcoming">${icon(icons.upcoming)}Upcoming and later</el-nav-item>
                <el-nav-item href="#done">${icon(icons.done)}Done</el-nav-item>
                <el-nav-item href="#more">${icon(icons.more)}More</el-nav-item>
            </el-nav>
        `),
};

// What a page writes for "More": it opens its dialog when the entry is pressed, and tells the
// entry whether the dialog is open.
const moreStory = (node) => node.closest('.nav-more-story');
const openTheRest = (event) => moreStory(event.target).querySelector('el-dialog').show();
const sayExpanded = (expanded) => (event) => {
    for (const entry of moreStory(event.target).querySelectorAll('el-nav-item[slot="more"]')) {
        entry.expanded = expanded;
    }
};

const settings =
    'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M4 12h2M18 12h2M12 4v2M12 18v2M6.5 6.5l1.4 1.4M16.1 16.1l1.4 1.4M6.5 17.5l1.4-1.4M16.1 7.9l1.4-1.4';
const account = 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 20a7 7 0 0 1 14 0';

const railOf = (labels) => html`
    <el-nav label="Main" layout="rail" labels="${labels ? 'true' : 'false'}">
        <el-nav-item href="#inbox" current="true">${icon(icons.inbox)}Inbox</el-nav-item>
        <el-nav-item href="#today">${icon(icons.today)}Today</el-nav-item>
        <el-nav-item href="#upcoming">${icon(icons.upcoming)}Upcoming</el-nav-item>
        <el-nav-item href="#done">${icon(icons.done)}Done</el-nav-item>
        <el-nav-item slot="end" href="#settings">${icon(settings)}Settings</el-nav-item>
        <el-nav-item slot="end" href="#account">${icon(account)}Account</el-nav-item>
    </el-nav>
`;

export const Rail = {
    name: 'A rail',
    parameters: {
        controls: { disable: true },
        docs: {
            description: {
                story: '`layout="rail"`: the destinations below each other in a narrow column, with a group at its top and the `end` slot at its lower end. The rail is as high as its place, 26rem here.',
            },
        },
    },
    render: () => html`<div style="height:26rem;display:flex">${railOf(true)}</div>`,
};

export const IconsAlone = {
    name: 'A rail of icons alone',
    parameters: {
        controls: { disable: true },
        docs: {
            description: {
                story: '`labels="false"`: the texts are off the screen and stay the names of the links. They show as tooltips, for the pointer and for the focus of the keyboard.',
            },
        },
    },
    render: () => html`<div style="height:26rem;display:flex">${railOf(false)}</div>`,
};

export const ShortRail = {
    name: 'More destinations than the height takes',
    parameters: {
        controls: { disable: true },
        docs: {
            description: {
                story: 'The group at the top scrolls, and the one at the lower end stays in view. The Tab key reaches every destination.',
            },
        },
    },
    render: () => html`<div style="height:14rem;display:flex">${railOf(true)}</div>`,
};

const news = 'M4 11v2a1 1 0 0 0 1 1h2l5 4V6L7 10H5a1 1 0 0 0-1 1M16 9a4 4 0 0 1 0 6';
const feedback = 'M5 5h14v10H9l-4 4z';

const listOf = () => html`
    <el-nav label="Main" layout="list" secondary-label="More">
        <el-nav-item href="#inbox" current="true">
            ${icon(icons.inbox)}Inbox
            <el-badge slot="badge" pill="true"
                >12<span
                    style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap"
                >
                    unread</span
                ></el-badge
            >
        </el-nav-item>
        <el-nav-item href="#today">${icon(icons.today)}Today</el-nav-item>
        <el-nav-item href="#upcoming">${icon(icons.upcoming)}Upcoming</el-nav-item>
        <el-nav-item href="#done">${icon(icons.done)}Done</el-nav-item>
        <el-nav-item slot="secondary" href="#news">${icon(news)}What's new</el-nav-item>
        <el-nav-item slot="secondary" href="#feedback">${icon(feedback)}Feedback</el-nav-item>
        <el-nav-item slot="end" href="#settings">${icon(settings)}Settings</el-nav-item>
        <el-nav-item slot="end" href="#account">${icon(account)}Account</el-nav-item>
    </el-nav>
`;

export const List = {
    name: 'A list',
    parameters: {
        controls: { disable: true },
        docs: {
            description: {
                story: '`layout="list"`: a sidebar. Each destination is a row with its icon and its text beside it, and the list is as wide as its place, 16rem here. The `secondary` slot is a second group under its heading (`secondary-label`), and the `end` slot is at the lower end. A count is at the end of its row.',
            },
        },
    },
    render: () => html`<div style="height:30rem;width:16rem">${listOf()}</div>`,
};

export const ShortList = {
    name: 'A list with more destinations than the height takes',
    parameters: {
        controls: { disable: true },
        docs: {
            description: {
                story: 'The two groups at the top scroll together, and the one at the lower end stays in view.',
            },
        },
    },
    render: () => html`<div style="height:16rem;width:16rem">${listOf()}</div>`,
};

const withMore = (attributes) => html`
    <el-nav label="${attributes.label}" layout="${attributes.layout}" secondary-label="More">
        <el-nav-item href="#inbox" current="true">${icon(icons.inbox)}Inbox</el-nav-item>
        <el-nav-item href="#today">${icon(icons.today)}Today</el-nav-item>
        <el-nav-item href="#upcoming">${icon(icons.upcoming)}Upcoming</el-nav-item>
        <el-nav-item href="#done">${icon(icons.done)}Done</el-nav-item>
        <el-nav-item slot="more" href="#nav-story-the-rest" opens="dialog" @nav-item-toggle="${openTheRest}"
            >${icon(icons.more)}More</el-nav-item
        >
        <el-nav-item slot="secondary" href="#news">${icon(news)}What's new</el-nav-item>
        <el-nav-item slot="secondary" href="#feedback">${icon(feedback)}Feedback</el-nav-item>
    </el-nav>
`;

export const More = {
    name: '"More": what stands for the second group in a bar',
    parameters: {
        controls: { disable: true },
        docs: {
            description: {
                story: 'A bar leaves the second group out. What is in the `more` slot stands for it there, as the last destination: an `el-nav-item` with `opens="dialog"`. It is a button that fires `nav-item-toggle` when it is pressed; the page opens its dialog and sets `expanded` on the entry. A list and a rail show the group, and leave "More" out: the navigation at the right has the same destinations in its markup. The address of "More" is where it leads before the script has run, a list of the same pages in the page.',
            },
        },
    },
    render: () => html`
        <div class="nav-more-story" style="display:flex;flex-wrap:wrap;gap:2rem;align-items:flex-end">
            <div style="flex:0 1 390px;border:1px solid var(--el-color-border, currentColor)">
                ${withMore({ label: 'Main', layout: 'bar' })}
            </div>
            <div style="height:20rem;width:16rem">${withMore({ label: 'Main, as a list', layout: 'list' })}</div>
            <el-dialog label="More" @dialog-show="${sayExpanded(true)}" @dialog-hide="${sayExpanded(false)}">
                <el-list label="More">
                    <el-list-item href="#news">What's new</el-list-item>
                    <el-list-item href="#feedback">Feedback</el-list-item>
                </el-list>
            </el-dialog>
        </div>
        <ul id="nav-story-the-rest" style="margin-block:1.5rem 0">
            <li><a href="#news">What's new</a></li>
            <li><a href="#feedback">Feedback</a></li>
        </ul>
    `,
};

export const SecondGroupInARail = {
    name: 'The second group in a rail',
    parameters: {
        controls: { disable: true },
        docs: {
            description: {
                story: 'A rail shows the `secondary` slot below a line. Its heading does not show and is the name of the group for assistive technology. A bar leaves the group out.',
            },
        },
    },
    render: () => html`
        <div style="height:30rem;display:flex">
            <el-nav label="Main" layout="rail" secondary-label="More">
                <el-nav-item href="#inbox" current="true">${icon(icons.inbox)}Inbox</el-nav-item>
                <el-nav-item href="#today">${icon(icons.today)}Today</el-nav-item>
                <el-nav-item href="#done">${icon(icons.done)}Done</el-nav-item>
                <el-nav-item slot="secondary" href="#news">${icon(news)}News</el-nav-item>
                <el-nav-item slot="secondary" href="#feedback">${icon(feedback)}Feedback</el-nav-item>
                <el-nav-item slot="end" href="#settings">${icon(settings)}Settings</el-nav-item>
            </el-nav>
        </div>
    `,
};
