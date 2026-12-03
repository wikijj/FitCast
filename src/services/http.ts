import { NETWORK_TIMEOUT_MS } from '../config';
import type { HttpGet, HttpResponse } from './ports';

/** D14 – GET with a timeout. Throws on network error or timeout. */
export async function getWithTimeout(http: HttpGet, url: string, timeoutMs = NETWORK_TIMEOUT_MS): Promise<HttpResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await http(url, controller.signal);
  } finally {
    clearTimeout(timer);
  }
}
