/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./App.tsx",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#0F766E',
          light: '#0D9488',
          dark: '#115E59',
          foreground: '#FFFFFF',
        },
        accent: {
          DEFAULT: '#EA580C',
          light: '#FB923C',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#334155',
          light: '#64748B',
          dark: '#0F172A',
          foreground: '#F8FAFC',
        },
        surface: {
          DEFAULT: '#F8FAFC',
          elevated: '#FFFFFF',
        },
        diet: {
          veg: '#16A34A',
          nonveg: '#DC2626',
          vegan: '#0284C7',
          gf: '#D97706',
        },
        status: {
          pending: '#D97706',
          confirmed: '#0284C7',
          preparing: '#7C3AED',
          ready: '#16A34A',
          completed: '#475569',
          cancelled: '#DC2626',
        }
      },
      fontFamily: {
        sans: ['PlusJakartaSans_400Regular'],
        medium: ['PlusJakartaSans_500Medium'],
        semibold: ['PlusJakartaSans_600SemiBold'],
        bold: ['PlusJakartaSans_700Bold'],
      },
    },
  },
  plugins: [],
};
