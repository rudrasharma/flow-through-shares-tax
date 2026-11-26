/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        paper: {
          DEFAULT: '#F7F6F2',
          subtle: '#F1EFE9',
          surface: '#FFFFFF',
          border: '#E6E4DD',
          borderStrong: '#D5D2C8',
        },
        ink: {
          DEFAULT: '#141413',
          secondary: '#4B4A45',
          muted: '#6F6D66',
        },
        navy: {
          700: '#334155',
          800: '#1E293B',
          900: '#172030',
          950: '#0F172A',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(20, 20, 19, 0.04), 0 8px 24px -14px rgba(20, 20, 19, 0.08)',
        elevated: '0 4px 12px rgba(20, 20, 19, 0.06), 0 18px 36px -18px rgba(20, 20, 19, 0.12)',
      },
    },
  },
  plugins: [],
}
