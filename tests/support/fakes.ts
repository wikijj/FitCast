import type { HttpGet, HttpResponse, ImageStore } from '../../src/services/ports';

export class FakeImageStore implements ImageStore {
  saved: string[] = [];
  removed: string[] = [];
  failSave = false;
  failRemove = false;
  async save(_sourceUri: string, id: string) {
    if (this.failSave) throw new Error('copy failed');
    const name = `${id}.jpg`;
    this.saved.push(name);
    return name;
  }
  async remove(fileName: string) {
    if (this.failRemove) throw new Error('delete failed');
    this.removed.push(fileName);
  }
  uriFor(fileName: string) {
    return `file:///doc/wardrobe/${fileName}`;
  }
}

export class FakeClock {
  constructor(public t = 1_700_000_000_000) {}
  now = () => this.t;
  advance(ms: number) {
    this.t += ms;
  }
}

export function sequentialIds(prefix = 'id') {
  let n = 0;
  return () => `${prefix}${++n}`;
}

/** HttpGet returning a fixed JSON body and recording requested URLs. */
export function jsonHttp(body: unknown, status = 200): HttpGet & { urls: string[] } {
  const urls: string[] = [];
  const fn = async (url: string): Promise<HttpResponse> => {
    urls.push(url);
    return { ok: status >= 200 && status < 300, status, json: async () => body };
  };
  return Object.assign(fn, { urls });
}

export const failingHttp: HttpGet = async () => {
  throw new TypeError('Network request failed');
};
