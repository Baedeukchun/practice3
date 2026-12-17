import { config } from '../config.js';
import { TYPES, required, validateImage } from './utils.js';

export const isDemo = !config.supabaseUrl || !config.supabaseKey;
const sessionKey = isDemo ? 'sa-demo-user' : `sa-session:${config.supabaseUrl}`;
let session = JSON.parse(localStorage.getItem(sessionKey) || 'null');
let refreshing;
const base = config.supabaseUrl.replace(/\/$/, '');
const bucket = 'album-photos';
function saveSession(value) { localStorage.setItem(sessionKey, JSON.stringify(value)); session = value; }
async function auth(path, body) {
  const response = await fetch(`${base}/auth/v1/${path}`, { method: 'POST', headers: { apikey: config.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.msg || data.message || '익명 로그인에 실패했어요. 설정을 확인해 주세요.');
  saveSession({ ...data, user: { ...data.user, nickname: session?.user?.nickname || data.user?.user_metadata?.nickname }, expires_at: Date.now() + data.expires_in * 1000 });
  return session;
}
async function token() {
  if (!session) throw new Error('먼저 닉네임으로 시작해 주세요.');
  if (session.expires_at < Date.now() + 60000) {
    refreshing ??= auth('token?grant_type=refresh_token', { refresh_token: session.refresh_token }).finally(() => { refreshing = null; });
    try { await refreshing; } catch { throw new Error('세션을 갱신하지 못했어요. 네트워크를 확인하고 다시 시도해 주세요.'); }
  }
  return session.access_token;
}
async function request(path, { method = 'GET', body, binary = false, contentType } = {}) {
  const headers = { apikey: config.supabaseKey, Authorization: `Bearer ${await token()}` };
  if (body !== undefined) headers['Content-Type'] = contentType || 'application/json';
  const response = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : contentType ? body : JSON.stringify(body), cache: 'no-store' });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || data.error_description || data.error || `요청 실패 (${response.status})`);
  }
  if (binary) return response.blob();
  return response.status === 204 ? null : response.json();
}
const rpc = (name, body) => request(`/rest/v1/rpc/${name}`, { method: 'POST', body });
const objectPath = path => path.split('/').map(encodeURIComponent).join('/');

