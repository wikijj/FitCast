import { describe, expect, it } from 'vitest';
import { generateOutfit } from '../../src/domain/outfitEngine';
import type { Category, ClothingItem, LayerType, OutfitResult, WeatherHour } from '../../src/domain/types';

let seq = 0;
function item(
  id: string,
  category: Category,
  minTempC: number,
  maxTempC: number,
  extra: Partial<Pick<ClothingItem, 'rainSuitable' | 'name'>> & { layer?: LayerType } = {},
): ClothingItem {
  return {
    id,
    imageFile: `${id}.jpg`,
    category,
    name: extra.name ?? null,
    minTempC,
    maxTempC,
    rainSuitable: extra.rainSuitable ?? false,
    layerType: category === 'outer_layer' ? (extra.layer ?? 'jacket') : null,
    createdAt: 1000 + seq++,
  };
}

function hours(spec: [hour: number, temp: number, rain?: number][]): WeatherHour[] {
  return spec.map(([hour, temp, rain = 0]) => ({
    time: `2026-12-03T${String(hour).padStart(2, '0')}:00`,
    hour,
    temperatureC: temp,
    precipitationProbability: rain,
    weatherCode: rain >= 50 ? 61 : 3,
  }));
}

function ok(r: OutfitResult) {
  if (r.kind !== 'ok') throw new Error(`expected ok, got ${JSON.stringify(r)}`);
  return r;
}

const tshirt = item('tshirt', 'top', 15, 30);
const sweater = item('sweater', 'outer_layer', 8, 18, { layer: 'sweater' });
const jacket = item('jacket', 'outer_layer', 5, 15, { layer: 'jacket' });
const jeans = item('jeans', 'bottom', 0, 25);
const sneakers = item('sneakers', 'shoes', 5, 30);

// §7.4 example day
const exampleDay = hours([
  [8, 7],
  [10, 10],
  [13, 21],
  [16, 19],
  [19, 13],
  [22, 10],
]);

