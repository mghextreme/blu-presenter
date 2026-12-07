const plugin = require('tailwindcss/plugin');
const { fontFamily } = require('tailwindcss/defaultTheme');

// Pin the default sans stack. Tailwind 4.3.x changed defaultTheme.sans from
// `ui-sans-serif, system-ui` back to `-apple-system, Segoe UI, Roboto...`,
// which silently changed the app's base font. Pinning keeps rendering stable
// across Tailwind patch releases.
const sansStack = [
  'ui-sans-serif',
  'system-ui',
  'sans-serif',
  '"Apple Color Emoji"',
  '"Segoe UI Emoji"',
  '"Segoe UI Symbol"',
  '"Noto Color Emoji"',
];

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: ['./src/**/*.{ts,tsx}'],
  prefix: '',
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        selected: {
          DEFAULT: 'hsl(var(--selected))',
          foreground: 'hsl(var(--selected-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        beat: {
          '0%': { opacity: '1', transform: 'scale(1)' },
          '30%, 100%': { opacity: '0.15', transform: 'scale(0.8)' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        beat: 'beat var(--beat-duration) ease-out infinite',
      },
      textShadow: {
        solid: '.05em .05em 0 rgb(0, 0, 0)',
      },
      fontFamily: {
        sans: sansStack,
        'epunda-slab': ['Epunda Slab', ...fontFamily.serif],
        inter: ['Inter', ...sansStack],
        montserrat: ['Montserrat', ...sansStack],
        'open-sans': ['Open Sans', ...sansStack],
        oswald: ['Oswald', ...sansStack],
        outfit: ['Outfit', ...fontFamily.serif],
        'playfair-display': ['Playfair Display', ...fontFamily.serif],
        raleway: ['Raleway', ...sansStack],
        roboto: ['Roboto', ...sansStack],
        'roboto-condensed': ['Roboto Condensed', ...sansStack],
        'roboto-mono': ['Roboto Mono', ...fontFamily.mono],
        'source-code-pro': ['Source Code Pro', ...fontFamily.mono],
      },
    },
  },
  plugins: [
    require('tailwindcss-animate'),
    plugin(function ({ matchUtilities, theme }) {
      matchUtilities(
        {
          'text-shadow': (value) => ({
            textShadow: value,
          }),
        },
        { values: theme('textShadow') },
      );
    }),
  ],
};
