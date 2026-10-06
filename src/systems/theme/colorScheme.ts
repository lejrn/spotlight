import { useSyncExternalStore } from 'react';
import { ColorName, ColorScheme, colorHex } from '../../styles/colors';

let colorScheme: ColorScheme = 'light';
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
