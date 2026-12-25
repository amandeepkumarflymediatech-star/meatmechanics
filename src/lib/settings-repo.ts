import fs from 'node:fs/promises';
import path from 'node:path';
import type { RowDataPacket } from 'mysql2/promise';
import { getDbPool, isDatabaseConfigured } from './db';

export interface GlobalScriptsSettings {
  globalHeadScripts: string;
  globalFooterScripts: string;
}

const SETTINGS_FILE = path.join(process.cwd(), 'src', 'data', 'site-settings.json');
const CACHE_TTL_MS = 60_000;
let cachedScripts: { value: GlobalScriptsSettings; expiresAt: number } | null = null;

async function readFallbackSettings(): Promise<GlobalScriptsSettings> {
  try {
    const raw = await fs.readFile(SETTINGS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<GlobalScriptsSettings>;
    return {
      globalHeadScripts: parsed.globalHeadScripts || '',
      globalFooterScripts: parsed.globalFooterScripts || ''
    };
  } catch {
    return { globalHeadScripts: '', globalFooterScripts: '' };
  }
}

export async function getGlobalScripts(): Promise<GlobalScriptsSettings> {
  const now = Date.now();
  if (cachedScripts && now < cachedScripts.expiresAt) {
    return cachedScripts.value;
  }

  const fallback = await readFallbackSettings();
  let resolved = fallback;

  if (isDatabaseConfigured()) {
    try {
      const pool = getDbPool();
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT setting_key, setting_value FROM site_settings WHERE setting_key IN ('global_head_scripts', 'global_footer_scripts')`
      );
      if (rows.length > 0) {
        const map = new Map(rows.map((r) => [String(r.setting_key), String(r.setting_value)]));
        resolved = {
          globalHeadScripts: map.has('global_head_scripts')
            ? map.get('global_head_scripts')!
            : fallback.globalHeadScripts,
          globalFooterScripts: map.has('global_footer_scripts')
            ? map.get('global_footer_scripts')!
            : fallback.globalFooterScripts
        };
      }
    } catch (err) {
      console.warn('[settings-repo] Falling back to site-settings.json:', err);
    }
  }

  cachedScripts = { value: resolved, expiresAt: now + CACHE_TTL_MS };
  return resolved;
}

export async function saveGlobalScripts(settings: GlobalScriptsSettings): Promise<void> {
  cachedScripts = null;
  if (isDatabaseConfigured()) {
    const pool = getDbPool();
    await pool.execute(
      `INSERT INTO site_settings (setting_key, setting_value)
       VALUES ('global_head_scripts', ?), ('global_footer_scripts', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [settings.globalHeadScripts, settings.globalFooterScripts]
    );
  }

  // Keep JSON fallback synchronized as well
  await fs.mkdir(path.dirname(SETTINGS_FILE), { recursive: true });
  await fs.writeFile(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf8');
}
