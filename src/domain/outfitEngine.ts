import {
  COMBO_BONUS_C,
  LAYERING_SWING_C,
  MAX_CANDIDATES_PER_CATEGORY,
  RAIN_PROBABILITY_PCT,
} from '../config';
import { DAY_PARTS, DAY_PART_LABEL, dayPartOf, type DayPart } from './forecast';
import { CATEGORY_IN_SENTENCE, itemLabel } from './labels';
import type { Category, ClothingItem, OutfitResult, OutfitSuggestion, WeatherHour } from './types';

/**
 * OutfitEngine – DESIGN.md §7.3, rules O1–O12.
 * Pure function: no network, no clock, no UI. `index` selects among equally
 * suitable outfits (O9); "another outfit" calls it again with (index + 1) % total.
 */
export function generateOutfit(items: ClothingItem[], hours: WeatherHour[], index = 0): OutfitResult {
  if (hours.length === 0) return { kind: 'no_weather' };

  // O1 – missing categories
  const required: Category[] = ['top', 'bottom', 'shoes'];
  const missing = required.filter((c) => !items.some((i) => i.category === c));
  if (missing.length > 0) {
    return {
      kind: 'missing',
      messages: [`Na outfit ti chýba: ${missing.map((c) => CATEGORY_IN_SENTENCE[c]).join(', ')}.`],
    };
  }

  const temps = hours.map((h) => h.temperatureC);
  const tMax = Math.max(...temps);
  const tMin = Math.min(...temps);
  const rainHours = hours.filter((h) => h.precipitationProbability >= RAIN_PROBABILITY_PCT);
  const rainRisk = rainHours.length > 0;
  const ctx: Ctx = { tMin, tMax, rainRisk };

  // O2 – base candidates fit Tmax
  const fits = (i: ClothingItem) => i.minTempC <= tMax && tMax <= i.maxTempC;
  const byCat = (c: Category) => sortCandidates(items.filter((i) => i.category === c && fits(i)), c, rainRisk);
  const tops = byCat('top');
  const bottoms = byCat('bottom');
  const shoes = byCat('shoes');
  const noFit: string[] = [];
  for (const [c, list] of [['top', tops], ['bottom', bottoms], ['shoes', shoes]] as const) {
    if (list.length === 0) noFit.push(noFitMessage(c, tMax));
  }
  if (noFit.length > 0) return { kind: 'missing', messages: noFit };

  // O4 – layer sets
  // O4: only layers wearable at least in the coldest hour (maxTempC >= Tmin)
  const layers = items.filter((i) => i.category === 'outer_layer' && i.maxTempC >= tMin);
  const sets = layerSets(layers);

  // O6 – best layer set per top
  const layersForTop = new Map<string, ClothingItem[]>();
  for (const top of tops) layersForTop.set(top.id, chooseLayers(top, sets, ctx));

  // O8 – candidates and scores
  const candidates: Candidate[] = [];
  for (const top of tops) {
    const S = layersForTop.get(top.id)!;
    for (const bottom of bottoms) {
      for (const shoe of shoes) {
        candidates.push(buildCandidate(top, bottom, shoe, S, ctx));
      }
    }
  }
  candidates.sort(compareCandidates);

  // O9 – equally suitable outfits
  const best = candidates[0];
  const suitable = candidates.filter(
    (c) => c.coverageFail === best.coverageFail && c.rainProblems === best.rainProblems && c.coldGaps === best.coldGaps,
  );
  const total = suitable.length;
  const i = ((index % total) + total) % total;
  const chosen = suitable[i];

  return { kind: 'ok', suggestion: toSuggestion(chosen, hours, rainHours, ctx), index: i, total };
}

// ---------------------------------------------------------------------------

interface Ctx {
  tMin: number;
  tMax: number;
  rainRisk: boolean;
}

interface Candidate {
  top: ClothingItem;
  bottom: ClothingItem;
  shoes: ClothingItem;
  layers: ClothingItem[];
  coverageFail: 0 | 1;
  rainProblems: number;
  coldGaps: number;
  signature: string;
}

function noFitMessage(c: Category, tMax: number): string {
  const t = Math.round(tMax);
  if (c === 'shoes') return `Nemáš obuv vhodnú na ${t} °C.`;
  return `Nemáš ${CATEGORY_IN_SENTENCE[c]} vhodný na ${t} °C.`;
}

