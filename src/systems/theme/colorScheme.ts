import { useSyncExternalStore } from 'react';
import type { Theme } from '../../stores/appSettings';
import { ColorName, ColorScheme, colorHex } from '../../styles/colors';

const prefersDark =
    typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : undefined;

/** The color scheme the operating system or browser asks for */
export function getSystemColorScheme(): ColorScheme {
    return prefersDark?.matches ? 'dark' : 'light';
}

/** Get notified when the operating system or browser asks for another color scheme */
export function subscribeSystemColorScheme(listener: () => void): () => void {
    prefersDark?.addEventListener('change', listener);
    return () => prefersDark?.removeEventListener('change', listener);
}

/** The color scheme of a theme setting, 'system' follows the system */
export function colorSchemeOfTheme(theme: Theme, system: ColorScheme): ColorScheme {
    return theme === 'light' || theme === 'dark' ? theme : system;
}

const STORED_THEME_KEY = 'spotlight.theme';

const isTheme = (value: unknown): value is Theme =>
    value === 'system' || value === 'light' || value === 'dark';

/**
 * The theme this browser used last. The settings of the app are loaded from the server,
 * which takes a moment, and the page is displayed in the right color scheme from the
 * start by remembering the theme here too. Nothing if there is none, or the browser
 * does not let the page store anything.
 */
export function readStoredTheme(): Theme | undefined {
    try {
        const theme = globalThis.localStorage.getItem(STORED_THEME_KEY);
        return isTheme(theme) ? theme : undefined;
    } catch {
        return undefined;
    }
}

/** Remember the theme for the next start of the page, see `readStoredTheme` */
export function storeTheme(theme: Theme): void {
    try {
        globalThis.localStorage.setItem(STORED_THEME_KEY, theme);
    } catch {
        // the theme is remembered in the settings, too
    }
}

let colorScheme: ColorScheme = colorSchemeOfTheme(
    readStoredTheme() ?? 'system',
    getSystemColorScheme()
);
const listeners = new Set<() => void>();

/** The color scheme the page is displayed in */
export function getColorScheme(): ColorScheme {
    return colorScheme;
}

/**
 * Display the page in the given color scheme.
 * The css variables of the colors follow the `data-theme` attribute of the page.
 */
export function setColorScheme(scheme: ColorScheme): void {
    if (typeof document !== 'undefined')
        document.documentElement.dataset.theme = scheme;
    if (scheme === colorScheme) return;
    colorScheme = scheme;
    listeners.forEach((listener) => listener());
}

/** Get notified when the color scheme of the page changes */
export function subscribeColorScheme(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

/**
 * The color scheme the page is displayed in.
 * Components that draw with resolved colors (see `resolveColor`) need it to redraw
 * when the color scheme changes.
 */
export function useColorScheme(): ColorScheme {
    return useSyncExternalStore(subscribeColorScheme, getColorScheme);
}

/**
 * The color as hex string in the current color scheme.
 * It does not follow later changes of the color scheme, so use it where css variables
 * (see `cssColor`) cannot be used: canvas, WebGL and color calculations.
 */
export function resolveColor(name: ColorName): string {
    return colorHex(name, colorScheme);
}

setColorScheme(colorScheme);
