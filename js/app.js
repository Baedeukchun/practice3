import { api, isDemo } from './data.js';
import { escapeHtml as e, dateLabel, canManage } from './utils.js';

const app = document.querySelector('#app');
const params = new URLSearchParams(location.search);
const page = location.pathname.startsWith('/albums') ? 'albums' : location.pathname.startsWith('/album') ? 'album' : 'login';
let user = api.user(), album, photos = [], albums = [], filter = 'all', search = '', busyUpload = false, failedFiles = [];
let objectUrls = [], photoUrls = new Map();
const icons = {
  camera: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="m8 6 2-3h4l2 3"/><circle cx="12" cy="13" r="4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  album: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v18m4-10 2-3 3 5"/>',
  link: '<path d="m10 14 4-4m-6 6-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 10a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-1 1"/>',
  upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6"/>',
  download: '<path d="M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  refresh: '<path d="M20 8a8 8 0 1 0 0 8M20 3v6h-6"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.album}</svg>`;
function shell(content) {
  app.innerHTML = `<div class="top-stripe"></div><header class="site-header"><a class="brand" href="${user ? '/albums/' : '/'}"><span class="brand-icon">${icon('camera')}</span><span>Shared<span class="brand-dash">-</span>Album<small>우리들의 추억 저장소</small></span></a><nav aria-label="주 내비게이션">${user ? `<a class="nav-albums ${page === 'albums' ? 'active' : ''}" href="/albums/">${icon('album')} 내 앨범</a><button class="user-pill" id="profile"><span class="avatar">${e(user.nickname?.slice(0, 1) || '?')}</span>${e(user.nickname || '친구')}<span class="green-dot"></span></button>` : '<span class="header-note">같이 찍고, 같이 간직해요.</span>'}</nav></header>${isDemo ? '<div class="demo-notice"><span class="mini-label">체험 모드</span> 이 브라우저에만 저장돼요. 친구들과 실제 공유하려면 Supabase 연결이 필요해요.</div>' : ''}<main id="main">${content}</main><footer><a href="${user ? '/albums/' : '/'}">Shared-Album<span>© 2026</span></a><span>함께한 순간은, 함께 보관하기. <b>✳</b></span></footer><div id="toast" role="status" aria-live="polite"></div><dialog id="dialog"></dialog>`;
  document.querySelector('#profile')?.addEventListener('click', () => location.assign('/'));
}
function toast(message) {
  const target = document.querySelector('#toast'); target.textContent = message; target.classList.add('visible');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => target.classList.remove('visible'), 5500);
}
function modal(title, content, onSubmit) {
  const dialog = document.querySelector('#dialog');
  dialog.innerHTML = `<div class="dialog-heading"><h2>${title}</h2><button class="icon-button" type="button" id="close-dialog" aria-label="닫기">${icon('close')}</button></div>${content}<p class="form-error" role="alert"></p>`;
  dialog.querySelector('#close-dialog').onclick = () => dialog.close();
  dialog.onclick = event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } };
  if (onSubmit) dialog.querySelector('form').onsubmit = async event => {
    event.preventDefault(); const button = event.submitter; button.disabled = true;
    dialog.querySelector('.form-error').textContent = '';
    try { await onSubmit(new FormData(event.target), dialog); }
    catch (error) { dialog.querySelector('.form-error').textContent = error.message; }
    finally { button.disabled = false; }
  };
  dialog.showModal();
  return dialog;
}
function invitePending() { return params.get('join') || sessionStorage.getItem('sa-pending-invite'); }
function albumHref(id) { return `/album/?id=${encodeURIComponent(id)}`; }
function loginView() {
  shell(`<section class="login-layout"><div class="intro"><span class="eyebrow"><span class="on-air"></span> OUR MEMORIES, ON AIR</span><h1>혼자 찍은 사진도,<br>함께하면 <span class="highlight">무한 추억!</span></h1><p class="intro-copy">여행부터 별일 없던 주말까지.<br>각자의 카메라에 흩어진 순간을 한 앨범에 모아요.</p><div class="photo-stack" aria-label="바다, 캠핑, 도시 추억 일러스트"><figure class="polaroid p1"><span class="tape"></span><img src="/assets/camp.svg" alt="숲속 캠핑 일러스트"><figcaption>그때 그 캠핑 ⛺</figcaption></figure><figure class="polaroid p2"><span class="tape"></span><img src="/assets/coast.svg" alt="여름 바다 일러스트"><figcaption>우리의 여름은 끝나지 않아 ☀</figcaption></figure><span class="sticker">함께라서<br><strong>더 재밌다!</strong></span><span class="doodle d1">✳</span><span class="doodle d2">✦</span></div><div class="intro-steps"><span><b>01</b> 앨범 만들고</span><span><b>02</b> 친구 부르고</span><span><b>03</b> 추억 모으고!</span></div></div><div class="login-card"><span class="card-label">오늘의 미션</span><div class="big-camera">${icon('camera')}</div><h2>반가워요, 새로운 멤버!</h2><p>우리가 부를 이름 하나면 준비 끝.</p>${invitePending() ? '<div class="invite-hint">친구의 초대가 도착했어요! 닉네임을 입력하면 앨범에 참여해요.</div>' : ''}<form id="login-form"><label for="nickname">닉네임 <span>최대 20자</span></label><input id="nickname" name="nickname" placeholder="친구들이 부르는 이름" maxlength="20" required autocomplete="nickname" value="${e(user?.nickname || '')}"><button class="button primary full" type="submit">${user ? '이 닉네임으로 계속하기' : '우리의 추억 시작하기'} ${icon('arrow')}</button><p class="form-error" role="alert" id="login-error"></p></form><div class="small-note"><span>ⓘ</span><p>이메일도, 비밀번호도 필요 없어요.<br>이 브라우저가 나를 기억해요. 다른 기기에서는 새 멤버로 시작하며, 브라우저 데이터 삭제 시 기존 관리 권한을 복구할 수 없어요.</p></div><div class="login-bottom">좋은 사진보다, <strong>함께한 사진.</strong></div></div></section><section class="mission-strip"><span>추억 수집 대원칙</span><p>사진은 각자 찍어도 <strong>앨범은 우리 같이.</strong></p><b>LET’S COLLECT MOMENTS ↗</b></section>`);
  document.querySelector('#login-form').onsubmit = async event => {
    event.preventDefault(); const button = event.submitter; button.disabled = true;
    const errorTarget = document.querySelector('#login-error'); errorTarget.textContent = '';
    try {
      await api.login(new FormData(event.target).get('nickname'));
      const code = invitePending();
      if (code) { const id = await api.join(code); sessionStorage.removeItem('sa-pending-invite'); location.assign(albumHref(id)); }
      else location.assign('/albums/');
    } catch (error) {
      errorTarget.textContent = error.message;
      if (api.user() && invitePending()) {
        errorTarget.append(document.createElement('br'));
        const link = document.createElement('a'); link.href = '/albums/'; link.textContent = '내 앨범으로 이동'; errorTarget.append(link);
      }
    } finally { button.disabled = false; }
  };
}
function createDialog(edit = false) {
  modal(edit ? '앨범 정보 수정' : '새로운 추억, 새 앨범!', `<form><label for="album-title">앨범 제목</label><input id="album-title" name="title" placeholder="예: 우리들의 여름, 제주" maxlength="80" required value="${edit ? e(album.title) : ''}"><label for="album-description">한 줄 소개 <span>선택 · 최대 300자</span></label><textarea id="album-description" name="description" maxlength="300" placeholder="어떤 추억을 모을까요?">${edit ? e(album.description) : ''}</textarea>${edit ? '' : '<p class="helper">이 브라우저가 앨범 생성자를 기억해요. 브라우저 데이터를 삭제하면 관리 권한을 복구할 수 없어요.</p>'}<button class="button primary full" type="submit">${edit ? '수정 내용 저장' : '앨범 만들기'} ${icon('arrow')}</button></form>`, async (data, dialog) => {
    if (edit) { await api.edit(album.id, data.get('title'), data.get('description')); dialog.close(); await albumView(); toast('앨범 정보를 수정했어요.'); }
    else location.assign(albumHref(await api.create(data.get('title'), data.get('description'))));
  });
}
function joinDialog() {
  modal('친구의 앨범에 합류!', '<p class="dialog-copy">친구에게 받은 참여 코드를 입력해 주세요.</p><form><label for="join-code">앨범 참여 코드</label><input id="join-code" name="code" maxlength="32" placeholder="참여 코드 입력" required autocapitalize="characters" autocomplete="off"><button class="button primary full" type="submit">앨범 참여하기 →</button></form>', async data => location.assign(albumHref(await api.join(data.get('code')))));
}
function errorView(error) {
  shell(`<section class="error-panel"><span class="eyebrow">잠깐, 확인해 주세요!</span><h1>추억을 불러오지 못했어요.</h1><p>${e(error.message)}</p><div class="button-row"><button class="button primary" id="retry">다시 시도</button><a class="button" href="/albums/">내 앨범</a><button class="button" id="join">코드로 참여</button></div></section>`);
  document.querySelector('#retry').onclick = () => location.reload(); document.querySelector('#join').onclick = joinDialog;
}
async function albumsView() {
  shell(`<div class="page-wrap"><section class="dashboard-hero"><div><span class="eyebrow">THE MOMENT COLLECTORS</span><h1>우리들의 <span class="highlight">추억 집합!</span><span class="spark">✳</span></h1><p>${e(user.nickname)}님, 오늘은 어떤 순간을 함께 모아볼까요?</p></div><div class="hero-stamp">혼자 보면 사진<br><strong>같이 보면 추억</strong><span>SHARED-ALBUM CLUB</span></div></section><section class="dashboard-toolbar"><div class="section-heading"><h2>내 공유 앨범 <span id="album-count">…</span></h2><p>함께 만든 이야기, 여기 다 있어요.</p></div><div class="button-row"><button class="button" id="join">${icon('link')} 코드로 참여</button><button class="button primary" id="create">${icon('plus')} 앨범 만들기</button></div></section><div class="list-controls"><div class="tabs" role="group" aria-label="앨범 필터"><button class="selected" data-filter="all">전체 앨범</button><button data-filter="owned">내가 만든 앨범</button><button data-filter="joined">참여한 앨범</button></div><label class="search-box">${icon('search')}<input id="search" placeholder="앨범 이름 검색" aria-label="앨범 이름 검색"></label></div><div id="album-grid" class="album-grid"><p class="loading">앨범 불러오는 중…</p></div><aside class="tip-box"><span class="tip-icon">✦</span><div><b>추억은 나눌수록 커지니까.</b><p>앨범의 초대 링크나 참여 코드를 친구에게 보내보세요. 참여한 친구들끼리만 사진을 볼 수 있어요.</p></div><span class="tip-arrow">↗</span></aside></div>`);
  document.querySelector('#create').onclick = () => createDialog(); document.querySelector('#join').onclick = joinDialog;
  document.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => { filter = b.dataset.filter; document.querySelectorAll('[data-filter]').forEach(el => el.classList.toggle('selected', el === b)); renderAlbums(); });
  document.querySelector('#search').oninput = event => { search = event.target.value; renderAlbums(); };
  try { albums = await api.albums(); document.querySelector('#album-count').textContent = albums.length; renderAlbums(); }
  catch (error) { errorView(error); }
}
function renderAlbums() {
  const list = albums.filter(a => a.title.toLowerCase().includes(search.toLowerCase()) && (filter === 'all' || (filter === 'owned' ? a.owner_id === user.id : a.owner_id !== user.id)));
  const grid = document.querySelector('#album-grid');
  grid.innerHTML = list.map((a,i) => `<a href="${albumHref(a.id)}" class="album-card"><div class="album-cover color-${i % 3}" data-cover="${e(a.id)}"><span class="cover-placeholder">${icon('camera')}<b>우리의 다음 장면</b></span><span class="album-badge">${a.owner_id === user.id ? '내가 만든 앨범' : '함께하는 앨범'}</span><span class="cover-arrow">↗</span></div><div class="album-info"><span class="episode">EP. ${String(i+1).padStart(2,'0')}</span><h3>${e(a.title)}</h3><p>${e(a.description || '함께 채워갈 새로운 추억')}</p><div class="album-meta"><span>${dateLabel(a.created_at)}</span><span>${a.deleting ? '삭제 정리 중' : '함께 기록하는 중'} <b>↗</b></span></div></div></a>`).join('') + (list.length ? `<button class="new-album-card" id="new-card"><span>${icon('plus')}</span><h3>다음 추억의 시작</h3><p>새 앨범을 만들고<br>우리의 이야기를 이어가요.</p><b>앨범 만들기 ↗</b></button>` : `<div class="empty-state"><span class="empty-icon">${icon('album')}</span><h3>${albums.length ? '찾는 앨범이 없어요.' : '우리의 첫 번째 앨범을 만들어볼까요?'}</h3><p>${albums.length ? '다른 검색어나 필터를 사용해 보세요.' : '함께할 친구가 있다면, 추억 수집 준비 완료!'}</p>${albums.length ? '' : `<button class="button primary" id="empty-create">${icon('plus')} 첫 앨범 만들기</button>${isDemo ? '<button class="text-button" id="seed">예시 앨범으로 먼저 둘러보기 →</button>' : ''}`}</div>`);
  document.querySelector('#new-card')?.addEventListener('click', () => createDialog()); document.querySelector('#empty-create')?.addEventListener('click', () => createDialog());
  document.querySelector('#seed')?.addEventListener('click', async event => { event.currentTarget.disabled = true; try { await api.seed(); await albumsView(); toast('일러스트가 담긴 체험 앨범 3개를 추가했어요.'); } catch (error) { toast(error.message); event.currentTarget.disabled = false; } });
  for (const a of list) loadCover(a);
}
async function loadCover(a) {
  const node = document.querySelector(`[data-cover="${CSS.escape(a.id)}"]`);
  try {
    const list = await api.photos(a.id);
    if (!list.length) return;
    const url = URL.createObjectURL(await api.photoBlob(list[0])); objectUrls.push(url);
    if (!node.isConnected) return;
    const image = document.createElement('img'); image.src = url; image.alt = `${a.title}의 대표 사진`; image.loading = 'lazy'; node.prepend(image);
  } catch { /* 표지 로딩 실패 시 기본 표지를 유지한다. */ }
}
async function albumView() {
  const id = params.get('id');
  if (!id) { errorView(new Error('앨범을 선택하거나 참여 코드를 입력해 주세요.')); return; }
  try { album = await api.album(id); photos = await api.photos(id); }
  catch (error) { errorView(error); return; }
  const owner = album.owner_id === user.id;
  shell(`<div class="page-wrap"><a class="back-link" href="/albums/">← 내 앨범으로</a><section class="album-heading"><div><span class="eyebrow">OUR SHARED EPISODE · ${dateLabel(album.created_at)}</span><h1>${e(album.title)}</h1><p>${e(album.description || '사진으로 채우는 우리들의 이야기.')}</p></div><div class="button-row"><button class="button" id="invite">${icon('link')} 친구 초대</button>${owner ? '<button class="button" id="edit">앨범 관리</button>' : ''}</div></section>${album.deleting ? '<div class="warning-panel">앨범의 사진을 정리하고 있어요. 생성자는 ‘앨범 관리’에서 삭제를 다시 시도해 완료할 수 있어요.</div>' : ''}<section class="upload-zone" id="drop-zone"><div class="upload-symbol">${icon('upload')}</div><div><span class="small-tag">오늘의 미션</span><h2>각자의 순간을, 우리의 앨범으로.</h2><p>사진을 끌어놓거나 선택해 주세요. JPEG · PNG · WebP / 사진당 최대 10MB</p></div><label class="button primary upload-label" for="photo-files">${icon('plus')} 사진 올리기</label><input class="sr-only" id="photo-files" type="file" accept="image/jpeg,image/png,image/webp" multiple ${album.deleting ? 'disabled' : ''}></section><div id="upload-status" class="upload-status" role="status" aria-live="polite"></div><section class="photo-toolbar"><h2>함께 모은 사진 <span>${photos.length}</span></h2><div class="button-row"><select id="photo-filter" aria-label="사진 필터"><option value="all">모든 사진</option><option value="mine">내가 올린 사진</option></select><button class="button compact" id="refresh">${icon('refresh')} 새로고침</button></div></section><div class="photo-grid" id="photo-grid"></div></div>`);
  document.querySelector('#invite').onclick = inviteDialog;
  document.querySelector('#edit')?.addEventListener('click', () => {
    const dialog = modal('앨범 관리', '<p class="dialog-copy">앨범 생성자만 사용할 수 있는 메뉴예요.</p><div class="manage-actions"><button class="button" id="edit-info">제목 · 소개 수정</button><button class="button danger" id="delete-album">앨범 전체 삭제</button></div>');
    dialog.querySelector('#edit-info').onclick = () => { dialog.close(); createDialog(true); };
    dialog.querySelector('#delete-album').onclick = () => { dialog.close(); deleteAlbumDialog(); };
  });
  document.querySelector('#refresh').onclick = async event => { event.currentTarget.disabled = true; await albumView(); };
  document.querySelector('#photo-filter').onchange = event => renderPhotos(event.target.value);
  document.querySelector('#photo-files').onchange = event => { uploadFiles([...event.target.files]); event.target.value = ''; };
  const zone = document.querySelector('#drop-zone');
  zone.ondragover = event => { event.preventDefault(); zone.classList.add('dragging'); };
  zone.ondragleave = () => zone.classList.remove('dragging');
  zone.ondrop = event => { event.preventDefault(); zone.classList.remove('dragging'); uploadFiles([...event.dataTransfer.files]); };
  renderPhotos();
}
function inviteDialog() {
  const link = `${location.origin}/?join=${encodeURIComponent(album.invite_code)}`;
  const dialog = modal('추억 수집 대원 모집!', `<p class="dialog-copy">링크나 코드를 받은 친구는 바로 참여할 수 있어요.<br>함께할 친구에게만 공유해 주세요.</p>${isDemo ? '<p class="warning-panel">체험 모드의 링크와 코드는 다른 기기에서 사용할 수 없어요.</p>' : ''}<label for="invite-code">참여 코드</label><div class="copy-row"><input id="invite-code" value="${e(album.invite_code)}" readonly><button class="button" data-copy="code">복사</button></div><label for="invite-link">초대 링크</label><div class="copy-row"><input id="invite-link" value="${e(link)}" readonly><button class="button" data-copy="link">복사</button></div><p class="helper" id="copy-status" role="status"></p>`);
  dialog.querySelectorAll('[data-copy]').forEach(button => button.onclick = async () => {
    const input = dialog.querySelector(button.dataset.copy === 'code' ? '#invite-code' : '#invite-link');
    try { await navigator.clipboard.writeText(input.value); dialog.querySelector('#copy-status').textContent = '복사했어요. 친구에게 보내 주세요!'; }
    catch { input.select(); dialog.querySelector('#copy-status').textContent = '자동 복사가 안 돼요. 선택된 내용을 직접 복사해 주세요.'; }
  });
}
function deleteAlbumDialog() {
  modal('이 앨범을 삭제할까요?', `<p class="dialog-copy"><strong>${e(album.title)}</strong>의 모든 사진과 앨범이 삭제됩니다. 되돌릴 수 없어요.</p><form><button class="button danger full" type="submit">모든 사진과 앨범 삭제</button></form>`, async () => { await api.deleteAlbum(album.id); location.assign('/albums/'); });
}
async function uploadFiles(files) {
  if (!files.length || busyUpload) return;
  if (album.deleting) { toast('삭제 중인 앨범에는 사진을 올릴 수 없어요.'); return; }
  busyUpload = true; failedFiles = [];
  const status = document.querySelector('#upload-status'); const input = document.querySelector('#photo-files'); input.disabled = true;
  document.querySelector('#refresh').disabled = true;
  let successes = 0; const errors = [];
  for (let i = 0; i < files.length; i++) {
    status.textContent = `사진 올리는 중… ${i+1} / ${files.length} · ${files[i].name}`;
    try { await api.upload(album.id, files[i]); successes++; }
    catch (error) { failedFiles.push(files[i]); errors.push(`${files[i].name}: ${error.message}`); }
  }
  busyUpload = false; input.disabled = false; document.querySelector('#refresh').disabled = false;
  status.innerHTML = `<strong>${successes}장 업로드 완료${errors.length ? ` · ${errors.length}장 실패` : '! 추억이 추가됐어요.'}</strong>${errors.length ? `<ul>${errors.map(t => `<li>${e(t)}</li>`).join('')}</ul><button class="button compact" id="retry-upload">실패한 사진 다시 시도</button>` : ''}`;
  document.querySelector('#retry-upload')?.addEventListener('click', () => uploadFiles([...failedFiles]));
  try { photos = await api.photos(album.id); document.querySelector('.photo-toolbar h2 span').textContent = photos.length; renderPhotos(document.querySelector('#photo-filter').value); }
  catch (error) { toast(error.message); }
}
function renderPhotos(mode = 'all') {
  const list = photos.filter(p => mode !== 'mine' || p.uploader_id === user.id);
  const grid = document.querySelector('#photo-grid');
  grid.innerHTML = list.length ? list.map(p => `<button class="photo-card" data-photo="${e(p.id)}"><div class="photo-image"><span class="loading">사진 불러오는 중…</span></div><span class="photo-caption"><span><b>${e(p.uploader_name)}</b><small>${dateLabel(p.created_at)}</small></span><span class="photo-expand">↗</span></span></button>`).join('') : '<div class="empty-state"><span class="empty-icon">✳</span><h3>첫 번째 추억의 주인공은?</h3><p>사진을 올려 우리 앨범의 첫 장면을 채워 주세요.</p></div>';
  grid.querySelectorAll('[data-photo]').forEach(button => button.onclick = () => photoDialog(photos.find(p => p.id === button.dataset.photo)));
  for (const p of list) {
    const node = grid.querySelector(`[data-photo="${CSS.escape(p.id)}"] .photo-image`);
    getPhotoUrl(p).then(url => { if (node.isConnected) node.innerHTML = `<img src="${url}" alt="${e(p.filename)}" loading="lazy">`; }).catch(() => { if (node.isConnected) node.textContent = '사진을 불러오지 못했어요. 새로고침해 주세요.'; });
  }
}
async function getPhotoUrl(photo) {
  if (!photoUrls.has(photo.id)) {
    const promise = api.photoBlob(photo).then(blob => { const url = URL.createObjectURL(blob); objectUrls.push(url); return url; }).catch(error => { photoUrls.delete(photo.id); throw error; });
    photoUrls.set(photo.id, promise);
  }
  return photoUrls.get(photo.id);
}
async function photoDialog(photo) {
  const dialog = modal('우리의 한 장면', `<div class="lightbox-image"><p>사진 불러오는 중…</p></div><div class="lightbox-caption"><div><b>${e(photo.uploader_name)}</b><p>${dateLabel(photo.created_at)} · ${e(photo.filename)}</p></div></div><div class="button-row"><button class="button primary" id="download">${icon('download')} 다운로드</button>${canManage(photo, album, user) ? `<button class="button danger" id="delete-photo">${icon('trash')} 사진 삭제</button>` : ''}</div><p class="helper">휴대폰에서 사진이 새 창으로 열리면 공유 메뉴에서 ‘이미지 저장’을 선택해 주세요.</p>`);
  try { const url = await getPhotoUrl(photo); if (dialog.open && dialog.querySelector('.lightbox-image')) dialog.querySelector('.lightbox-image').innerHTML = `<img src="${url}" alt="${e(photo.filename)}">`; }
  catch (error) { if (dialog.open) dialog.querySelector('.form-error').textContent = error.message; }
  dialog.querySelector('#download')?.addEventListener('click', async event => {
    const button = event.currentTarget; button.disabled = true;
    try {
      // 다운로드마다 권한을 다시 확인한다.
      const url = URL.createObjectURL(await api.photoBlob(photo)); objectUrls.push(url);
      const a = document.createElement('a'); a.href = url; a.download = photo.filename.replace(/[\\/:*?"<>|]/g, '_'); a.click();
      toast('사진 저장을 시작했어요.');
    } catch (error) { dialog.querySelector('.form-error').textContent = error.message; }
    finally { button.disabled = false; }
  });
  dialog.querySelector('#delete-photo')?.addEventListener('click', () => {
    dialog.close(); modal('이 사진을 삭제할까요?', '<p class="dialog-copy">앨범에서 사진이 삭제되며 되돌릴 수 없어요.</p><form><button class="button danger full" type="submit">사진 삭제</button></form>', async (_, d) => { await api.deletePhoto(photo); photoUrls.delete(photo.id); d.close(); await albumView(); toast('사진을 삭제했어요.'); });
  });
}
async function init() {
  if (params.get('join')) sessionStorage.setItem('sa-pending-invite', params.get('join'));
  if (!user && page !== 'login') { location.replace('/'); return; }
  if (page === 'login') loginView();
  else if (page === 'albums') await albumsView();
  else await albumView();
}
window.addEventListener('beforeunload', event => { if (busyUpload) { event.preventDefault(); event.returnValue = ''; } });
window.addEventListener('pagehide', () => objectUrls.forEach(url => URL.revokeObjectURL(url)));
init().catch(error => { app.textContent = `시작하지 못했어요: ${error.message}`; });
