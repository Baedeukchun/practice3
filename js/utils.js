export const MAX_BYTES = 10 * 1024 * 1024;
export const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
export function required(value, label, max = 80) {
  const text = value.trim();
  if (!text) throw new Error(`${label}을(를) 입력해 주세요.`);
  if (text.length > max) throw new Error(`${label}은(는) ${max}자 이내로 입력해 주세요.`);
  return text;
}
export async function validateImage(file) {
  if (!TYPES[file.type]) throw new Error('JPEG, PNG, WebP 사진만 올릴 수 있어요. HEIC는 JPEG로 변환해 주세요.');
  if (file.size === 0 || file.size > MAX_BYTES) throw new Error('사진은 0바이트보다 크고 10MB 이하여야 해요.');
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const valid = file.type === 'image/jpeg' ? b[0] === 255 && b[1] === 216 && b[2] === 255
    : file.type === 'image/png' ? [137,80,78,71,13,10,26,10].every((v,i) => b[i] === v)
      : String.fromCharCode(...b.slice(0,4)) === 'RIFF' && String.fromCharCode(...b.slice(8,12)) === 'WEBP';
  if (!valid) throw new Error('사진 파일의 실제 형식을 확인해 주세요.');
}
export function dateLabel(value) {
  return new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(value));
}
export function canManage(photo, album, user) {
  return Boolean(user && (photo.uploader_id === user.id || album.owner_id === user.id));
}
