// The browser tab's title as a list of frames: [text, milliseconds].
// Titles take turns; "typewriter" types each one out, "scroll" runs it past
// like a ticker. Browsers slow timers in background tabs, so effects there
// play slower, never wrong.

const TYPE_MS = 120;
const SCROLL_MS = 260;
const GAP = "   ·   ";

export function tabTitleFrames(titles, effect = "none", seconds = 3) {
  const list = (titles || []).map((title) => String(title || "").trim()).filter(Boolean).slice(0, 5);
  if (!list.length) return [];
  const hold = Math.min(10, Math.max(1, Number(seconds) || 3)) * 1000;
  const frames = [];
  for (const title of list) {
    const letters = Array.from(title);
    if (effect === "typewriter") {
      for (let count = 1; count < letters.length; count += 1) frames.push([letters.slice(0, count).join(""), TYPE_MS]);
      frames.push([title, hold]);
    } else if (effect === "scroll") {
      const loop = Array.from(title + GAP);
      for (let start = 0; start < loop.length; start += 1) frames.push([[...loop.slice(start), ...loop.slice(0, start)].join("").trim(), SCROLL_MS]);
      frames.push([title, Math.min(hold, 1500)]);
    } else {
      frames.push([title, hold]);
    }
  }
  return frames;
}

// Plays the frames on a timer; calls show(text) for each one.
export function playTabTitle(frames, show) {
  if (!frames.length) return () => {};
  let index = 0;
  let timer = 0;
  const next = () => {
    const [text, wait] = frames[index];
    show(text);
    index = (index + 1) % frames.length;
    // One plain title never needs to change again.
    if (frames.length > 1) timer = setTimeout(next, wait);
  };
  next();
  return () => clearTimeout(timer);
}
