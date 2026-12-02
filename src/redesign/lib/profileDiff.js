// Lists the settings that differ between the saved profile and the draft.
// Arrays (links, lyric lines, badges) count as one setting each.
const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

export function changedPaths(saved, draft, prefix = '', out = []) {
  if (Object.is(saved, draft)) return out;
  if (isPlainObject(saved) && isPlainObject(draft)) {
    const keys = new Set([...Object.keys(saved), ...Object.keys(draft)]);
    for (const key of keys) {
      if (key === 'views' || key === 'viewHistory') continue;
      changedPaths(saved[key], draft[key], prefix ? `${prefix}.${key}` : key, out);
    }
    return out;
  }
  if (Array.isArray(saved) && Array.isArray(draft) && JSON.stringify(saved) === JSON.stringify(draft)) return out;
  if (prefix) out.push(prefix);
  return out;
}

const GROUPS = {
  media: 'Media', effects: 'Effects', entry: 'Entry screen', card: 'Card', links: 'Links',
  widgets: 'Widgets', audio: 'Audio', tooltips: 'Tooltips', badgeStyle: 'Badges', badges: 'Badges',
  shownBadges: 'Badges', badgeOrder: 'Badges', linkStyle: 'Links', integrations: 'Connections',
  pages: 'Pages', pageStyle: 'Page style', share: 'Share', domain: 'Domain', donate: 'Donations',
};

// "card.accent" -> "Card · accent", "audio.lyrics.lines" -> "Audio · lyrics lines"
export function describePath(path) {
  const [head, ...rest] = path.split('.');
  const group = GROUPS[head] || head.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
  const detail = rest.join(' ').replace(/([A-Z])/g, ' $1').toLowerCase().trim();
  return detail ? `${group} · ${detail}` : group;
}
