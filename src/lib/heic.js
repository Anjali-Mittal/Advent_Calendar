// iPhone photos (.heic/.heif) don't display in most browsers. Convert to JPEG before use.
export const isHeic = (f) => !!f && (/hei[cf]/i.test(f.type || '') || /\.hei[cf]$/i.test(f.name || ''));

export async function toWebImage(file) {
  if (!isHeic(file)) return file;
  const { default: heic2any } = await import('heic2any');
  const out = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
  const blob = Array.isArray(out) ? out[0] : out;
  return new File([blob], (file.name || 'photo').replace(/\.hei[cf]$/i, '') + '.jpg', { type: 'image/jpeg' });
}
