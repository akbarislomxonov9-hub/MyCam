import type { FilterDefinition, FilterId } from '../shared/types.ts';

export const FILTERS: FilterDefinition[] = [
  {
    id: 'none',
    css: (b, c) => `brightness(${b}%) contrast(${c}%)`,
  },
  {
    id: 'warm',
    css: (b, c) =>
      `brightness(${b}%) contrast(${c}%) sepia(22%) saturate(122%) hue-rotate(-6deg)`,
  },
  {
    id: 'cool',
    css: (b, c) =>
      `brightness(${b}%) contrast(${c}%) saturate(92%) hue-rotate(14deg)`,
  },
  {
    id: 'bw',
    css: (b, c) => `brightness(${b}%) contrast(${Math.round(c * 1.12)}%) grayscale(100%)`,
  },
  {
    id: 'vivid',
    css: (b, c) =>
      `brightness(${Math.round(b * 1.03)}%) contrast(${Math.round(c * 1.1)}%) saturate(148%)`,
  },
  {
    id: 'vintage',
    css: (b, c) =>
      `brightness(${Math.round(b * 1.02)}%) contrast(${Math.round(c * 0.94)}%) sepia(42%) saturate(85%)`,
  },
  {
    id: 'contrast',
    css: (b, c) =>
      `brightness(${b}%) contrast(${Math.round(c * 1.32)}%) saturate(112%)`,
  },
  {
    id: 'soft',
    css: (b, c) =>
      `brightness(${Math.round(b * 1.06)}%) contrast(${Math.round(c * 0.88)}%) saturate(90%) blur(0.4px)`,
  },
];

export function getFilterCss(
  filterId: FilterId,
  brightness = 100,
  contrast = 100
): string {
  const def = FILTERS.find((item) => item.id === filterId) || FILTERS[0];
  return def.css(brightness, contrast);
}
