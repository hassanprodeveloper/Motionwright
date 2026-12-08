import { defineTheme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral'

/**
 * Motionwright brand theme (docs/brand/GUIDELINES.md): Ember accent, Paper and Ink neutrals.
 * Ember #F2542D is 3.45:1 on white, so filled controls use a deeper ember in light mode
 * and ink text on ember in dark mode. Colors are theme tokens only; pages never use hex.
 */
const ember = {
  light: '#CC3D18', // 4.9:1 with white text
  dark: '#F2542D', // 5.4:1 with ink text
}
const paper = '#FAF7F2'
const ink = '#14110F'

export const motionwrightTheme = defineTheme({
  name: 'motionwright',
  extends: neutralTheme,
  tokens: {
    '--color-accent': [ember.light, ember.dark],
    '--color-accent-muted': ['#FBE3DA', '#4A2218'],
    '--color-text-accent': [ember.light, '#FF8A68'],
    '--color-icon-accent': [ember.light, '#FF8A68'],
    '--color-on-accent': ['#FFFFFF', ink],

    '--color-background-body': [paper, ink],
    '--color-background-muted': ['#F2EEE7', '#1C1815'],
    '--color-background-surface': ['#FFFFFF', '#1C1815'],
    '--color-background-card': ['#FFFFFF', '#1C1815'],
    '--color-background-popover': ['#FFFFFF', '#241F1B'],

    '--color-text-primary': [ink, paper],
    '--color-text-secondary': ['#5B5550', '#B8B1A8'],
    '--color-border-emphasized': ['#E3DDD3', '#3A332D'],
  },
})
