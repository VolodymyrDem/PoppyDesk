/**
 * PoppyDesk's theme: the black of the notch, warm graphite around it, and the poppy's coral as the
 * one accent. The site is dark only, like the notch, so each token is one value for both modes.
 */
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

const ink = '#efe9de';

export const poppyTheme = defineTheme({
  name: 'poppy',
  extends: neutralTheme,

  typography: {
    scale: {base: 16, ratio: 1.2},
    body: {family: 'Geist', fallbacks: '-apple-system, system-ui, sans-serif'},
    heading: {weight: 'medium', weights: {1: 'medium', 2: 'medium', 3: 'medium'}},
    code: {family: 'Geist Mono', fallbacks: '"SF Mono", ui-monospace, monospace'},
  },

  // Controls 10, cards 15: softer than the default, short of pills.
  radius: {base: 4, multiplier: 1.25},

  motion: {fast: 160, medium: 320, slow: 700, ratio: 0.75},

  tokens: {
    '--color-background-body': '#000000',
    '--color-background-surface': '#12110f',
    '--color-background-card': '#191816',
    '--color-background-popover': '#1f1d1a',
    '--color-background-muted': '#24221f',
    '--color-background-inverted': ink,

    '--color-text-primary': ink,
    '--color-text-secondary': '#aaa398',
    '--color-text-disabled': '#6f695f',
    '--color-icon-primary': ink,
    '--color-icon-secondary': '#8a847a',

    '--color-border': 'rgb(239 233 222 / 0.08)',
    '--color-border-emphasized': 'rgb(239 233 222 / 0.16)',
    '--color-border-control': 'rgb(239 233 222 / 0.28)',
    '--color-overlay-hover': 'rgb(239 233 222 / 0.05)',
    '--color-overlay-pressed': 'rgb(239 233 222 / 0.09)',
    '--color-tint-hover': 'rgb(239 233 222 / 0.05)',
    '--color-track': 'rgb(239 233 222 / 0.12)',

    // The poppy. Dark ink on it: white on this coral is under 4.5:1.
    '--color-accent': '#e0675c',
    '--color-accent-muted': 'rgb(224 103 92 / 0.14)',
    '--color-on-accent': '#1a0c0a',
    '--color-text-accent': '#ef8b80',
    '--color-icon-accent': '#ef8b80',
    '--focus-outline-color': '#ef8b80',

    // A landing page's sizes: the hero headline, section titles and the titles inside them.
    '--text-display-1-size': 'clamp(2.5rem, 5vw, 4.5rem)',
    '--text-display-1-leading': '1.04',
    '--text-display-1-weight': 'var(--font-weight-medium)',
    '--text-heading-2-size': 'clamp(1.875rem, 3.2vw, 2.75rem)',
    '--text-heading-2-leading': '1.1',
    '--text-heading-3-size': '1.375rem',
    '--text-heading-3-leading': '1.3',
    '--text-large-size': '1.125rem',
    '--text-large-leading': '1.6',
    '--text-large-weight': 'var(--font-weight-normal)',

    '--ease-standard': 'cubic-bezier(0.22, 1, 0.36, 1)',
    '--ease-entrance': 'cubic-bezier(0.22, 1, 0.36, 1)',
    '--ease-move': 'cubic-bezier(0.22, 1, 0.36, 1)',
  },

  components: {
    button: {
      base: {
        fontWeight: 'var(--font-weight-medium)',
      },
      'variant:primary': {
        ':hover': {backgroundColor: '#e87a6f'},
      },
    },
  },
});
