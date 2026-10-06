import palettes from './colors.json';
import {
    ColorName,
    ColorScheme,
    colorHex,
    colorSchemes,
    colorVariable,
    colorVariables,
    contrastRatio,
    cssColor,
    fixedColor,
    hexToChannels,
} from './colors';

/** All names of the colors, like `white` or `gray.100` */
function colorNames(scheme: ColorScheme): ColorName[] {
    return Object.entries(palettes[scheme]).flatMap(([group, value]) =>
        typeof value === 'string'
            ? [group as ColorName]
            : Object.keys(value).map((shade) => `${group}.${shade}` as ColorName)
    );
}

describe('the palettes', () => {
    it('define the same colors in every color scheme', () => {
        expect(colorNames('dark')).toEqual(colorNames('light'));
    });

    it('consist of hex colors', () => {
        for (const scheme of colorSchemes) {
            for (const name of colorNames(scheme)) {
                expect(colorHex(name, scheme)).toMatch(/^#[0-9a-f]{6}$/);
            }
        }
    });

    it('have the same ink and paper in every color scheme', () => {
        for (const name of ['ink', 'paper'] as const) {
            expect(colorHex(name, 'dark')).toEqual(colorHex(name, 'light'));
            expect(fixedColor(name)).toEqual(colorHex(name, 'light'));
        }
    });
});

describe('colorVariable', () => {
    it('names the variable of a color', () => {
        expect(colorVariable('white')).toBe('--color-white');
        expect(colorVariable('gray.100')).toBe('--color-gray-100');
    });
});

describe('cssColor', () => {
    it('refers to the variable of the color', () => {
        expect(cssColor('gray.100')).toBe('rgb(var(--color-gray-100) / 1)');
    });

    it('can have an opacity', () => {
        expect(cssColor('ink', 0.5)).toBe('rgb(var(--color-ink) / 0.5)');
    });
});

describe('hexToChannels', () => {
    it('splits a hex color into its channels', () => {
        expect(hexToChannels('#fafcfe')).toBe('250 252 254');
        expect(hexToChannels('#000000')).toBe('0 0 0');
    });
});

describe('colorVariables', () => {
    it('declares a variable for every color', () => {
        for (const scheme of colorSchemes) {
            const declarations = colorVariables(scheme).split('\n');
            expect(declarations).toHaveLength(colorNames(scheme).length);
            for (const name of colorNames(scheme)) {
                const [r, g, b] = hexToChannels(colorHex(name, scheme)).split(' ');
                expect(declarations).toContain(
                    `${colorVariable(name)}: ${r} ${g} ${b};`
                );
            }
        }
    });
});

describe('contrastRatio', () => {
    it('is 21 for black on white and 1 for the same colors', () => {
        expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21);
        expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21);
        expect(contrastRatio('#808080', '#808080')).toBeCloseTo(1);
    });
});

// WCAG AA for text
const AA = 4.5;

// The colors that are used for text, the surfaces they are drawn on
// and the colors of buttons and labels that have text on them.
const SURFACES: ColorName[] = ['white', 'gray.100', 'gray.200', 'gray.300'];
const TEXTS: ColorName[] = [
    'black',
    'midnight.100',
    'midnight.600',
    'gray.600',
    'gray.700',
    'gray.800',
    'gray.900',
    'navy.300',
    'navy.600',
    'blue.500',
    'blue.600',
    'red.600',
    'yellow.600',
    'orange.600',
    'green.600',
    'purple.600',
    'teal.600',
];
const ACCENTS: ColorName[] = [
    'blue.400',
    'blue.500',
    'blue.600',
    'red.400',
    'red.500',
    'red.600',
    'orange.500',
    'orange.600',
    'green.400',
    'green.600',
    'yellow.500',
];

describe('the dark palette', () => {
    const hex = (name: ColorName) => colorHex(name, 'dark');

    it.each(TEXTS)('has readable text in %s on all surfaces', (text) => {
        for (const surface of SURFACES) {
            expect(contrastRatio(hex(text), hex(surface))).toBeGreaterThanOrEqual(AA);
        }
    });

    it.each(ACCENTS)('has readable text on %s', (accent) => {
        // text that is white in the light scheme (`text-white`)
        expect(contrastRatio(hex('white'), hex(accent))).toBeGreaterThanOrEqual(AA);
        // text that has a fixed color (`text-ink`)
        expect(contrastRatio(hex('ink'), hex(accent))).toBeGreaterThanOrEqual(AA);
    });

    it('has readable text on the tinted backgrounds', () => {
        for (const accent of ['blue', 'red', 'yellow'] as const) {
            for (const shade of ['100', '200', '300'] as const) {
                const background = hex(`${accent}.${shade}`);
                expect(
                    contrastRatio(hex('midnight.600'), background)
                ).toBeGreaterThanOrEqual(AA);
            }
        }
    });
});

describe('the light palette', () => {
    const hex = (name: ColorName) => colorHex(name, 'light');

    it('has readable main text on all surfaces', () => {
        for (const text of ['black', 'midnight.600', 'gray.900'] as const) {
            for (const surface of SURFACES) {
                expect(contrastRatio(hex(text), hex(surface))).toBeGreaterThanOrEqual(
                    AA
                );
            }
        }
    });

    it('has readable text of a fixed color on the accents', () => {
        for (const accent of ACCENTS) {
            expect(contrastRatio(hex('ink'), hex(accent))).toBeGreaterThanOrEqual(AA);
        }
    });
});
