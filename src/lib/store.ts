import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ============================================
// TallyMM Global State Management (Zustand)
// ============================================

export type Language = 'en' | 'mm';
export type Theme = 'dark' | 'light';
export type ThemeAccent = 'teal' | 'cobalt' | 'amber' | 'indigo' | 'rose' | 'slate';

export interface ThemeAccentPreset {
  id: ThemeAccent;
  labelEn: string;
  labelMm: string;
  swatch: string;
  primaryLight: string;
  primaryDark: string;
  pwaBarLight: string;
  pwaBarDark: string;
}

export const THEME_ACCENTS: readonly ThemeAccentPreset[] = [
  {
    id: 'teal',
    labelEn: 'Tally Teal',
    labelMm: 'Tally စိမ်းပြာ',
    swatch: '#0AA592',
    primaryLight: '#068173',
    primaryDark: '#14C4AE',
    pwaBarLight: '#068173',
    pwaBarDark: '#122236',
  },
  {
    id: 'cobalt',
    labelEn: 'Cobalt Blue',
    labelMm: 'ကိုဘော့ပြာ',
    swatch: '#1F559E',
    primaryLight: '#1F559E',
    primaryDark: '#50BCD9',
    pwaBarLight: '#1F559E',
    pwaBarDark: '#0B2449',
  },
  {
    id: 'amber',
    labelEn: 'Amber Gold',
    labelMm: 'ရွှေရောင်',
    swatch: '#D97706',
    primaryLight: '#D97706',
    primaryDark: '#F59E0B',
    pwaBarLight: '#D97706',
    pwaBarDark: '#92400E',
  },
  {
    id: 'indigo',
    labelEn: 'Indigo',
    labelMm: 'မဲနယ်ပြာ',
    swatch: '#4F46E5',
    primaryLight: '#4F46E5',
    primaryDark: '#6366F1',
    pwaBarLight: '#4F46E5',
    pwaBarDark: '#3730A3',
  },
  {
    id: 'rose',
    labelEn: 'Rose',
    labelMm: 'နှင်းဆီရောင်',
    swatch: '#E11D48',
    primaryLight: '#E11D48',
    primaryDark: '#F43F5E',
    pwaBarLight: '#E11D48',
    pwaBarDark: '#9F1239',
  },
  {
    id: 'slate',
    labelEn: 'Midnight Navy',
    labelMm: 'နက်ပြာရောင်',
    swatch: '#122236',
    primaryLight: '#122236',
    primaryDark: '#94A3B8',
    pwaBarLight: '#122236',
    pwaBarDark: '#0B1624',
  },
] as const;

const VALID_ACCENT_SET = new Set<string>(THEME_ACCENTS.map((a) => a.id));

export function isValidThemeAccent(value: unknown): value is ThemeAccent {
  return typeof value === 'string' && VALID_ACCENT_SET.has(value);
}

export function getThemeAccentPreset(accent: ThemeAccent): ThemeAccentPreset {
  return THEME_ACCENTS.find((p) => p.id === accent) ?? THEME_ACCENTS[0];
}

export function getThemeMetaColor(accent: ThemeAccent, theme: Theme): string {
  const preset = getThemeAccentPreset(accent);
  return theme === 'dark' ? preset.pwaBarDark : preset.pwaBarLight;
}

export function getThemePrimaryHex(accent: ThemeAccent, theme: Theme): string {
  const preset = getThemeAccentPreset(accent);
  return theme === 'dark' ? preset.primaryDark : preset.primaryLight;
}

interface AppState {
  language: Language;
  theme: Theme;
  accent: ThemeAccent;
  sidebarCollapsed: boolean;
  lowStockRefreshKey: number;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setAccent: (accent: ThemeAccent) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  triggerLowStockRefresh: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      language: 'en',
      theme: 'light',
      accent: 'teal',
      sidebarCollapsed: false,
      lowStockRefreshKey: 0,
      setLanguage: (language) => set({ language }),
      toggleLanguage: () =>
        set((state) => ({ language: state.language === 'en' ? 'mm' : 'en' })),
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
      setAccent: (accent) => set({ accent: isValidThemeAccent(accent) ? accent : 'teal' }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      triggerLowStockRefresh: () =>
        set((state) => ({ lowStockRefreshKey: state.lowStockRefreshKey + 1 })),
    }),
    {
      name: 'tallymm-app-store',
      version: 3,
      migrate: (persistedState: unknown, version: number) => {
        const state = (persistedState ?? {}) as Record<string, unknown>;
        const prevAccent = state.accent;
        if (version < 3) {
          if (
            !isValidThemeAccent(prevAccent) ||
            prevAccent === 'cobalt' ||
            (version < 2 && prevAccent === 'amber')
          ) {
            state.accent = 'teal';
          }
        }
        return state as unknown as AppState;
      },
      partialize: (state) => ({
        language: state.language,
        theme: state.theme,
        accent: state.accent,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
