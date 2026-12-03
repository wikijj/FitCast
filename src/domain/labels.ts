import type { Category, ClothingItem, LayerType } from './types';

export const CATEGORY_LABEL: Record<Category, string> = {
  top: 'Vrchný diel',
  bottom: 'Spodný diel',
  outer_layer: 'Vrchná vrstva',
  shoes: 'Obuv',
};

/** Lowercase form used inside sentences (O1, O2). */
export const CATEGORY_IN_SENTENCE: Record<Category, string> = {
  top: 'vrchný diel',
  bottom: 'spodný diel',
  outer_layer: 'vrchná vrstva',
  shoes: 'obuv',
};

export const LAYER_LABEL: Record<LayerType, string> = {
  sweater: 'Sveter',
  jacket: 'Bunda',
  coat: 'Kabát',
};

/** Display name: user name, else layer type, else category (O10). */
export function itemLabel(item: ClothingItem): string {
  if (item.name) return item.name;
  if (item.layerType) return LAYER_LABEL[item.layerType];
  return CATEGORY_LABEL[item.category];
}

/** P6 – WMO weather code → short Slovak description. */
export function weatherCodeLabel(code: number): string {
  if (code === 0) return 'Jasno';
  if (code === 1 || code === 2) return 'Polojasno';
  if (code === 3) return 'Zamračené';
  if (code === 45 || code === 48) return 'Hmla';
  if (code >= 51 && code <= 57) return 'Mrholenie';
  if (code >= 61 && code <= 67) return 'Dážď';
  if (code >= 71 && code <= 77) return 'Sneh';
  if (code >= 80 && code <= 82) return 'Prehánky';
  if (code === 85 || code === 86) return 'Snehové prehánky';
  if (code >= 95 && code <= 99) return 'Búrka';
  return '–';
}

export function formatTemp(t: number): string {
  return `${Math.round(t)} °C`;
}
