import type { Config } from 'tailwindcss';

const rgb = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: rgb('bg'),
        panel: rgb('panel'),
        card: rgb('card'),
        line: rgb('line'),
        accent: rgb('accent'),
        bull: rgb('bull'),
        bear: rgb('bear'),
        warn: rgb('warn'),
        fg: rgb('fg'),
        muted: rgb('muted'),
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
} satisfies Config;
