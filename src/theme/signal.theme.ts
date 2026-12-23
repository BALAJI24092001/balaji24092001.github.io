// The skills screen sits on solid red, so its text switches to white.
import {defineTheme} from '@astryxdesign/core/theme';
import {grainTheme} from './grain.theme.ts';

export const signalTheme = defineTheme({
  name: 'signal',
  extends: grainTheme,
  tokens: {
    '--color-background-body': ['#DB2B24', '#DB2B24'],
    '--color-background-surface': ['#DB2B24', '#DB2B24'],
    '--color-text-primary': ['#FFFFFF', '#FFFFFF'],
    '--color-text-secondary': ['#FFFFFF', '#FFFFFF'],
    '--color-text-accent': ['#FFFFFF', '#FFFFFF'],
    '--color-icon-primary': ['#FFFFFF', '#FFFFFF'],
    '--color-accent': ['#FFFFFF', '#FFFFFF'],
    '--color-on-accent': ['#101116', '#101116'],
    '--color-track': ['#93150F', '#93150F'],
    '--color-border': ['#F0726C', '#F0726C'],
    '--color-border-emphasized': ['#FFFFFF', '#FFFFFF'],
    '--color-neutral': ['#B51D17', '#B51D17'],
  },
});
