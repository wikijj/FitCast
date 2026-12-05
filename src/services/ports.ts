/** Platform ports (DESIGN.md §5.2). Implementations live in src/platform; fakes in tests/support. */
export interface ImageStore {
  /** Copies the picked image into the app folder; returns the stored file name. */
  save(sourceUri: string, id: string): Promise<string>;
  /** Deleting a missing file is not an error. */
  remove(fileName: string): Promise<void>;
  uriFor(fileName: string): string;
}

export interface HttpResponse {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export type HttpGet = (url: string, signal: AbortSignal) => Promise<HttpResponse>;

export interface Clock {
  now(): number;
}

export type IdGen = () => string;
