import { describe, expect, it } from 'vitest';
import type { ClothingDraft } from '../../src/domain/types';
import { createWardrobeService } from '../../src/services/wardrobeService';
import { FakeClock, FakeImageStore, sequentialIds } from '../support/fakes';
import { freshDb } from '../support/sqljsDb';

const top: ClothingDraft = { category: 'top', name: null, minTempC: 15, maxTempC: 30, rainSuitable: false, layerType: null };
const shoes: ClothingDraft = { ...top, category: 'shoes', minTempC: 0 };

async function setup() {
  const db = await freshDb();
  const images = new FakeImageStore();
  const clock = new FakeClock();
  const newId = sequentialIds();
  const make = () => createWardrobeService({ db, images, clock, newId });
  return { db, images, clock, make, svc: make() };
}

describe('wardrobeService', () => {
  it('A1.3 added item is visible from a new service instance on the same DB', async () => {
    const { svc, make, images } = await setup();
    const added = await svc.add(top, 'file:///picked.jpg');
    expect(images.saved).toEqual(['id1.jpg']);
    const again = make();
    expect(await again.list()).toEqual([added]);
    expect(again.imageUri(added)).toBe('file:///doc/wardrobe/id1.jpg');
  });

  it('A4.1 list(category) filters and sorts newest first', async () => {
    const { svc, clock } = await setup();
    await svc.add(top, 'a');
    clock.advance(1000);
    await svc.add(shoes, 'b');
    clock.advance(1000);
    await svc.add(shoes, 'c');
    expect((await svc.list('shoes')).map((i) => i.id)).toEqual(['id3', 'id2']);
    expect((await svc.list()).map((i) => i.id)).toEqual(['id3', 'id2', 'id1']);
  });

  it('W1 copy failure → no row', async () => {
    const { svc, images } = await setup();
    images.failSave = true;
    await expect(svc.add(top, 'a')).rejects.toThrow('copy failed');
    expect(await svc.list()).toEqual([]);
  });

  it('W1 insert failure → copied photo is removed', async () => {
    const { svc, images } = await setup();
    // invalid for the DB CHECK constraint, simulates a failing INSERT
    await expect(svc.add({ ...top, minTempC: 40, maxTempC: 10 }, 'a')).rejects.toThrow();
    expect(images.saved).toEqual(['id1.jpg']);
    expect(images.removed).toEqual(['id1.jpg']);
    expect(await svc.list()).toEqual([]);
  });

  it('A5.1 remove deletes the row and the photo', async () => {
    const { svc, images } = await setup();
    const a = await svc.add(top, 'a');
    await svc.remove(a.id);
    expect(await svc.list()).toEqual([]);
    expect(images.removed).toEqual(['id1.jpg']);
  });

  it('W2 photo delete failure does not bring the row back', async () => {
    const { svc, images } = await setup();
    const a = await svc.add(top, 'a');
    images.failRemove = true;
    await expect(svc.remove(a.id)).resolves.toBeUndefined();
    expect(await svc.list()).toEqual([]);
  });

  it('layerType is forced to null outside outer_layer', async () => {
    const { svc } = await setup();
    const a = await svc.add({ ...top, layerType: 'coat' }, 'a');
    expect(a.layerType).toBeNull();
  });
});
