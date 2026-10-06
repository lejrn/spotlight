import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { useAppSettings } from '../../stores/appSettings';
import {
    colorSchemeOfTheme,
    getSystemColorScheme,
    readStoredTheme,
    setColorScheme,
    storeTheme,
    subscribeSystemColorScheme,
} from './colorScheme';

const subscribeHydration = (listener: () => void) =>
    useAppSettings.persist.onFinishHydration(listener);
const hasHydrated = () => useAppSettings.persist.hasHydrated();

/**
 * Display the page in the color scheme of the theme setting.
 * Use it once, in the root of the app.
 *
 * The settings are loaded from the server after the app has started. Until then the
 * theme the browser used last is displayed (it is remembered in the browser as well),
 * so that the app neither waits for the settings nor flashes in the wrong color scheme.
 */
export function useApplyTheme(): void {
    const setting = useAppSettings((s) => s.theme);
    const hydrated = useSyncExternalStore(subscribeHydration, hasHydrated);
    const theme = hydrated ? setting : (readStoredTheme() ?? 'system');
    const system = useSyncExternalStore(
        subscribeSystemColorScheme,
        getSystemColorScheme
    );
    const scheme = colorSchemeOfTheme(theme, system);

    useLayoutEffect(() => setColorScheme(scheme), [scheme]);
    useEffect(() => {
        if (hydrated) storeTheme(theme);
    }, [hydrated, theme]);
}
