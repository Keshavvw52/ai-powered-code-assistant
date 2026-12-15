/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        // Marketing (light)
        paper: '#FAF9F6',
        ink: { DEFAULT: '#16150F', soft: '#3D3B34', muted: '#6E6B62', faint: '#9C998F' },
        rule: '#E7E4DC',
        // Product (dark)
        app: {
          bg: '#0D0D0C',
          panel: '#131312',
          raised: '#1A1A18',
          hover: '#21211F',
          line: '#262624',
          strong: '#34332F',
          text: '#ECEAE4',
          muted: '#8F8C84',
          faint: '#62605A',
        },
        accent: { DEFAULT: '#E8590C', hover: '#D14E08', soft: 'rgba(232, 89, 12, 0.12)' },
        sev: { error: '#E5484D', warning: '#E2A336', info: '#5B9BD5', ok: '#46A758' },
      },
      fontSize: {
        '2xs': ['11px', '16px'],
      },
      letterSpacing: {
        tightish: '-0.011em',
      },
    },
  },
  plugins: [],
};
