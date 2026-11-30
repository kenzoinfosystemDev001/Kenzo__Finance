/**
 * Application themes. The colours themselves live in globals.css, one block
 * per theme under `:root[data-theme=...]`; this file lists the themes for the
 * settings page and the preview cards only.
 *
 * `preview` holds the same colours as the theme's CSS, used to draw the
 * thumbnail. Keep the two in step when a palette changes.
 */

export const THEME_COOKIE = 'kenzo-theme';
export const THEME_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export const THEME_IDS = ['neumorphic', 'light', 'dark', 'midnight', 'lavender'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export const DEFAULT_THEME_ID: ThemeId = 'neumorphic';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  description: string;
  preview: {
    canvas: string;
    surface: string;
    sidebar: string;
    accent: string;
    text: string;
  };
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'neumorphic',
    name: 'Neumorphic',
    description: 'Soft raised and recessed surfaces. The default.',
    preview: { canvas: '#EEEEEE', surface: '#F5F5F5', sidebar: '#E6E6E6', accent: '#555555', text: '#505050' },
  },
  {
    id: 'light',
    name: 'Light',
    description: 'Crisp, bright and minimal, with deep slate accents.',
    preview: { canvas: '#F1F4F8', surface: '#FFFFFF', sidebar: '#34495E', accent: '#34495E', text: '#34495E' },
  },
  {
    id: 'dark',
    name: 'Dark',
    description: 'Premium dark surfaces with a soft blue accent.',
    preview: { canvas: '#171923', surface: '#272F3D', sidebar: '#1C2130', accent: '#7AA7FF', text: '#F1F5F9' },
  },
  {
    id: 'midnight',
    name: 'Midnight Indigo',
    description: 'Deep indigo surfaces with restrained purple accents.',
    preview: { canvas: '#17152F', surface: '#242044', sidebar: '#17132F', accent: '#7667E8', text: '#F5F3FF' },
  },
  {
    id: 'lavender',
    name: 'Soft Lavender',
    description: 'Calm, frosted white with lavender and pastel accents.',
    preview: { canvas: '#F1EFF7', surface: '#FFFFFF', sidebar: '#292443', accent: '#8272C8', text: '#302B45' },
  },
];

/** Narrows any stored value to a known theme, falling back to the default. */
export function parseThemeId(value: string | null | undefined): ThemeId {
  return (THEME_IDS as readonly string[]).includes(value ?? '') ? (value as ThemeId) : DEFAULT_THEME_ID;
}

export function themeName(id: ThemeId): string {
  return THEMES.find((theme) => theme.id === id)?.name ?? id;
}
