import test from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../config.js';
const enabled = process.env.RUN_CLOUD_TESTS === '1' && config.supabaseUrl && config.supabaseKey;

test('실제 공유·비참여자 차단·업로더와 생성자 권한', { skip: !enabled }, async () => {
  const base = config.supabaseUrl.replace(/\/$/, '');
  async function call(path, user, method = 'GET', body, type = 'application/json') {
    const response = await fetch(base + path, { method, headers: { apikey: config.supabaseKey, ...(user ? { Authorization: `Bearer ${user.access_token}` } : {}), 'Content-Type': type }, body: body === undefined ? undefined : type === 'application/json' ? JSON.stringify(body) : body });
    return response;
  }
  async function rpc(name, user, body) {
    const r = await call(`/rest/v1/rpc/${name}`, user, 'POST', body);
    assert.ok(r.ok, `${name}: ${await r.clone().text()}`); return r.status === 204 ? null : r.json();
  }
  async function newUser() {
    const r = await call('/auth/v1/signup', null, 'POST', { data: { nickname: '동일닉네임' } });
    assert.ok(r.ok, await r.clone().text()); const u = await r.json();
    await rpc('set_nickname', u, { p_nickname: '동일닉네임' }); return u;
  }
  const a = await newUser(), b = await newUser(), c = await newUser();
  const id = await rpc('create_album', a, { p_title: '자동 테스트 앨범', p_description: '테스트 종료 시 삭제' });
  try {
    const album = (await (await call(`/rest/v1/albums?id=eq.${id}`, a)).json())[0];
    assert.deepEqual(await (await call(`/rest/v1/albums?id=eq.${id}`, b)).json(), []);
    assert.equal((await call('/rest/v1/rpc/edit_album', b, 'POST', { p_album: id, p_title: '침입', p_description: '' })).ok, false);
    assert.equal((await call('/rest/v1/rpc/begin_album_delete', b, 'POST', { p_album: id })).ok, false);
    const joined = await rpc('join_album', b, { p_code: album.invite_code }); assert.equal(joined.id, id);
    await rpc('join_album', b, { p_code: album.invite_code });
    assert.equal((await (await call(`/rest/v1/album_members?album_id=eq.${id}`, a)).json()).length, 2);
    const bytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
    const path = `${id}/${crypto.randomUUID()}.png`;
    const upload = await call(`/storage/v1/object/album-photos/${path}`, b, 'POST', bytes, 'image/png'); assert.ok(upload.ok, await upload.text());
    await rpc('register_photo', b, { p_album: id, p_path: path, p_filename: 'test.png' });
    const photo = (await (await call(`/rest/v1/photos?album_id=eq.${id}`, a)).json())[0];
    assert.equal(photo.uploader_id, b.user.id);
    const blob = await call(`/storage/v1/object/authenticated/album-photos/${path}`, a); assert.ok(blob.ok); assert.equal((await blob.arrayBuffer()).byteLength, bytes.length);
    assert.deepEqual(await (await call(`/rest/v1/photos?album_id=eq.${id}`, c)).json(), []);
    assert.equal((await call(`/storage/v1/object/authenticated/album-photos/${path}`, c)).ok, false);
    assert.equal((await call('/rest/v1/rpc/delete_photo', c, 'POST', { p_photo: photo.id })).ok, false);
    // A participant may not delete another participant's file, even with a raw API request.
    const ownerPath = `${id}/${crypto.randomUUID()}.png`;
    assert.ok((await call(`/storage/v1/object/album-photos/${ownerPath}`, a, 'POST', bytes, 'image/png')).ok);
    await rpc('register_photo', a, { p_album: id, p_path: ownerPath, p_filename: 'owner.png' });
    await call('/storage/v1/object/album-photos', b, 'DELETE', { prefixes: [ownerPath] });
    assert.ok((await call(`/storage/v1/object/authenticated/album-photos/${ownerPath}`, a)).ok);
    const ownDelete = await call('/storage/v1/object/album-photos', b, 'DELETE', { prefixes: [path] }); assert.ok(ownDelete.ok);
    await rpc('delete_photo', b, { p_photo: photo.id });
    assert.equal((await call('/rest/v1/rpc/edit_album', b, 'POST', { p_album: id, p_title: '참여자 수정', p_description: '' })).ok, false);
    await rpc('edit_album', a, { p_album: id, p_title: '생성자 수정', p_description: '' });
  } finally {
    await rpc('begin_album_delete', a, { p_album: id });
    const list = await call('/storage/v1/object/list/album-photos', a, 'POST', { prefix: `${id}/`, limit: 1000, offset: 0 });
    const files = await list.json();
    if (files.length) assert.ok((await call('/storage/v1/object/album-photos', a, 'DELETE', { prefixes: files.map(f => `${id}/${f.name}`) })).ok);
    await rpc('finish_album_delete', a, { p_album: id });
  }
});
