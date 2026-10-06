import configService from '../services/config';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SelectionMode } from '../components/shared/Plot/types';

export const notations = ['scientific', 'standard'] as const;
export type Notation = (typeof notations)[number];

export const themes = ['system', 'light', 'dark'] as const;
/** 'system' follows the color scheme of the operating system or browser */
export type Theme = (typeof themes)[number];

export interface AppSettings {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    numberNotation: Notation;
    setNumberNotation: (notation: Notation) => void;
    // the tool used to select points in all plots
    selectionMode: SelectionMode;
    setSelectionMode: (mode: SelectionMode) => void;
}

export const useAppSettings = create<AppSettings>()(
    persist(
        (set) => ({
            theme: 'system',
            setTheme: (theme) =>
                set({
                    theme,
                }),
            numberNotation: 'scientific',
            setNumberNotation: (notation) =>
                set({
                    numberNotation: notation,
                }),
            selectionMode: 'rectangular',
            setSelectionMode: (mode) =>
                set({
                    selectionMode: mode,
                }),
        }),
        {
            name: 'app_settings',
            storage: configService,
        }
    )
);
