// Shared rules for profile links, used by the public renderer and the dashboard.

export const isSection = (link) => link?.kind === "section";
export const isCopy = (link) => !isSection(link) && link?.action === "copy";

// Links, without the section headings between them.
export const realLinks = (links = []) => links.filter((link) => !isSection(link));

// What a visitor sees right now: hidden links and links outside their
// schedule drop out, and pinned links move to the top.
export function liveLinks(links = [], now = Date.now()) {
  const open = links.filter((link) => {
    if (link.hidden) return false;
    const start = Date.parse(link.startAt || "");
    const end = Date.parse(link.endAt || "");
    return (!Number.isFinite(start) || start <= now) && (!Number.isFinite(end) || end > now);
  });
  return [...open.filter((link) => link.pinned && !isSection(link)), ...open.filter((link) => !link.pinned || isSection(link))];
}

// How many links are live on the page, for counts in the dashboard.
export const liveCount = (links = [], now = Date.now()) => realLinks(liveLinks(links, now)).length;

export const newLinkId = () => `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// Copies text, with a fallback for browsers without the async clipboard.
export async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = value;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
