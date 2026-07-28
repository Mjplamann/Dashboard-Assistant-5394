/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Surfaces
        plane: '#0e0f11',
        surface: '#16171a',
        raised: '#1d1f23',
        overlay: '#24262b',
        // Ink
        ink: '#ffffff',
        'ink-2': '#b9bcc4',
        'ink-3': '#83878f',
        // Chrome
        grid: '#26282d',
        line: '#33363c',
        // Validated categorical series (dark steps, verified against #16171a)
        s1: '#3987e5',
        s2: '#d95926',
        s3: '#199e70',
        s4: '#c98500',
        s5: '#d55181',
        // Status (fixed, never themed)
        good: '#0ca30c',
        warn: '#fab219',
        serious: '#ec835a',
        critical: '#d03b3b',
        // Diverging poles
        'div-pos': '#3987e5',
        'div-neg': '#d03b3b',
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      fontSize: { '2xs': ['0.6875rem', { lineHeight: '1rem' }] },
      borderRadius: { card: '10px' },
    },
  },
  plugins: [],
};
