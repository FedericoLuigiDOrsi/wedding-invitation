// GET /api/album: il link all'album condiviso, solo quando negli appunti di Airtable (App Config) è sbloccato.
import { TABLES, airtable, json } from '../_lib/airtable.js';

export async function onRequestGet({ env }) {
  const qs = new URLSearchParams({ filterByFormula: 'OR({Key}="album_unlocked",{Key}="album_url")' });
  const response = await airtable(env, `${TABLES.CONFIG}?${qs}`);
  if (!response.ok) return json({ unlocked: false });
  const config = Object.fromEntries((await response.json()).records.map(r => [r.fields.Key, r.fields.Value]));
  const unlocked = config.album_unlocked === 'true' && /^https:\/\//.test(config.album_url || '');
  return json({ unlocked, url: unlocked ? config.album_url : null }, 200, 'public, max-age=60');
}
