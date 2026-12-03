import { MAX_TEMP_LIMIT_C, MIN_TEMP_LIMIT_C, NAME_MAX_LENGTH } from '../config';
import { CATEGORIES, LAYER_TYPES, type Category, type ClothingDraft, type LayerType } from './types';

/** Raw form state as typed by the user. */
export interface DraftInput {
  photoUri: string | null;
  category: Category | null;
  layerType: LayerType | null;
  minTemp: string;
  maxTemp: string;
  rainSuitable: boolean;
  name: string;
}

export type DraftField = 'photo' | 'category' | 'layerType' | 'minTemp' | 'maxTemp' | 'name';
export type DraftErrors = Partial<Record<DraftField, string>>;

export const MSG = {
  photo: 'Vyber fotografiu.',
  category: 'Vyber kategóriu.',
  temp: 'Zadaj celé číslo od −30 do 45.',
  range: 'Teplota od nemôže byť vyššia ako teplota do.',
  layerType: 'Vyber typ vrstvy.',
  name: 'Názov môže mať najviac 40 znakov.',
} as const;

/** V3 – integer in −30…45; optional leading "-", surrounding spaces trimmed. */
export function parseTemp(raw: string): number | null {
  const s = raw.trim();
  if (!/^-?\d{1,3}$/.test(s)) return null;
  const n = Number(s);
  if (n < MIN_TEMP_LIMIT_C || n > MAX_TEMP_LIMIT_C) return null;
  return n === 0 ? 0 : n; // normalise -0
}

/** V1–V7. Returns field errors and, when there are none, the clean draft. */
export function validateDraft(input: DraftInput): { errors: DraftErrors; draft: ClothingDraft | null } {
  const errors: DraftErrors = {};
  if (!input.photoUri) errors.photo = MSG.photo;

  const category = input.category && CATEGORIES.includes(input.category) ? input.category : null;
  if (!category) errors.category = MSG.category;

  let layerType: LayerType | null = null;
  if (category === 'outer_layer') {
    if (input.layerType && LAYER_TYPES.includes(input.layerType)) layerType = input.layerType;
    else errors.layerType = MSG.layerType;
  }

  const minTempC = parseTemp(input.minTemp);
  const maxTempC = parseTemp(input.maxTemp);
  if (minTempC === null) errors.minTemp = MSG.temp;
  if (maxTempC === null) errors.maxTemp = MSG.temp;
  if (minTempC !== null && maxTempC !== null && minTempC > maxTempC) errors.minTemp = MSG.range;

  const trimmed = input.name.trim();
  if (trimmed.length > NAME_MAX_LENGTH) errors.name = MSG.name;

  if (Object.keys(errors).length > 0 || !category || minTempC === null || maxTempC === null) {
    return { errors, draft: null };
  }
  return {
    errors,
    draft: {
      category,
      layerType,
      minTempC,
      maxTempC,
      rainSuitable: input.rainSuitable === true,
      name: trimmed === '' ? null : trimmed,
    },
  };
}
