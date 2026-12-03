import { Directory, File, Paths } from 'expo-file-system';
import type { ImageStore } from '../services/ports';

const FOLDER = 'wardrobe';

/** D10 – photos live in <document>/wardrobe/<id>.jpg; the DB keeps only the file name. */
export function createExpoImageStore(): ImageStore {
  const dir = () => new Directory(Paths.document, FOLDER);
  return {
    async save(sourceUri, id) {
      const d = dir();
      if (!d.exists) d.create({ intermediates: true, idempotent: true });
      const target = new File(d, `${id}.jpg`);
      if (target.exists) target.delete();
      await new File(sourceUri).copy(target);
      return target.name;
    },
    async remove(fileName) {
      const f = new File(dir(), fileName);
      if (f.exists) f.delete();
    },
    uriFor(fileName) {
      return new File(dir(), fileName).uri;
    },
  };
}