/** O3 – order and cap candidates inside one category. */
function sortCandidates(list: ClothingItem[], c: Category, rainRisk: boolean): ClothingItem[] {
  const coverCold = c === 'bottom' || c === 'shoes';
  return [...list]
    .sort((a, b) => {
      if (rainRisk && c === 'shoes' && a.rainSuitable !== b.rainSuitable) return a.rainSuitable ? -1 : 1;
      if (coverCold && a.minTempC !== b.minTempC) return a.minTempC - b.minTempC;
      if (a.createdAt !== b.createdAt) return b.createdAt - a.createdAt;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    })
    .slice(0, MAX_CANDIDATES_PER_CATEGORY);
}

const isSweater = (l: ClothingItem) => l.layerType === 'sweater';
const isOuter = (l: ClothingItem) => l.layerType === 'jacket' || l.layerType === 'coat';

/** O4 – {}, {sweater}, {jacket|coat}, {sweater, jacket|coat}; sweater always first. */
function layerSets(layers: ClothingItem[]): ClothingItem[][] {
  const sweaters = layers.filter(isSweater);
  const outers = layers.filter(isOuter);
  const sets: ClothingItem[][] = [[]];
  for (const s of sweaters) sets.push([s]);
  for (const o of outers) sets.push([o]);
  for (const s of sweaters) for (const o of outers) sets.push([s, o]);
  return sets;
}

/** O5 – lowest temperature the top plus worn layers can handle. */
export function bound(top: ClothingItem, worn: ClothingItem[]): number {
  const m = Math.min(top.minTempC, ...worn.map((l) => l.minTempC));
  return worn.length === 2 ? m - COMBO_BONUS_C : m;
}

const idsOf = (list: ClothingItem[]) => list.map((l) => l.id).sort().join('|');

/** O6 – pick the layer set for one top. */
function chooseLayers(top: ClothingItem, sets: ClothingItem[][], ctx: Ctx): ClothingItem[] {
  const key = (S: ClothingItem[]) => {
    const b = bound(top, S);
    const covers = b <= ctx.tMin ? 0 : 1;
    const rain = ctx.rainRisk && !S.some((l) => l.rainSuitable) ? 1 : 0;
    const gap = covers === 1 ? b : 0;
    const sumMin = S.reduce((acc, l) => acc + l.minTempC, 0);
    return [covers, rain, gap, S.length, -sumMin] as const;
  };
  let best = sets[0];
  let bestKey = key(best);
  for (const S of sets.slice(1)) {
    const k = key(S);
    const cmp = compareTuples(k, bestKey) || (idsOf(S) < idsOf(best) ? -1 : 0);
    if (cmp < 0) {
      best = S;
      bestKey = k;
    }
  }
  return best;
}

