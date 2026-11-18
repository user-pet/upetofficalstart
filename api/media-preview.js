import sharp from 'sharp';
import { cursorSize, isAllowedPreviewSource, previewOptions, previewWidth } from '../server/mediaPreview.js';
import { RateLimitError, checkMediaPreviewBurst } from '../server/rateLimit.js';

const MAX_SOURCE_BYTES = 50 * 1024 * 1024;

export default async function handler(request, response) {
  if (request.method !== 'GET') return response.status(405).json({ error: 'Method not allowed.' });

  const source = Array.isArray(request.query?.url) ? request.query.url[0] : request.query?.url;
  if (!isAllowedPreviewSource(source)) return response.status(400).json({ error: 'Invalid media URL.' });

  try {
    // Cached previews come from the CDN; only new sizes reach this resize.
    checkMediaPreviewBurst(request);
    const upstream = await fetch(source, { redirect: 'error', signal: AbortSignal.timeout(10000) });
    if (!upstream.ok) throw new Error('Media could not be loaded.');
    if (!String(upstream.headers.get('content-type') || '').toLowerCase().startsWith('image/')) throw new Error('Media is not an image.');
    const declaredSize = Number(upstream.headers.get('content-length') || 0);
    if (declaredSize > MAX_SOURCE_BYTES) throw new Error('Media is too large for a preview.');

    const input = Buffer.from(await upstream.arrayBuffer());
    if (!input.length || input.length > MAX_SOURCE_BYTES) throw new Error('Media is too large for a preview.');
    const cursor = cursorSize(request.query);
    if (cursor) {
      const meta = await sharp(input, { animated: false, failOn: 'none', limitInputPixels: 50_000_000 }).metadata();
      // Pixel art stays crisp when it's scaled up; everything else is smoothed.
      const small = Math.max(meta.width || 0, meta.height || 0) < cursor;
      const png = await sharp(input, { animated: false, failOn: 'none', limitInputPixels: 50_000_000 })
        .rotate()
        .resize({ width: cursor, height: cursor, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: small ? 'nearest' : 'lanczos3' })
        .png({ compressionLevel: 9 })
        .toBuffer();
      response.setHeader('Content-Type', 'image/png');
      response.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
      return response.status(200).send(png);
    }
    // Link previews ask for JPEG (some apps can't show WebP), sometimes blurred.
    const { blur, format } = previewOptions(request.query);
    let image = sharp(input, { animated: false, failOn: 'none', limitInputPixels: 50_000_000 })
      .rotate()
      .resize({ width: previewWidth(request.query?.w), fit: 'inside', withoutEnlargement: true });
    if (blur) image = image.blur(24);
    const output = format === 'jpeg'
      ? await image.flatten({ background: '#000000' }).jpeg({ quality: 82, mozjpeg: true }).toBuffer()
      : await image.webp({ quality: 68, effort: 3 }).toBuffer();

    response.setHeader('Content-Type', format === 'jpeg' ? 'image/jpeg' : 'image/webp');
    response.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
    return response.status(200).send(output);
  } catch (error) {
    if (error instanceof RateLimitError) {
      response.setHeader('Retry-After', String(error.retryAfterSeconds));
      return response.status(429).json({ error: error.message });
    }
    const known = ['Media could not be loaded.', 'Media is not an image.', 'Media is too large for a preview.'];
    return response.status(422).json({ error: known.includes(error?.message) ? error.message : 'Preview could not be created.' });
  }
}
