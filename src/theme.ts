import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'

const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
const palette = (name: string) => Object.fromEntries(shades.map((shade) => [shade, `{${name}.${shade}}`]))

export const theme = {
  preset: definePreset(Aura, {
    semantic: {
      primary: palette('blue'),
      colorScheme: {
        light: { primary: { color: '{blue.700}', hoverColor: '{blue.800}', activeColor: '{blue.900}' } },
      },
    },
  }),
  options: { darkModeSelector: 'none' },
}
