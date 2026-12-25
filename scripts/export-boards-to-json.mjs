#!/usr/bin/env node
/**
 * One-off helper to export geo-tagged 2026 notes from a lemon-boards API into
 * static `public/data/overview-2026.json` conforming to `@lemon/globus-contracts` (`GlobusDataset`).
 *
 * Usage:
 *   BOARDS_API_URL=http://192.168.1.100:3060/api BOARD_SLUG=lemon-space YEAR=2026 node scripts/export-boards-to-json.mjs
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiUrl = (process.env.BOARDS_API_URL || 'http://192.168.1.100:3060/api').replace(/\/$/, '');
const boardSlug = process.env.BOARD_SLUG || 'lemon-space';
const year = Number(process.env.YEAR || 2026);
const outPath = path.resolve(__dirname, '..', 'public', 'data', `overview-${year}.json`);

const res = await fetch(`${apiUrl}/boards/${encodeURIComponent(boardSlug)}/notes?limit=500&sort=chronological`);
if (!res.ok) {
  throw new Error(`Failed to fetch notes from ${apiUrl}: HTTP ${res.status}`);
}
const notes = await res.json();
const entries = (Array.isArray(notes) ? notes : [])
  .filter((n) => n?.geo && Number.isFinite(n.geo.lat) && Number.isFinite(n.geo.lon))
  .filter((n) => !year || String(n.dateKey || n.createdAt || '').startsWith(String(year)))
  .map((n) => {
    const img = Array.isArray(n.media) ? n.media.find((m) => m.kind === 'IMAGE') : null;
    const imageUrl = img ? (img.thumbnailUrl || img.url) : null;
    return {
      id: String(n.id),
      lat: Number(n.geo.lat),
      lon: Number(n.geo.lon),
      placeLabel: n.geo.label || undefined,
      country: n.geo.country || null,
      title: n.title || String(n.content || '').split('\n')[0]?.slice(0, 84) || n.actorName || 'Заметка',
      snippet: String(n.content || '').replace(/\s+/g, ' ').trim().slice(0, 220),
      emoji: n.moodEmoji || '📍',
      category: n.style || 'Заметка',
      imageUrl,
      pinIconUrl: imageUrl,
      actorName: n.actorName || 'Автор',
      dateKey: n.dateKey || null,
      time: n.time || null,
      tags: Array.isArray(n.tags) ? n.tags : [],
      linkedIds: Array.isArray(n.linkedNoteIds) ? n.linkedNoteIds : [],
      url: n.linkUrl || null,
    };
  });

const dataset = {
  version: '1.0',
  id: `overview-${year}`,
  title: `Хроника ${year} на глобусе`,
  subtitle: `Экспорт из доски ${boardSlug} (${entries.length} меток)`,
  year,
  defaultTheme: 'realistic',
  defaultArcsMode: 'route',
  entries,
};

writeFileSync(outPath, `${JSON.stringify(dataset, null, 2)}\n`, 'utf8');
console.log(`Wrote ${entries.length} entries to ${outPath}`);
