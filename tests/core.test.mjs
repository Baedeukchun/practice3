import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createAppServer } from '../server.mjs';
import { escapeHtml, required, canManage, validateImage } from '../js/utils.js';

test('사용자 입력을 HTML로 해석하지 않는다', () => {
  assert.equal(escapeHtml('<img src=x onerror="alert(1)">'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
});
test('공백 이름과 길이 제한을 검증한다', () => {
  assert.throws(() => required('   ', '닉네임', 20));
  assert.throws(() => required('가'.repeat(21), '닉네임', 20));
  assert.equal(required('  친구  ', '닉네임', 20), '친구');
});
test('관리 버튼은 업로더와 앨범 생성자에게만 제공한다', () => {
  const photo = { uploader_id: 'uploader' }, album = { owner_id: 'owner' };
  assert.ok(canManage(photo, album, { id: 'owner' }));
  assert.ok(canManage(photo, album, { id: 'uploader' }));
  assert.equal(canManage(photo, album, { id: 'other' }), false);
  assert.equal(canManage(photo, album, null), false);
});
test('파일 형식 위장, 빈 파일, 초과 크기를 거부한다', async () => {
  await assert.rejects(validateImage(new File(['hello'], 'fake.jpg', { type: 'image/jpeg' })));
  await assert.rejects(validateImage(new File([], 'empty.png', { type: 'image/png' })));
  await assert.rejects(validateImage(new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'huge.jpg', { type: 'image/jpeg' })));
  await assert.rejects(validateImage(new File(['x'], 'video.mp4', { type: 'video/mp4' })));
  await validateImage(new File([new Uint8Array([137,80,78,71,13,10,26,10])], 'header.png', { type: 'image/png' }));
});
test('세 페이지와 모듈 제공, 개발 파일과 경로 탐색 차단', async () => {
  const server = createAppServer(); server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  try {
    for (const route of ['/', '/albums/', '/album/?id=test', '/js/app.js', '/assets/style.css']) {
      const response = await fetch(origin + route); assert.equal(response.status, 200, route);
    }
    for (const route of ['/supabase/schema.sql', '/package.json', '/.env', '/..%2fPRD.md', '/README.md']) {
      assert.equal((await fetch(origin + route)).status, 404, route);
    }
  } finally { await new Promise(resolve => server.close(resolve)); }
});