let database;
function db() {
  database ??= new Promise((resolve, reject) => {
    const open = indexedDB.open('shared-album-demo', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('state');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(new Error('체험 데이터를 저장할 수 없어요. 브라우저 저장 공간을 확인해 주세요.'));
  });
  return database;
}
async function readDemo() {
  const database = await db();
  return new Promise((resolve, reject) => {
    const tx = database.transaction('state');
    const req = tx.objectStore('state').get('data');
    req.onsuccess = () => resolve(req.result || { albums: [], photos: [] });
    req.onerror = () => reject(req.error);
  });
}
async function writeDemo(data) {
  const database = await db();
  return new Promise((resolve, reject) => {
    const tx = database.transaction('state', 'readwrite');
    tx.objectStore('state').put(data, 'data');
    tx.oncomplete = resolve;
    tx.onabort = tx.onerror = () => reject(new Error('저장 공간이 부족하거나 저장에 실패했어요.'));
  });
}
function demoAlbum(data, id) {
  const album = data.albums.find(a => a.id === id && a.member_ids.includes(session.user.id));
  if (!album) throw new Error('앨범에 접근할 수 없어요. 초대 코드로 참여해 주세요.');
  return album;
}
export const api = {
  user() { return session?.user || null; },
  async login(nickname) {
    nickname = required(nickname, '닉네임', 20);
    if (isDemo) {
      const user = session?.user || { id: crypto.randomUUID() };
      saveSession({ user: { ...user, nickname } });
    } else {
      if (!session) await auth('signup', { data: { nickname } });
      await rpc('set_nickname', { p_nickname: nickname });
      saveSession({ ...session, user: { ...session.user, nickname } });
    }
    return session.user;
  },
  async albums() {
    if (isDemo) return (await readDemo()).albums.filter(a => a.member_ids.includes(session.user.id));
    return request('/rest/v1/albums?select=*&order=created_at.desc');
  },
  async create(title, description) {
    title = required(title, '앨범 제목');
    if (description.length > 300) throw new Error('설명은 300자 이내로 입력해 주세요.');
    if (!isDemo) return rpc('create_album', { p_title: title, p_description: description.trim() });
    const data = await readDemo();
    const album = { id: crypto.randomUUID(), title, description: description.trim(), owner_id: session.user.id, member_ids: [session.user.id], invite_code: crypto.randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase(), created_at: new Date().toISOString(), deleting: false };
    data.albums.unshift(album); await writeDemo(data); return album.id;
  },
  async join(code) {
    code = required(code, '참여 코드', 32).toUpperCase();
    if (!isDemo) {
      const result = await rpc('join_album', { p_code: code });
      if (result.error) throw new Error(result.error);
      return result.id;
    }
    const data = await readDemo();
    const album = data.albums.find(a => a.invite_code === code && !a.deleting);
    if (!album) throw new Error('참여 코드를 찾지 못했어요. 체험 모드는 이 브라우저의 앨범만 참여할 수 있어요.');
    if (!album.member_ids.includes(session.user.id)) album.member_ids.push(session.user.id);
    await writeDemo(data); return album.id;
  },
  async album(id) {
    if (isDemo) return demoAlbum(await readDemo(), id);
    const data = await request(`/rest/v1/albums?id=eq.${encodeURIComponent(id)}&select=*`);
    if (!data[0]) throw new Error('앨범이 없거나 참여 권한이 없어요. 초대 코드로 참여해 주세요.');
    return data[0];
  },
  async photos(id) {
    if (isDemo) { const data = await readDemo(); demoAlbum(data, id); return data.photos.filter(p => p.album_id === id).map(({ file, ...p }) => p); }
    return request(`/rest/v1/photos?album_id=eq.${encodeURIComponent(id)}&select=*&order=created_at.desc`);
  },
  async photoBlob(photo) {
    if (isDemo) {
      const data = await readDemo(); demoAlbum(data, photo.album_id);
      const found = data.photos.find(p => p.id === photo.id);
      if (!found) throw new Error('삭제된 사진이에요. 목록을 새로고침해 주세요.');
      return found.file || (await fetch(found.sample)).blob();
    }
    return request(`/storage/v1/object/authenticated/${bucket}/${objectPath(photo.path)}`, { binary: true });
  },
  async upload(id, file) {
    await validateImage(file);
    if (isDemo) {
      const data = await readDemo(); const album = demoAlbum(data, id);
      if (album.deleting) throw new Error('삭제 중인 앨범에는 업로드할 수 없어요.');
      data.photos.unshift({ id: crypto.randomUUID(), album_id: id, uploader_id: session.user.id, uploader_name: session.user.nickname, filename: file.name, created_at: new Date().toISOString(), file });
      await writeDemo(data); return;
    }
    const path = `${id}/${crypto.randomUUID()}.${TYPES[file.type]}`;
    await request(`/storage/v1/object/${bucket}/${objectPath(path)}`, { method: 'POST', body: file, contentType: file.type });
    try { await rpc('register_photo', { p_album: id, p_path: path, p_filename: file.name }); }
    catch (error) {
      try { await this.removeFiles([path]); }
      catch { throw new Error(`${error.message} 파일 정리도 실패했어요. 앨범 관리자에게 알려 주세요.`); }
      throw error;
    }
  },
  async removeFiles(paths) { if (paths.length) await request(`/storage/v1/object/${bucket}`, { method: 'DELETE', body: { prefixes: paths } }); },
  async deletePhoto(photo) {
    if (isDemo) {
      const data = await readDemo(); const album = demoAlbum(data, photo.album_id);
      if (photo.uploader_id !== session.user.id && album.owner_id !== session.user.id) throw new Error('삭제 권한이 없어요.');
      data.photos = data.photos.filter(p => p.id !== photo.id); await writeDemo(data); return;
    }
    await this.removeFiles([photo.path]);
    await rpc('delete_photo', { p_photo: photo.id });
  },
  async edit(id, title, description) {
    title = required(title, '앨범 제목');
    if (description.length > 300) throw new Error('설명은 300자 이내로 입력해 주세요.');
    if (!isDemo) return rpc('edit_album', { p_album: id, p_title: title, p_description: description.trim() });
    const data = await readDemo(); const album = demoAlbum(data, id);
    if (album.owner_id !== session.user.id) throw new Error('앨범 생성자만 수정할 수 있어요.');
    Object.assign(album, { title, description: description.trim() }); await writeDemo(data);
  },
  async deleteAlbum(id) {
    if (isDemo) {
      const data = await readDemo(); const album = demoAlbum(data, id);
      if (album.owner_id !== session.user.id) throw new Error('앨범 생성자만 삭제할 수 있어요.');
      data.albums = data.albums.filter(a => a.id !== id); data.photos = data.photos.filter(p => p.album_id !== id); await writeDemo(data); return;
    }
    await rpc('begin_album_delete', { p_album: id });
    // 첫 페이지를 반복 삭제하므로 페이지 이동 중 누락되는 파일이 없다.
    while (true) {
      const files = await request(`/storage/v1/object/list/${bucket}`, { method: 'POST', body: { prefix: `${id}/`, limit: 100, offset: 0 } });
      if (!files.length) break;
      await this.removeFiles(files.map(f => `${id}/${f.name}`));
    }
    await rpc('finish_album_delete', { p_album: id });
  },
  async seed() {
    if (!isDemo) return;
    const data = await readDemo();
    if (data.albums.some(a => a.member_ids.includes(session.user.id))) throw new Error('체험 앨범은 내 앨범이 비어 있을 때만 추가할 수 있어요.');
    for (const [title, description, sample] of [['우리들의 여름, 제주', '바다도 좋았지만, 같이여서 더 좋았던 여름.', 'coast'], ['주말엔 아무튼 캠핑', '불멍과 수다로 꽉 채운 우리의 주말.', 'camp'], ['퇴근 후 번개 모임', '평범한 하루도 모이면 한 편의 예능.', 'city']]) {
      const id = await this.create(title, description);
      const state = await readDemo();
      state.photos.push({ id: crypto.randomUUID(), album_id: id, uploader_id: session.user.id, uploader_name: session.user.nickname, filename: `${sample}-sample.svg`, created_at: new Date().toISOString(), sample: `/assets/${sample}.svg` });
      await writeDemo(state);
    }
  },
};
