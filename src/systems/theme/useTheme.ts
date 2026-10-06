import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { useAppSettings } from '../../stores/appSettings';
import {
    colorSchemeOfTheme,
    getSystemColorScheme,
    setColorScheme,
    subscribeSystemColorScheme,
} from './colorScheme';

/**
 * Display the page in the color scheme of the theme setting.
 * Use it once, in the root of the app.
 */
export function useApplyTheme(): void {
    const theme = useAppSettings((s) => s.theme);
    const system = useSyncExternalStore(
        subscribeSystemColorScheme,
        getSystemColorScheme
    );
    const scheme = colorSchemeOfTheme(theme, system);

    useLayoutEffect(() => setColorScheme(scheme), [scheme]);
}

/** How long the app waits for the stored settings, before it starts with the defaults */
const SETTINGS_TIMEOUT = 2000;

/**
 * Whether the stored settings are loaded. The app waits for them, otherwise it
 * would flash in the wrong color scheme when the stored theme is not the system's.
 */
export function useSettingsLoaded(): boolean {
    const [loaded, setLoaded] = useState(useAppSettings.persist.hasHydrated());

    useEffect(() => {
        const finish = () => setLoaded(true);
        const unsubscribe = useAppSettings.persist.onFinishHydration(finish);
        // do not wait forever, if the settings cannot be loaded
        const timeout = setTimeout(finish, SETTINGS_TIMEOUT);
        if (useAppSettings.persist.hasHydrated()) finish();
        return () => {
            unsubscribe();
            clearTimeout(timeout);
        };
    }, []);

    return loaded;
}
