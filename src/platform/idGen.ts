import type { IdGen } from '../services/ports';

/** D11 – time-based prefix plus 8 random base36 characters. */
export const newId: IdGen = () => {
  let rnd = '';
  while (rnd.length < 8) rnd += Math.random().toString(36).slice(2);
  return `${Date.now().toString(36)}-${rnd.slice(0, 8)}`;
};
