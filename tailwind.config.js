/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        pbi: {
          blue: '#118DFF',
          darkblue: '#12239E',
          orange: '#E66C37',
          purple: '#6B007B',
          pink: '#E044A7',
          violet: '#744EC2',
          gold: '#D9B300',
          red: '#D64550',
          teal: '#01B8AA',
          green: '#107C10',
          yellow: '#F2C811',
        },
      },
      fontFamily: {
        segoe: ["'Segoe UI'", "'wf_segoe-ui_normal'", "'Helvetica Neue'", "Helvetica", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
  safelist: [
    'bg-gray-700',
    'bg-gray-800',
    'bg-gray-900',
    'text-white',
    'text-gray-400',
    'text-yellow-400',
    'text-green-500',
    'text-blue-500',
    'text-red-500',
  ]
}
