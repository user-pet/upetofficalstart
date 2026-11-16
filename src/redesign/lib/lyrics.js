export const lyricId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

export const formatLyricTime = (seconds, precise = false) => {
  const safe = Math.max(0, Number(seconds) || 0);
  const fraction = precise ? `.${String(Math.floor((safe % 1) * 100)).padStart(2, '0')}` : '';
  return `${Math.floor(safe / 60)}:${String(Math.floor(safe % 60)).padStart(2, '0')}${fraction}`;
};

export const parseLyricTime = (value) => {
  const raw = String(value || '').trim();
  if (/^\d+(?:\.\d+)?$/.test(raw)) return Number(raw);
  const match = raw.match(/^(\d+):([0-5]?\d(?:\.\d+)?)$/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

export const latestStartedLyricIndex = (lines, currentTime) => (lines || []).reduce((found, line, index) => line.synced !== false && Number(line.time) <= currentTime && (found < 0 || Number(line.time) >= Number(lines[found].time)) ? index : found, -1);

export const activeLyricIndex = (lines, currentTime) => {
  const index = latestStartedLyricIndex(lines, currentTime);
  if (index < 0) return -1;
  const end = lines[index].endTime;
  return end !== null && end !== undefined && Number.isFinite(Number(end)) && currentTime >= Number(end) ? -1 : index;
};

export const nextLyricIndex = (lines, currentTime) => (lines || []).findIndex((line) => line.synced !== false && Number(line.time) > currentTime);

export const waitingForLyric = (lines, currentTime) => activeLyricIndex(lines, currentTime) < 0 && nextLyricIndex(lines, currentTime) >= 0;

export const parseLyricText = (value, createId = lyricId) => String(value || '').split(/\r?\n/).flatMap((raw) => {
  const text = raw.replace(/^(?:\[(?:\d{1,3}:\d{2}(?:[.:]\d{1,3})?)\])+\s*/, '').trim();
  if (!text || /^\[(ar|al|ti|by|offset):/i.test(raw.trim())) return [];
  const stamps = [...raw.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
  if (!stamps.length) return [{ id: createId(), time: 0, synced: false, text }];
  return stamps.map((stamp) => ({
    id: createId(),
    time: Number(stamp[1]) * 60 + Number(stamp[2]) + (stamp[3] ? Number(`0.${stamp[3]}`) : 0),
    synced: true,
    text,
  }));
});

export const withAutomaticLyricEnds = (lines = []) => lines.map((line, index) => {
  if (!line.synced || (line.endTime !== null && line.endTime !== undefined)) return { ...line };
  const next = lines.slice(index + 1).find((candidate) => candidate.synced && Number(candidate.time) > Number(line.time));
  return { ...line, endTime: next ? Number(next.time) : null };
});

export const exportLyricsLrc = (lines = []) => lines.map((line) => {
  const text = String(line.text || '').replace(/[\r\n]+/g, ' ').trim();
  return line.synced ? `[${formatLyricTime(line.time, true)}]${text}` : text;
}).filter(Boolean).join('\n');

// Moves every synced line by the same amount (seconds), never before 0:00.
export const shiftLyrics = (lines = [], seconds = 0) => lines.map((line) => {
  if (line.synced === false) return line;
  const time = Math.max(0, Math.round((Number(line.time || 0) + seconds) * 100) / 100);
  const endTime = line.endTime === null || line.endTime === undefined ? line.endTime : Math.max(time + 0.01, Math.round((Number(line.endTime) + seconds) * 100) / 100);
  return { ...line, time, endTime };
});

// Searches LRCLIB, a free, open lyrics database, for synced or plain lyrics.
export async function searchLyrics({ title = '', artist = '' }, { signal } = {}) {
  const params = new URLSearchParams();
  if (title.trim()) params.set('track_name', title.trim());
  if (artist.trim()) params.set('artist_name', artist.trim());
  if (!params.toString()) return [];
  const response = await fetch(`https://lrclib.net/api/search?${params}`, { signal, headers: { Accept: 'application/json' } });
  if (response.status === 429) throw new Error('The lyrics search is busy. Try again in a minute.');
  if (!response.ok) throw new Error('The lyrics search did not answer. Try again in a minute.');
  const rows = await response.json();
  return (Array.isArray(rows) ? rows : []).filter((row) => !row.instrumental && (row.syncedLyrics || row.plainLyrics)).slice(0, 12).map((row) => ({
    id: String(row.id),
    title: String(row.trackName || ''),
    artist: String(row.artistName || ''),
    album: row.albumName && row.albumName !== 'null' ? String(row.albumName) : '',
    duration: Number(row.duration) || 0,
    synced: Boolean(row.syncedLyrics),
    text: String(row.syncedLyrics || row.plainLyrics || ''),
  }));
}
