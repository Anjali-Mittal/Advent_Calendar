// iPhone photos (.heic/.heif) don't display in most browsers. Convert to JPEG before use.
export const isHeic = (f) => !!f && (/hei[cf]/i.test(f.type || '') || /\.hei[cf]$/i.test(f.name || ''));

const asJpeg = (blob, name) => new File([blob], (name || 'photo').replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });

// 1) the browser itself (Safari decodes HEIC natively), 2) heic-to (newer decoder), 3) heic2any
async function native(file) {
  const bmp = await createImageBitmap(file);
  const c = document.createElement('canvas');
  c.width = bmp.width; c.height = bmp.height;
  c.getContext('2d').drawImage(bmp, 0, 0);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
  if (!blob) throw new Error('encode failed');
  return blob;
}
async function viaHeicTo(file) {
  const { heicTo } = await import('heic-to');
  return heicTo({ blob: file, type: 'image/jpeg', quality: 0.9 });
}
async function viaHeic2any(file) {
  const { default: heic2any } = await import('heic2any');
  const out = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
  return Array.isArray(out) ? out[0] : out;
}

export async function toWebImage(file) {
  if (!isHeic(file)) return file;
  let last;
  for (const run of [native, viaHeicTo, viaHeic2any]) {
    try { return asJpeg(await run(file), file.name); } catch (e) { last = e; }
  }
  throw new Error(`Could not convert this HEIC photo (${last?.message || last || 'unknown'}).`);
}
