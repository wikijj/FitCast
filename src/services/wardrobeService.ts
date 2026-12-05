import type { Db } from '../db/db';
import type { Category, ClothingDraft, ClothingItem } from '../domain/types';
import { createWardrobeRepo } from '../repos/wardrobeRepo';
import type { Clock, IdGen, ImageStore } from './ports';

export function createWardrobeService(deps: { db: Db; images: ImageStore; clock: Clock; newId: IdGen }) {
  const repo = createWardrobeRepo(deps.db);
  return {
    /** W3 */
    list(category?: Category): Promise<ClothingItem[]> {
      return repo.list(category);
    },

    /** W1 – copy the photo first, then insert; on insert failure remove the copy. */
    async add(draft: ClothingDraft, sourceUri: string): Promise<ClothingItem> {
      const id = deps.newId();
      const imageFile = await deps.images.save(sourceUri, id);
      const item: ClothingItem = {
        id,
        imageFile,
        category: draft.category,
        name: draft.name,
        minTempC: draft.minTempC,
        maxTempC: draft.maxTempC,
        rainSuitable: draft.rainSuitable,
        layerType: draft.category === 'outer_layer' ? draft.layerType : null,
        createdAt: deps.clock.now(),
      };
      try {
        await repo.insert(item);
      } catch (e) {
        await deps.images.remove(imageFile).catch(() => undefined);
        throw e;
      }
      return item;
    },

    /** W2 – delete the row, then the file; file errors are ignored. */
    async remove(id: string): Promise<void> {
      const existing = await repo.get(id);
      if (!existing) return;
      await repo.delete(id);
      await deps.images.remove(existing.imageFile).catch(() => undefined);
    },

    imageUri(item: ClothingItem): string {
      return deps.images.uriFor(item.imageFile);
    },
  };
}

export type WardrobeService = ReturnType<typeof createWardrobeService>;
