import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#0A0C12',
        panel: 'rgba(255,255,255,0.04)',
        accent: { DEFAULT: '#3B82F6', violet: '#8B5CF6' },
        ok: '#22C55E',
        warn: '#F59E0B',
        danger: '#EF4444',
      },
      fontFamily: {
        sans: [
          'var(--font-inter)',
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'sans-serif',
        ],
      },
      fontSize: {
        xs: ['0.84rem', { lineHeight: '1.25rem' }],
        sm: ['0.97rem', { lineHeight: '1.4rem' }],
        base: ['1.0625rem', { lineHeight: '1.6rem' }],
        lg: ['1.1875rem', { lineHeight: '1.75rem' }],
        xl: ['1.375rem', { lineHeight: '1.9rem' }],
        '2xl': ['1.7rem', { lineHeight: '2.1rem' }],
        '3xl': ['2.125rem', { lineHeight: '2.5rem' }],
      },
      keyframes: {
        confetti: {
          '0%': { transform: 'translate3d(0, 0, 0) rotate(0deg)', opacity: '1' },
          '85%': { opacity: '1' },
          '100%': { transform: 'translate3d(var(--drift), 105vh, 0) rotate(720deg)', opacity: '0' },
        },
        pop: {
          '0%': { transform: 'scale(0.6)', opacity: '0' },
          '60%': { transform: 'scale(1.06)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        confetti: 'confetti 3s cubic-bezier(0.25, 0.5, 0.6, 1) both',
        pop: 'pop 0.5s ease-out both',
      },
      boxShadow: {
        glass: '0 1px 3px rgba(0,0,0,0.24)',
      },
    },
  },
  plugins: [],
};

export default config;
