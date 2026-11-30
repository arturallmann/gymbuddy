import type { Config } from 'tailwindcss'

// The named colors of the color theme (decision 030). Their values live in src/app/globals.css,
// one set for the light theme and one for the dark theme.
const color = (name: string) => `rgb(var(--color-${name}) / <alpha-value>)`

const config: Config = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        page: color('page'),
        surface: color('surface'),
        line: color('line'),
        'line-strong': color('line-strong'),
        ink: color('ink'),
        muted: color('muted'),
        primary: color('primary'),
        'on-primary': color('on-primary'),
        link: color('link'),
        accent: color('accent'),
        'on-accent': color('on-accent'),
        danger: color('danger'),
        'on-danger': color('on-danger'),
        success: color('success'),
        // Muscle map shades (decision 046): heat-0 untrained, heat-1 to heat-5 more and more trained.
        heat: {
          0: color('heat-0'),
          1: color('heat-1'),
          2: color('heat-2'),
          3: color('heat-3'),
          4: color('heat-4'),
          5: color('heat-5'),
        },
      },
      // The phone's own font (decision 052): Roboto on Android, San Francisco on iPhone. Each size has its own
      // tracking and leading: large text tighter, small text a little looser.
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1rem', letterSpacing: '0.01em' }],
        sm: ['0.875rem', { lineHeight: '1.25rem', letterSpacing: '0.005em' }],
        lg: ['1.125rem', { lineHeight: '1.5rem', letterSpacing: '-0.005em' }],
        xl: ['1.25rem', { lineHeight: '1.6rem', letterSpacing: '-0.01em' }],
        '2xl': ['1.5rem', { lineHeight: '1.85rem', letterSpacing: '-0.02em' }],
        '5xl': ['3rem', { lineHeight: '1.05', letterSpacing: '-0.03em' }],
      },
      // A plain `border` uses the strong border color, so cards and buttons stay visible.
      borderColor: {
        DEFAULT: color('line-strong'),
      },
    },
  },
  plugins: [],
}
export default config
