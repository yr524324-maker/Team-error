/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0a0a0f',
        panel: '#12121c',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glowCyan: '0 0 24px rgba(34,211,238,0.25)',
        glowPurple: '0 0 24px rgba(168,85,247,0.25)',
        glowAmber: '0 0 24px rgba(245,158,11,0.25)',
      },
    },
  },
  plugins: [],
};
