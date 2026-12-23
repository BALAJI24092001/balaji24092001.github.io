// Paper, ink and the red of the logo. Squared corners, because everything here is made of pixels.
// After editing, run `npm run theme`.
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

export const grainTheme = defineTheme({
  name: 'grain',
  extends: neutralTheme,
  typography: {
    scale: {base: 17, ratio: 1.25},
    body: {family: 'Funnel Sans Variable', fallbacks: 'system-ui, sans-serif'},
    heading: {family: 'Funnel Display Variable', fallbacks: 'system-ui, sans-serif'},
    code: {family: 'JetBrains Mono Variable', fallbacks: 'ui-monospace, Consolas, monospace'},
  },
  radius: {base: 4, multiplier: 0},
  motion: {character: 'expressive'},
  tokens: {
    '--size-element-lg': '2.75rem', // big enough for a thumb
    '--color-background-body': ['#EEF0F3', '#101116'],
    '--color-background-surface': ['#EEF0F3', '#101116'],
    '--color-background-card': ['#FFFFFF', '#1A1C23'],
    '--color-background-popover': ['#FFFFFF', '#1A1C23'],
    '--color-background-muted': ['#E1E4E9', '#1A1C23'],
    '--color-text-primary': ['#101116', '#EEF0F3'],
    '--color-text-secondary': ['#4A4E59', '#A9AEBB'],
    '--color-text-accent': ['#BE1E18', '#FF6A61'],
    '--color-icon-primary': ['#101116', '#EEF0F3'],
    '--color-accent': ['#DB2B24', '#DB2B24'],
    '--color-on-accent': ['#FFFFFF', '#FFFFFF'],
    '--color-border': ['#CDD1D9', '#2E313B'],
    '--color-border-emphasized': ['#101116', '#EEF0F3'],
    '--text-display-1-size': 'clamp(2.5rem, 5.6vw, 5.25rem)',
    '--text-display-1-weight': '600',
    '--text-display-1-leading': '1',
    '--text-display-2-size': 'clamp(1.9rem, 3.3vw, 3rem)',
    '--text-display-2-weight': '600',
    '--text-display-2-leading': '1.08',
    '--text-display-3-size': 'clamp(1.4rem, 2vw, 1.85rem)',
    '--text-display-3-weight': '600',
    '--text-display-3-leading': '1.15',
    '--text-body-leading': '1.6',
  },
});
