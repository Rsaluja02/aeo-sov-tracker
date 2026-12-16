/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg:       '#f4f4f5',
          surface:  '#ffffff',
          panel:    '#f4f4f5',
          border:   '#e4e4e7',
          cyan:     '#18181b',
          'cyan-dim': '#f4f4f5',
          purple:   '#0d9488',
          'purple-dim': '#ccfbf1',
          green:    '#0d9488',
          'green-dim': '#f0fdfa',
          red:      '#dc2626',
          'red-dim': '#fef2f2',
          yellow:   '#d97706',
          text:     '#09090b',
          muted:    '#71717a',
          faint:    '#d4d4d8',
        },
      },
      fontFamily: {
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        display: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'neon-cyan':   '0 1px 2px rgba(0,0,0,0.06)',
        'neon-purple': '0 1px 2px rgba(0,0,0,0.06)',
        'neon-green':  '0 1px 2px rgba(0,0,0,0.06)',
        'neon-red':    '0 1px 2px rgba(0,0,0,0.06)',
        'card':        '0 1px 2px rgba(0,0,0,0.04)',
      },
    },
  },
  plugins: [],
}