describe('OutfitEngine', () => {
  it('O-T1 stable 20 °C → top + bottom + shoes, no layers, no warnings (A8.1)', () => {
    const r = ok(generateOutfit([tshirt, sweater, jacket, jeans, sneakers], hours([[9, 20], [12, 20], [18, 20]])));
    expect(r.suggestion).toMatchObject({ topId: 'tshirt', bottomId: 'jeans', shoesId: 'sneakers', layerIds: [] });
    expect(r.suggestion.warnings).toEqual([]);
    expect(r.suggestion.instructions).toEqual(['Celý deň vystačíš so základným outfitom.']);
  });

  it('O-T7 example from DESIGN §7.4 (A8.2, A11.1, A11.2)', () => {
    const r = ok(generateOutfit([tshirt, sweater, jacket, jeans, sneakers], exampleDay));
    expect(r.suggestion.layerIds).toEqual(['jacket']);
    expect(r.suggestion.instructions).toEqual([
      'Ráno si obleč aj: Bunda.',
      'Popoludní môžeš odložiť: Bunda.',
      'Večer si znovu obleč: Bunda.',
    ]);
    expect(r.suggestion.warnings).toEqual([]);
  });

  it('O-T7b colder morning needs sweater and jacket together (combo bonus)', () => {
    const r = ok(generateOutfit([tshirt, sweater, jacket, jeans, sneakers], hours([[8, 3], [13, 21], [19, 12]])));
    expect(r.suggestion.layerIds).toEqual(['sweater', 'jacket']);
    expect(r.suggestion.instructions[0]).toBe('Ráno si obleč aj: Sveter a Bunda.');
    expect(r.suggestion.instructions[1]).toBe('Popoludní môžeš odložiť: Sveter a Bunda.');
    expect(r.suggestion.warnings).toEqual(['Obuv nie je vhodná na najchladnejšiu časť dňa (3 °C).']);
  });

  it('O-T8 rain in the afternoon picks rain-suitable jacket and shoes (A8.3)', () => {
    const rainJacket = item('rainJacket', 'outer_layer', 5, 20, { layer: 'jacket', rainSuitable: true, name: 'Pršiplášť' });
    const boots = item('boots', 'shoes', 0, 25, { rainSuitable: true });
    const day = hours([[9, 16], [14, 19, 70], [18, 16]]);
    const r = ok(generateOutfit([tshirt, jacket, rainJacket, jeans, sneakers, boots], day));
    expect(r.suggestion.shoesId).toBe('boots');
    expect(r.suggestion.layerIds).toEqual(['rainJacket']);
    expect(r.suggestion.warnings).toEqual([]);
    expect(r.suggestion.instructions).toContain('Okolo 14:00 hrozí dážď – maj po ruke: Pršiplášť.');
  });

  it('O-T9 rain without rain-suitable clothes → both warnings, outfit still shown', () => {
    const r = ok(generateOutfit([tshirt, jeans, sneakers], hours([[10, 20], [15, 22, 80]])));
    expect(r.suggestion.warnings).toEqual([
      'Hrozí dážď a nemáš obuv vhodnú do dažďa.',
      'Hrozí dážď a nemáš nepremokavú vrchnú vrstvu.',
    ]);
  });

  it('O-T10 two equally good tops → alternative differs, third equals first (A9.1)', () => {
    const polo = item('polo', 'top', 15, 30);
    const items = [tshirt, polo, jeans, sneakers];
    const day = hours([[10, 20], [15, 22]]);
    const first = ok(generateOutfit(items, day, 0));
    expect(first.total).toBe(2);
    const second = ok(generateOutfit(items, day, first.index + 1));
    const third = ok(generateOutfit(items, day, second.index + 1));
    expect(second.suggestion.signature).not.toBe(first.suggestion.signature);
    expect(third.suggestion.signature).toBe(first.suggestion.signature);
  });

  it('O-T10b a worse combination is not offered as an alternative', () => {
    const sandals = item('sandals', 'shoes', 18, 35);
    const r = ok(generateOutfit([tshirt, jeans, sneakers, sandals], hours([[9, 12], [14, 22]]), 0));
    // sandals have a cold gap at 12 °C (coldGaps 1) while sneakers have none → only one suitable outfit
    expect(r.total).toBe(1);
    expect(r.suggestion.shoesId).toBe('sneakers');
  });

  it('O-T11 single combination → total 1 (A9.2)', () => {
    const r = ok(generateOutfit([tshirt, jeans, sneakers], hours([[12, 20]])));
    expect(r.total).toBe(1);
    expect(ok(generateOutfit([tshirt, jeans, sneakers], hours([[12, 20]]), 1)).suggestion.signature).toBe(
      r.suggestion.signature,
    );
  });

  it('O-T12 missing shoes → missing, no outfit (A10.1, O1)', () => {
    expect(generateOutfit([tshirt, jeans], exampleDay)).toEqual({
      kind: 'missing',
      messages: ['Na outfit ti chýba: obuv.'],
    });
    expect(generateOutfit([], exampleDay)).toEqual({
      kind: 'missing',
      messages: ['Na outfit ti chýba: vrchný diel, spodný diel, obuv.'],
    });
  });

  it('O-T13 nothing fits Tmax → missing with temperature (O2)', () => {
    const summerTop = item('summer', 'top', 25, 35);
    expect(generateOutfit([summerTop, jeans, sneakers], hours([[9, 6], [14, 10]]))).toEqual({
      kind: 'missing',
      messages: ['Nemáš vrchný diel vhodný na 10 °C.'],
    });
  });

  it('O-T16 big swing but no layer needed → single all-day instruction', () => {
    const r = ok(generateOutfit([tshirt, jeans, sneakers], hours([[8, 16], [13, 24], [20, 22]])));
    expect(r.suggestion.layerIds).toEqual([]);
    expect(r.suggestion.instructions).toEqual(['Celý deň vystačíš so základným outfitom.']);
  });

  it('O-T17 no layers in cold weather → neutral instruction plus coverage warning', () => {
    const r = ok(generateOutfit([tshirt, jeans, sneakers], hours([[8, 6], [13, 20]])));
    expect(r.suggestion.instructions).toEqual(['Celý deň nos základný outfit.']);
    expect(r.suggestion.warnings[0]).toContain('nepokryjú najchladnejšiu časť dňa (6 °C)');
  });

  it('O-T14 small swing with sweater needed → one all-day instruction (A11.2)', () => {
    const r = ok(generateOutfit([tshirt, sweater, jeans, sneakers], hours([[9, 12], [13, 16], [19, 13]])));
    expect(r.suggestion.layerIds).toEqual(['sweater']);
    expect(r.suggestion.instructions).toEqual(['Celý deň si obleč aj: Sveter.']);
  });

  it('O-T15 layers cannot cover the coldest hour → warning, suggestion kept (A11.3)', () => {
    const r = ok(generateOutfit([tshirt, sweater, jeans, sneakers], hours([[7, 2], [14, 16]])));
    expect(r.suggestion.layerIds).toEqual(['sweater']);
    expect(r.suggestion.warnings).toContain(
      'Tvoje vrstvy nepokryjú najchladnejšiu časť dňa (2 °C). Zváž pridať teplejšiu vrstvu.',
    );
  });

  it('O-T18 layer whose upper limit is below Tmin is never suggested (O4, A8.2)', () => {
    const coat = item('coat', 'outer_layer', -20, 0, { layer: 'coat' });
    const r = ok(generateOutfit([tshirt, coat, jeans, sneakers], hours([[8, 10], [13, 20]])));
    expect(r.suggestion.layerIds).toEqual([]);
    expect(r.suggestion.instructions).toEqual(['Celý deň nos základný outfit.']);
    expect(r.suggestion.warnings[0]).toContain('nepokryjú najchladnejšiu časť dňa (10 °C)');
  });

  it('O-T19 rain does not force a layer into the hourly plan (O7, A8.3)', () => {
    const rainJacket = item('rainJacket', 'outer_layer', 5, 20, { layer: 'jacket', rainSuitable: true, name: 'Pršiplášť' });
    const r = ok(generateOutfit([tshirt, rainJacket, jeans, sneakers], hours([[10, 16], [14, 17, 70], [18, 16]])));
    expect(r.suggestion.layerIds).toContain('rainJacket');
    expect(r.suggestion.instructions).toEqual([
      'Celý deň vystačíš so základným outfitom.',
      'Okolo 14:00 hrozí dážď – maj po ruke: Pršiplášť.',
    ]);
  });

  it('O-T20 RAIN_PROBABILITY_PCT boundary: 50 % is rain, 49 % is not (§7.1)', () => {
    const items = [tshirt, jeans, sneakers];
    const at50 = ok(generateOutfit(items, hours([[10, 20], [15, 22, 50]])));
    expect(at50.suggestion.warnings).toContain('Hrozí dážď a nemáš obuv vhodnú do dažďa.');
    const at49 = ok(generateOutfit(items, hours([[10, 20], [15, 22, 49]])));
    expect(at49.suggestion.warnings).toEqual([]);
  });

  it('O-T21 LAYERING_SWING_C boundary: 6 °C → per part of day, 5 °C → one all-day instruction (§7.1, O10)', () => {
    const items = [tshirt, sweater, jeans, sneakers];
    const swing6 = ok(generateOutfit(items, hours([[9, 12], [14, 18]])));
    expect(swing6.suggestion.instructions).toEqual(['Ráno si obleč aj: Sveter.', 'Popoludní môžeš odložiť: Sveter.']);
    const swing5 = ok(generateOutfit(items, hours([[9, 13], [14, 18]])));
    expect(swing5.suggestion.instructions).toEqual(['Celý deň si obleč aj: Sveter.']);
  });

  it('O-T22 COMBO_BONUS_C boundary: sweater + jacket cover 2 °C, not 1 °C (§7.1, O5)', () => {
    const items = [tshirt, sweater, jacket, jeans, sneakers];
    const at2 = ok(generateOutfit(items, hours([[8, 2], [13, 18]])));
    expect(at2.suggestion.layerIds).toEqual(['sweater', 'jacket']);
    expect(at2.suggestion.warnings.some((w) => w.includes('nepokryjú'))).toBe(false);
    const at1 = ok(generateOutfit(items, hours([[8, 1], [13, 18]])));
    expect(at1.suggestion.warnings).toContain(
      'Tvoje vrstvy nepokryjú najchladnejšiu časť dňa (1 °C). Zváž pridať teplejšiu vrstvu.',
    );
  });

  it('O-T23 MAX_CANDIDATES_PER_CATEGORY: 10 equal tops → at most 8 suggestions (§7.1, O3)', () => {
    const tops = Array.from({ length: 10 }, (_, i) => item(`top${i}`, 'top', 15, 30));
    const r = ok(generateOutfit([...tops, jeans, sneakers], hours([[12, 20]])));
    expect(r.total).toBe(8);
  });

  it('P4 empty hours → no_weather (A10.2)', () => {
    expect(generateOutfit([tshirt, jeans, sneakers], [])).toEqual({ kind: 'no_weather' });
  });

  it('O12 never returns ids that are not in the input', () => {
    const items = [tshirt, sweater, jacket, jeans, sneakers];
    const r = ok(generateOutfit(items, exampleDay));
    const ids = new Set(items.map((i) => i.id));
    for (const id of r.suggestion.signature.split('|')) expect(ids.has(id)).toBe(true);
  });
});
