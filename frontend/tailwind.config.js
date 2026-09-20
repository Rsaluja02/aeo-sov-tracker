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
          bg:       '#07090f',
          surface:  '#0c1120',
          panel:    '#101828',
          border:   '#1a2d4a',
          cyan:     '#00e5ff',
          'cyan-dim': '#005f6b',
          purple:   '#9b30ff',
          'purple-dim': '#3b1460',
          green:    '#00ff87',
          'green-dim': '#003d1f',
          red:      '#ff2d6e',
          'red-dim': '#3d0019',
          yellow:   '#f5c518',
          text:     '#e2e8f0',
          muted:    '#4a6080',
          faint:    '#1e3050',
        },
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', '"Space Mono"', 'monospace'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'neon-cyan':   '0 0 12px rgba(0,229,255,0.4), 0 0 30px rgba(0,229,255,0.12)',
        'neon-purple': '0 0 12px rgba(155,48,255,0.4), 0 0 30px rgba(155,48,255,0.12)',
        'neon-green':  '0 0 8px rgba(0,255,135,0.45)',
        'neon-red':    '0 0 8px rgba(255,45,110,0.45)',
        'card':        '0 2px 20px rgba(0,0,0,0.6)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'scan': 'scan 4s linear infinite',
        'flicker': 'flicker 8s step-start infinite',
      },
      keyframes: {
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
        flicker: {
          '0%, 97%, 99%': { opacity: '1' },
          '98%': { opacity: '0.85' },
        },
      },
    },
  },
  plugins: [],
}
