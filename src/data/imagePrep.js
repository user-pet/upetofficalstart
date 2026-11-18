// Gets pictures ready for upload without wrecking them.
//
// A picture that's already small enough goes up untouched. A bigger one is
// resized to the largest size a profile shows it at, stepping down by halves so
// it stays sharp, then saved as WebP at high quality: JPEG where a browser can't
// write WebP, lossless PNG for see-through pictures there, and always PNG for
// cursors. Animated pictures are never touched, so they keep moving.
//
// The library used before squeezed big PNGs down to a few thousand colours and
// kept shrinking them until they fitted a small size cap, which is what made
// gradients band and pictures look broken.

export const IMAGE_PRESETS = {
  avatar: { maxSide: 1024, keepUnderMB: 1.5 },
  banner: { maxSide: 2400, keepUnderMB: 3 },
  background: { maxSide: 3840, keepUnderMB: 6, quality: 0.92 },
  cover: { maxSide: 1200, keepUnderMB: 1 },
  image: { maxSide: 2048, keepUnderMB: 2.5 },
  // Browsers ignore cursor images bigger than 128px, and Safari won't use WebP.
  cursor: { maxSide: 128, keepUnderMB: 0.25, png: true },
};

const QUALITY = 0.9;
const MB = 1024 * 1024;
// Browsers refuse bigger canvases (iOS Safari stops at 4096 × 4096).
const MAX_CANVAS_AREA = 16_000_000;
// Types every browser shows. Others (HEIC from iPhones, BMP, TIFF) are
// converted whenever the browser can read them.
const WEB_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const EXTENSIONS = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

const encodable = new Map();
export function canEncode(type) {
  if (!encodable.has(type)) {
    let ok = false;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      ok = canvas.toDataURL(type).startsWith(`data:${type}`);
    } catch {
      ok = false;
    }
    encodable.set(type, ok);
  }
  return encodable.get(type);
}

// Animated PNG has an acTL chunk, animated WebP an ANIM chunk, and an AVIF
// image sequence the "avis" brand; all sit near the start of the file.
export async function isAnimated(file) {
  const type = String(file?.type || '');
  if (!['image/png', 'image/webp', 'image/avif'].includes(type)) return false;
  try {
    const head = new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer());
    const marker = type === 'image/png' ? 'acTL' : type === 'image/webp' ? 'ANIM' : 'avis';
    const codes = Array.from(marker, (char) => char.charCodeAt(0));
    for (let i = 0; i <= head.length - 4; i += 1) {
      if (head[i] === codes[0] && head[i + 1] === codes[1] && head[i + 2] === codes[2] && head[i + 3] === codes[3]) return true;
    }
  } catch {
    return false;
  }
  return false;
}

async function decode(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  try {
    await img.decode();
    return { img, url };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

function canvasOf(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
}

// Halving in steps keeps detail that one big jump down would skip over.
export function resample(source, fromWidth, fromHeight, width, height) {
  let current = source;
  let w = fromWidth;
  let h = fromHeight;
  while (w > width * 2 || h > height * 2) {
    let nextW = Math.max(width, Math.round(w / 2));
    let nextH = Math.max(height, Math.round(h / 2));
    if (nextW * nextH > MAX_CANVAS_AREA) {
      const k = Math.sqrt(MAX_CANVAS_AREA / (nextW * nextH));
      nextW = Math.max(width, Math.floor(nextW * k));
      nextH = Math.max(height, Math.floor(nextH * k));
    }
    const step = canvasOf(nextW, nextH);
    step.ctx.drawImage(current, 0, 0, nextW, nextH);
    current = step.canvas;
    w = nextW;
    h = nextH;
  }
  const out = canvasOf(width, height);
  out.ctx.drawImage(current, 0, 0, width, height);
  return out.canvas;
}

function hasTransparency(canvas) {
  const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true;
  return false;
}

const toBlob = (canvas, type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));
const renamed = (name, type) => `${String(name || 'image').replace(/\.[^.]+$/, '') || 'image'}.${EXTENSIONS[type] || 'img'}`;

export async function prepareImage(file, kind) {
  const preset = IMAGE_PRESETS[kind];
  const type = String(file?.type || '');
  if (!preset || typeof document === 'undefined' || !type.startsWith('image/') || type === 'image/gif' || type === 'image/svg+xml') return file;
  if (await isAnimated(file)) return file;
  const webSafe = WEB_TYPES.includes(type);
  let decoded;
  try {
    decoded = await decode(file);
  } catch {
    // The browser can't read it: send it as it is and let the server decide.
    return file;
  }
  try {
    const { img } = decoded;
    const longest = Math.max(img.naturalWidth, img.naturalHeight);
    if (!longest) return file;
    const scale = Math.min(1, preset.maxSide / longest);
    const rightType = !preset.png || type === 'image/png';
    if (scale === 1 && webSafe && rightType && file.size <= preset.keepUnderMB * MB) return file;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = resample(img, img.naturalWidth, img.naturalHeight, width, height);
    const see = type !== 'image/jpeg' && hasTransparency(canvas);
    const wanted = preset.png ? 'image/png' : canEncode('image/webp') ? 'image/webp' : see ? 'image/png' : 'image/jpeg';
    const blob = await toBlob(canvas, wanted, preset.quality || QUALITY);
    if (!blob) return file;
    // Nothing was resized and it didn't get smaller: the original is better.
    if (scale === 1 && webSafe && rightType && blob.size >= file.size) return file;
    const outType = blob.type || wanted;
    return new File([blob], renamed(file.name, outType), { type: outType, lastModified: file.lastModified });
  } finally {
    URL.revokeObjectURL(decoded.url);
  }
}
