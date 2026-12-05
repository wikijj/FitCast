import type { Db } from '../db/db';
import type { Category, ClothingItem, LayerType } from '../domain/types';

interface Row {
  id: string;
  image_file: string;
  category: Category;
  name: string | null;
  min_temp_c: number;
  max_temp_c: number;
  rain_suitable: number;
  layer_type: LayerType | null;
  created_at: number;
}

function toItem(r: Row): ClothingItem {
  return {
    id: r.id,
    imageFile: r.image_file,
    category: r.category,
    name: r.name,
    minTempC: r.min_temp_c,
    maxTempC: r.max_temp_c,
    rainSuitable: r.rain_suitable === 1,
    layerType: r.layer_type,
    createdAt: r.created_at,
  };
}

export function createWardrobeRepo(db: Db) {
  return {
    async insert(i: ClothingItem): Promise<void> {
      await db.run(
        `INSERT INTO clothing_items
           (id, image_file, category, name, min_temp_c, max_temp_c, rain_suitable, layer_type, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [i.id, i.imageFile, i.category, i.name, i.minTempC, i.maxTempC, i.rainSuitable ? 1 : 0, i.layerType, i.createdAt],
      );
    },
    async list(category?: Category): Promise<ClothingItem[]> {
      const rows = category
        ? await db.all<Row>('SELECT * FROM clothing_items WHERE category = ? ORDER BY created_at DESC, id', [category])
        : await db.all<Row>('SELECT * FROM clothing_items ORDER BY created_at DESC, id');
      return rows.map(toItem);
    },
    async get(id: string): Promise<ClothingItem | null> {
      const r = await db.first<Row>('SELECT * FROM clothing_items WHERE id = ?', [id]);
      return r ? toItem(r) : null;
    },
    async delete(id: string): Promise<boolean> {
      const r = await db.run('DELETE FROM clothing_items WHERE id = ?', [id]);
      return r.changes > 0;
    },
  };
}

export type WardrobeRepo = ReturnType<typeof createWardrobeRepo>;
