import { describe, it, expect } from 'vite-plus/test';
import NavItem, { define } from './nav-item.js';
define();

describe('Unit | NavItem', () => {
    it('can be created without errors', async () => {
        const el = new NavItem();
    });

    it('leads nowhere, is not the current destination and opens nothing by default', async () => {
        const el = new NavItem();
        expect(el.properties()).toEqual({
            href: '',
            target: '',
            rel: 'noreferrer noopener',
            current: false,
            opens: '',
            expanded: false,
        });
    });
});
