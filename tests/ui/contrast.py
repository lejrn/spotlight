"""Check the contrast of the texts on the page"""

from typing import Any, Dict, List

from selenium.webdriver.remote.webdriver import WebDriver

#: Text of at least this size (px) is large, a bold text of 18.66px as well
LARGE_TEXT_SIZE = 24

_LOW_CONTRAST_TEXTS_SCRIPT = """
const minimum = arguments[0];
const parse = (s) => {
    const m = s.match(/rgba?\\(([^)]+)\\)/);
    if (!m) return null;
    const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number);
    return {r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1};
};
const linear = (c) => {
    c /= 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};
const luminance = (c) => 0.2126 * linear(c.r) + 0.7152 * linear(c.g) + 0.0722 * linear(c.b);
const ratio = (a, b) => {
    const [x, y] = [luminance(a), luminance(b)];
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const over = (top, bottom) => {
    const a = top.a + bottom.a * (1 - top.a);
    const mix = (t, b) => (t * top.a + b * bottom.a * (1 - top.a)) / a;
    return {r: mix(top.r, bottom.r), g: mix(top.g, bottom.g), b: mix(top.b, bottom.b), a};
};
// the background is the colors of the element and its ancestors up to the first opaque one
const backgroundOf = (element) => {
    const stack = [];
    for (let e = element; e && e.nodeType === 1; e = e.parentElement) {
        const background = parse(getComputedStyle(e).backgroundColor);
        if (background && background.a > 0) stack.push(background);
        if (background && background.a >= 1) break;
    }
    return stack.reduceRight((below, above) => over(above, below), {r: 255, g: 255, b: 255, a: 1});
};
const opacityOf = (element) => {
    let opacity = 1;
    for (let e = element; e && e.nodeType === 1; e = e.parentElement) {
        opacity *= parseFloat(getComputedStyle(e).opacity);
    }
    return opacity;
};

const found = [];
const seen = new Set();
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent.trim();
    const element = node.parentElement;
    if (!text || !element || seen.has(element)) continue;
    seen.add(element);
    const style = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    if (style.visibility === 'hidden' || style.display === 'none') continue;
    if (box.width < 1 || box.height < 1) continue;
    if (box.bottom < 0 || box.top > innerHeight || box.right < 0 || box.left > innerWidth) continue;
    // disabled controls do not need to be readable
    if (element.closest('[disabled], :disabled, [aria-disabled=true]')) continue;

    const isSvg = element instanceof SVGElement;
    const color = parse(isSvg && style.fill !== 'none' ? style.fill : style.color);
    if (!color) continue;
    const background = backgroundOf(element);
    const shown = over({...color, a: color.a * opacityOf(element)}, background);
    const size = parseFloat(style.fontSize);
    const large = size >= %(large)d || (size >= 18.66 && parseInt(style.fontWeight) >= 700);
    const contrast = ratio(shown, background);
    if (contrast < (large ? 3 : minimum)) {
        found.push({text: text.slice(0, 40), contrast: Math.round(contrast * 100) / 100,
                    className: String(element.className && element.className.baseVal !== undefined ? element.className.baseVal : element.className)});
    }
}
return found;
""" % {"large": LARGE_TEXT_SIZE}


def get_low_contrast_texts(
    driver: WebDriver, minimum: float = 4.5
) -> List[Dict[str, Any]]:
    """
    get the visible texts of the page, that have less contrast to their background than
    the minimum (WCAG AA: 4.5, large texts 3). Texts on canvas and images are not found.
    """
    return driver.execute_script(  # type: ignore[no-any-return]
        _LOW_CONTRAST_TEXTS_SCRIPT, minimum
    )
