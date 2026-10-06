import {
    getColorScheme,
    resolveColor,
    setColorScheme,
    subscribeColorScheme,
} from './colorScheme';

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
