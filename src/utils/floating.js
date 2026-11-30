import { arrow, autoUpdate, computePosition, flip, getOverflowAncestors, offset, shift } from '@floating-ui/dom';

/** How close to the edge of the viewport a floating element may come, and its arrow to one of its corners. */
const EDGE_PADDING = 8;

/**
 * Places a floating element at its anchor: at the side that `placement` names, on the opposite side
 * when it has no room there, and pushed back along the edge of the viewport when it would leave it.
 *
 * An element that is higher than the room on both sides of its anchor leaves the viewport at one
 * end all the same: it is pushed along the edge of its anchor only, and never over it. With
 * `coverAnchor` it is pushed back towards the anchor as well, and lies over it then. That is for a
 * surface that has to be reached as a whole, a menu. One with an arrow points at its anchor and
 * cannot cover it.
 *
 * The floating element is positioned `fixed`. It gets `left` and `top` in the coordinates of the
 * viewport and `data-placement` with the side it ended up at, which is not the one asked for when
 * it had no room there. The stylesheet puts the arrow on the edge that faces the anchor by that
 * attribute (see the `arrow` style module); its place along the edge is set here.
 * @param {Element} anchor - The element to place at.
 * @param {HTMLElement} floating - The element to place.
 * @param {object} options
 * @param {string} options.placement - `top`, `bottom`, `left` or `right`, each also with `-start`
 *   or `-end`.
 * @param {number} [options.distance] - The gap between the anchor and the floating element, or the
 *   tip of its arrow, in pixels.
 * @param {HTMLElement} [options.arrowElement] - The arrow of the floating element, if it has one.
 * @param {boolean} [options.coverAnchor] - Whether the floating element may lie over its anchor
 *   where it has room on neither side of it. It is inside of the viewport then, as long as it is
 *   no larger than the viewport.
 * @returns {Promise<{ placement: string, gap: number }>} The side the element ended up at, and the
 *   gap between it and its anchor in pixels, the arrow included.
 */
export async function placeAtAnchor(anchor, floating, { placement, distance = 0, arrowElement, coverAnchor = false }) {
    // The arrow is a square turned by 45 degrees with its middle on the edge of the floating
    // element, so half of its diagonal sticks out.
    const arrowLength = arrowElement ? arrowElement.offsetWidth * Math.SQRT1_2 : 0;
    const gap = (Number(distance) || 0) + arrowLength;

    const {
        x,
        y,
        placement: placed,
        middlewareData,
    } = await computePosition(anchor, floating, {
        placement,
        strategy: 'fixed',
        middleware: [
            offset(gap),
            flip(),
            // Along the edge of the anchor always. Across it, which is towards the anchor and
            // over it, only where the element may cover its anchor.
            shift({ padding: EDGE_PADDING, crossAxis: coverAnchor }),
            ...(arrowElement ? [arrow({ element: arrowElement, padding: EDGE_PADDING })] : []),
        ],
    });

    Object.assign(floating.style, { left: `${x}px`, top: `${y}px` });
    if (floating.dataset.placement !== placed) floating.dataset.placement = placed;

    if (arrowElement) {
        const { x: arrowX, y: arrowY } = middlewareData.arrow ?? {};
        Object.assign(arrowElement.style, {
            left: arrowX != null ? `${arrowX}px` : '',
            top: arrowY != null ? `${arrowY}px` : '',
        });
    }

    return { placement: placed, gap };
}

/**
 * Calls `update` now, and again whenever a floating element has to be placed anew: on scroll, on
 * resize, when the anchor or the floating element changes its size.
 * @param {Element} anchor
 * @param {HTMLElement} floating
 * @param {() => void} update - Places the floating element, with `placeAtAnchor()` as a rule.
 * @returns {() => void} Stops it.
 */
export function followAnchor(anchor, floating, update) {
    return autoUpdate(anchor, floating, update);
}

/**
 * What scrolls an element away: the regions around it that scroll, and the window for the page.
 * The way up goes through slots and out of shadow roots, so the region of an `el-app-frame` is
 * one of them for what is in its content.
 *
 * A `scroll` event does not bubble and does not leave a shadow root: who wants to know that an
 * element has moved listens on each of these.
 * @param {Element} element
 * @returns {Array<Element | Window>}
 */
export function scrollersOf(element) {
    return getOverflowAncestors(element).filter((scroller) => scroller instanceof Element || scroller === window);
}
