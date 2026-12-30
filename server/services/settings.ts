import { db, parseJson } from '../auth';
import { DEFAULT_SETTINGS, mergeSettings, type ShopSettings } from '../../shared/settings';

let cache: { data: ShopSettings; at: number } | null = null;
const TTL = 5000;

export async function getSettings(): Promise<ShopSettings> {
  if (cache && Date.now() - cache.at < TTL) return cache.data;
  const rows = await db.setting.findMany();
  const stored: Record<string, unknown> = {};
  for (const r of rows) stored[r.key] = parseJson<unknown>(r.value, null);
  const data = mergeSettings(stored);
  cache = { data, at: Date.now() };
  return data;
}

export async function updateSetting(key: string, value: unknown): Promise<void> {
  if (!(key in DEFAULT_SETTINGS)) throw new Error(`Paramètre inconnu : ${key}`);
  await db.setting.upsert({
    where: { key },
    update: { value: JSON.stringify(value) },
    create: { key, value: JSON.stringify(value) },
  });
  cache = null;
}

export function invalidateSettings() {
  cache = null;
}

/** Paramètres publics (aucun secret n'est stocké ici). */
export async function getPublicSettings(): Promise<ShopSettings> {
  return getSettings();
}
