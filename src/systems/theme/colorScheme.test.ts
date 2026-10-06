import {
    colorSchemeOfTheme,
    getColorScheme,
    resolveColor,
    setColorScheme,
    subscribeColorScheme,
} from './colorScheme';

describe('colorSchemeOfTheme', () => {
    it('is the color scheme of the theme', () => {
        expect(colorSchemeOfTheme('light', 'dark')).toBe('light');
        expect(colorSchemeOfTheme('dark', 'light')).toBe('dark');
    });

    it('is the color scheme of the system for the system theme', () => {
        expect(colorSchemeOfTheme('system', 'dark')).toBe('dark');
        expect(colorSchemeOfTheme('system', 'light')).toBe('light');
    });

    it('is the color scheme of the system for a theme it does not know', () => {
        expect(colorSchemeOfTheme('solarized' as 'system', 'dark')).toBe('dark');
    });
});

describe('setColorScheme', () => {
    afterEach(() => setColorScheme('light'));

    it('changes the color scheme and notifies the listeners', () => {
        const listener = jest.fn();
        const unsubscribe = subscribeColorScheme(listener);

        setColorScheme('dark');
        expect(getColorScheme()).toBe('dark');
        expect(listener).toHaveBeenCalledTimes(1);

        // nothing changes
        setColorScheme('dark');
        expect(listener).toHaveBeenCalledTimes(1);

        unsubscribe();
        setColorScheme('light');
        expect(listener).toHaveBeenCalledTimes(1);
    });
});

describe('resolveColor', () => {
    afterEach(() => setColorScheme('light'));

    it('is a color of the current color scheme', () => {
        setColorScheme('light');
        expect(resolveColor('white')).toBe('#fafcfe');
        setColorScheme('dark');
        expect(resolveColor('white')).not.toBe('#fafcfe');
        expect(resolveColor('ink')).toBe('#071317');
    });
});
