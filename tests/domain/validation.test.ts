import { describe, expect, it } from 'vitest';
import { MSG, parseTemp, validateDraft, type DraftInput } from '../../src/domain/validation';

const valid: DraftInput = {
  photoUri: 'file:///picked.jpg',
  category: 'top',
  layerType: null,
  minTemp: '15',
  maxTemp: '30',
  rainSuitable: false,
  name: '  Biele tričko ',
};

describe('V3 parseTemp (A3.1)', () => {
  it.each([
    ['-5', -5],
    [' 12 ', 12],
    ['45', 45],
    ['-30', -30],
    ['0', 0],
    ['-0', 0],
  ])('accepts %j', (raw, expected) => {
    expect(parseTemp(raw)).toBe(expected);
  });
  it.each(['46', '-31', '5.5', 'abc', '', '--3', '1e1', '+5'])('rejects %j', (raw) => {
    expect(parseTemp(raw)).toBeNull();
  });
});

describe('validateDraft (A1.2, A3.2)', () => {
  it('valid draft has no errors and is trimmed', () => {
    const r = validateDraft(valid);
    expect(r.errors).toEqual({});
    expect(r.draft).toEqual({
      category: 'top',
      layerType: null,
      minTempC: 15,
      maxTempC: 30,
      rainSuitable: false,
      name: 'Biele tričko',
    });
  });
  it('V1 missing photo', () => {
    expect(validateDraft({ ...valid, photoUri: null }).errors.photo).toBe(MSG.photo);
  });
  it('V2 missing category', () => {
    const r = validateDraft({ ...valid, category: null });
    expect(r.errors.category).toBe(MSG.category);
    expect(r.draft).toBeNull();
  });
  it('V4 min > max', () => {
    const r = validateDraft({ ...valid, minTemp: '20', maxTemp: '10' });
    expect(r.errors.minTemp).toBe('Teplota od nemôže byť vyššia ako teplota do.');
    expect(r.draft).toBeNull();
  });
  it('V4 min == max is allowed', () => {
    expect(validateDraft({ ...valid, minTemp: '10', maxTemp: '10' }).draft).not.toBeNull();
  });
  it('V6 outer layer needs a layer type', () => {
    expect(validateDraft({ ...valid, category: 'outer_layer' }).errors.layerType).toBe(MSG.layerType);
    const ok = validateDraft({ ...valid, category: 'outer_layer', layerType: 'jacket' });
    expect(ok.draft?.layerType).toBe('jacket');
  });
  it('V6 layer type is dropped for other categories', () => {
    expect(validateDraft({ ...valid, layerType: 'coat' }).draft?.layerType).toBeNull();
  });
  it('V7 name: empty → null, 40 chars ok, 41 rejected', () => {
    expect(validateDraft({ ...valid, name: '   ' }).draft?.name).toBeNull();
    expect(validateDraft({ ...valid, name: 'x'.repeat(40) }).draft?.name).toHaveLength(40);
    expect(validateDraft({ ...valid, name: 'x'.repeat(41) }).errors.name).toBe(MSG.name);
  });
  it('V5 rain flag is kept', () => {
    expect(validateDraft({ ...valid, rainSuitable: true }).draft?.rainSuitable).toBe(true);
  });
});