function compareTuples(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

function buildCandidate(
  top: ClothingItem,
  bottom: ClothingItem,
  shoes: ClothingItem,
  layers: ClothingItem[],
  ctx: Ctx,
): Candidate {
  const coverageFail = bound(top, layers) <= ctx.tMin ? 0 : 1;
  const rainProblems = ctx.rainRisk
    ? (shoes.rainSuitable ? 0 : 1) + (layers.some((l) => l.rainSuitable) ? 0 : 1)
    : 0;
  const coldGaps = (bottom.minTempC > ctx.tMin ? 1 : 0) + (shoes.minTempC > ctx.tMin ? 1 : 0);
  const signature = [top.id, bottom.id, shoes.id, ...layers.map((l) => l.id)].sort().join('|');
  return { top, bottom, shoes, layers, coverageFail, rainProblems, coldGaps, signature };
}

/** O8 – lexicographic score, smaller is better. */
function compareCandidates(a: Candidate, b: Candidate): number {
  return (
    a.coverageFail - b.coverageFail ||
    a.rainProblems - b.rainProblems ||
    a.coldGaps - b.coldGaps ||
    a.layers.length - b.layers.length ||
    (a.signature < b.signature ? -1 : a.signature > b.signature ? 1 : 0)
  );
}

/** O7 – layers worn in one hour; only layers whose upper limit allows the hour's temperature. Rain does not force a layer. */
export function wornAt(top: ClothingItem, S: ClothingItem[], h: WeatherHour): ClothingItem[] {
  const allowed = S.filter((l) => l.maxTempC >= h.temperatureC);
  const singles = [...allowed].sort((a, b) => b.minTempC - a.minTempC).map((l) => [l]);
  const options: ClothingItem[][] = [[], ...singles];
  if (allowed.length === 2) options.push(allowed);
  return options.find((W) => bound(top, W) <= h.temperatureC) ?? allowed;
}

function names(list: ClothingItem[]): string {
  return list.map(itemLabel).join(' a ');
}

/** Keep the order of S (sweater first). */
function inOrder(S: ClothingItem[], subset: Set<ClothingItem>): ClothingItem[] {
  return S.filter((l) => subset.has(l));
}

/** O10 – instructions per part of the day. */
function instructionsFor(c: Candidate, hours: WeatherHour[], rainHours: WeatherHour[], ctx: Ctx): string[] {
  const S = c.layers;
  const perHour = hours.map((h) => ({ h, worn: wornAt(c.top, S, h) }));
  const out: string[] = [];

  const all = inOrder(S, new Set(perHour.flatMap((p) => p.worn)));
  if (all.length === 0) {
    out.push(c.coverageFail ? 'Celý deň nos základný outfit.' : 'Celý deň vystačíš so základným outfitom.');
  } else if (ctx.tMax - ctx.tMin < LAYERING_SWING_C) {
    out.push(`Celý deň si obleč aj: ${names(all)}.`);
  } else {
    const parts: { part: DayPart; worn: ClothingItem[] }[] = [];
    for (const part of DAY_PARTS) {
      const inPart = perHour.filter((p) => dayPartOf(p.h.hour) === part);
      if (inPart.length > 0) parts.push({ part, worn: inOrder(S, new Set(inPart.flatMap((p) => p.worn))) });
    }
    const everWorn = new Set<ClothingItem>();
    parts.forEach(({ part, worn }, idx) => {
      const label = DAY_PART_LABEL[part];
      if (idx === 0) {
        out.push(worn.length > 0 ? `${label} si obleč aj: ${names(worn)}.` : `${label} vystačíš so základným outfitom.`);
      } else {
        const prev = parts[idx - 1].worn;
        const removed = prev.filter((l) => !worn.includes(l));
        const added = worn.filter((l) => !prev.includes(l));
        const again = added.filter((l) => everWorn.has(l));
        const fresh = added.filter((l) => !everWorn.has(l));
        if (removed.length > 0) out.push(`${label} môžeš odložiť: ${names(removed)}.`);
        if (again.length > 0) out.push(`${label} si znovu obleč: ${names(again)}.`);
        if (fresh.length > 0) out.push(`${label} si obleč aj: ${names(fresh)}.`);
        if (removed.length === 0 && added.length === 0 && worn.length > 0) {
          out.push(`${label} si nechaj: ${names(worn)}.`);
        }
      }
      worn.forEach((l) => everWorn.add(l));
    });
  }

  const rainLayer = S.find((l) => l.rainSuitable);
  if (ctx.rainRisk && rainLayer) {
    const hh = String(rainHours[0].hour).padStart(2, '0');
    out.push(`Okolo ${hh}:00 hrozí dážď – maj po ruke: ${itemLabel(rainLayer)}.`);
  }
  return out;
}

/** O11 – warnings shown together with the suggestion. */
function warningsFor(c: Candidate, ctx: Ctx): string[] {
  const t = Math.round(ctx.tMin);
  const w: string[] = [];
  if (c.coverageFail) {
    w.push(`Tvoje vrstvy nepokryjú najchladnejšiu časť dňa (${t} °C). Zváž pridať teplejšiu vrstvu.`);
  }
  if (ctx.rainRisk && !c.shoes.rainSuitable) w.push('Hrozí dážď a nemáš obuv vhodnú do dažďa.');
  if (ctx.rainRisk && !c.layers.some((l) => l.rainSuitable)) w.push('Hrozí dážď a nemáš nepremokavú vrchnú vrstvu.');
  if (c.bottom.minTempC > ctx.tMin) w.push(`Spodný diel nie je vhodný na najchladnejšiu časť dňa (${t} °C).`);
  if (c.shoes.minTempC > ctx.tMin) w.push(`Obuv nie je vhodná na najchladnejšiu časť dňa (${t} °C).`);
  return w;
}

function toSuggestion(c: Candidate, hours: WeatherHour[], rainHours: WeatherHour[], ctx: Ctx): OutfitSuggestion {
  return {
    topId: c.top.id,
    bottomId: c.bottom.id,
    shoesId: c.shoes.id,
    layerIds: c.layers.map((l) => l.id),
    instructions: instructionsFor(c, hours, rainHours, ctx),
    warnings: warningsFor(c, ctx),
    signature: c.signature,
  };
}
