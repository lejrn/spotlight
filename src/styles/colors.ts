import palettes from './colors.json';

export type ColorScheme = 'light' | 'dark';

export const colorSchemes = ['light', 'dark'] as const;

type Palette = typeof palettes.light;

/**
 * Name of a color of the theme, as in the tailwind config: `white`, `black`, `ink`,
 * `paper` or a shade like `gray.100` (`bg-gray-100`).
 */
export type ColorName = {
    [K in keyof Palette & string]: Palette[K] extends string
        ? K
        : `${K}.${keyof Palette[K] & string}`;
}[keyof Palette & string];

/** Name of the CSS variable that holds the color (as red, green and blue channels) */
export function colorVariable(name: ColorName): string {
    return `--color-${name.replace('.', '-')}`;
}

/** The hex color of the name in the given color scheme */
export function colorHex(name: ColorName, scheme: ColorScheme): string {
    const [group, shade] = name.split('.');
    const value = (palettes[scheme] as Record<string, string | Record<string, string>>)[
        group
    ];
    const hex = typeof value === 'string' ? value : value[shade];
    return hex;
}

/**
 * The hex color of `ink` (dark) or `paper` (light), which are the same in both color
 * schemes. They are for what is drawn on colors that come from the data.
 */
export function fixedColor(name: 'ink' | 'paper'): string {
    return palettes.light[name];
}

/** The channels of a hex color, space separated like in `rgb(250 252 254)` */
export function hexToChannels(hex: string): string {
    const value = parseInt(hex.slice(1), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255].join(' ');
}

/**
 * The css declarations of all color variables of a color scheme
 * @example '--color-white: 250 252 254; --color-gray-100: 234 239 244; ...'
 */
export function colorVariables(scheme: ColorScheme): string {
    const declarations: string[] = [];
    for (const [group, value] of Object.entries(palettes[scheme])) {
        const entries =
            typeof value === 'string' ? [[undefined, value]] : Object.entries(value);
        for (const [shade, hex] of entries) {
            const name = [group, shade].filter(Boolean).join('-');
            declarations.push(`--color-${name}: ${hexToChannels(hex as string)};`);
        }
    }
    return declarations.join('\n');
}

/**
 * A css color that follows the color scheme of the page, for styles (inline styles,
 * styled components and svg attributes).
 * For canvas and other places that cannot handle CSS variables, use `resolveColor`.
 */
export function cssColor(name: ColorName, alpha = 1): string {
    return `rgb(var(${colorVariable(name)}) / ${alpha})`;
}

/**
 * Relative luminance of a color, see https://www.w3.org/TR/WCAG21/#dfn-relative-luminance
 */
export function luminance(hex: string): number {
    const [r, g, b] = hexToChannels(hex)
        .split(' ')
        .map((channel) => {
            const c = parseInt(channel, 10) / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast ratio of two hex colors, see https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio */
export function contrastRatio(a: string, b: string): number {
    const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (lighter + 0.05) / (darker + 0.05);
}
