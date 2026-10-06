import {
    colorSchemeOfTheme,
    getColorScheme,
    readStoredTheme,
    resolveColor,
    setColorScheme,
    storeTheme,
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

describe('the stored theme', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

    const useStorage = (storage: Partial<Storage> | undefined) =>
        Object.defineProperty(globalThis, 'localStorage', {
            value: storage,
            configurable: true,
        });

    const fakeStorage = () => {
        const items = new Map<string, string>();
        return {
            items,
            storage: {
                getItem: (key: string) => items.get(key) ?? null,
                setItem: (key: string, value: string) => void items.set(key, value),
            },
        };
    };

    afterEach(() => {
        if (original) Object.defineProperty(globalThis, 'localStorage', original);
        else delete (globalThis as { localStorage?: unknown }).localStorage;
    });

    it('is read as it was stored', () => {
        const { storage } = fakeStorage();
        useStorage(storage);
        expect(readStoredTheme()).toBeUndefined();
        for (const theme of ['system', 'light', 'dark'] as const) {
            storeTheme(theme);
            expect(readStoredTheme()).toBe(theme);
        }
    });

    it('is nothing for a value that is not a theme', () => {
        const { storage, items } = fakeStorage();
        useStorage(storage);
        items.set('spotlight.theme', 'solarized');
        expect(readStoredTheme()).toBeUndefined();
    });

    it('is nothing where the browser does not let the page store anything', () => {
        const failing = {
            getItem: () => {
                throw new Error('blocked');
            },
            setItem: () => {
                throw new Error('blocked');
            },
        };
        useStorage(failing);
        expect(readStoredTheme()).toBeUndefined();
        expect(() => storeTheme('dark')).not.toThrow();
    });

    it('is nothing without a storage', () => {
        useStorage(undefined);
        expect(readStoredTheme()).toBeUndefined();
        expect(() => storeTheme('dark')).not.toThrow();
    });
});
