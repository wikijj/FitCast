import type { HttpGet } from '../services/ports';

export const fetchHttp: HttpGet = (url, signal) => fetch(url, { signal });
