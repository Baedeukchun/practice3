# Shared-Album

친구들과 같은 앨범에 사진을 모으고, 함께 감상하고, 내 기기로 저장하는 사진 공유 웹사이트입니다. 굵은 자막, 노란 강조색, 스티커와 폴라로이드로 예능 '무한도전'에서 연상되는 활기찬 분위기를 표현했습니다. 방송 이미지나 로고는 사용하지 않았습니다.

## 구성

- `/`: 닉네임 입력 페이지. 이메일·비밀번호 없이 시작합니다.
- `/albums/`: 내가 만들거나 참여한 앨범, 검색·필터, 앨범 생성·코드 참여.
- `/album/?id=...`: 앨범 사진, 업로드, 확대 보기, 개별 다운로드, 초대 및 관리.
- `/?join=...`: 초대 링크. 닉네임 설정 후 앨범 참여로 이어집니다.

## 빠르게 실행

Node.js 22 이상에서 아래 명령을 **이 폴더 안에서** 실행합니다. 외부 패키지 설치가 필요 없습니다.

```sh
node server.mjs
```

브라우저에서 `http://localhost:3000`에 접속하세요. 파일을 더블클릭하는 `file://` 방식은 지원하지 않습니다.

설정이 비어 있으면 상단에 **체험 모드**가 표시됩니다. 닉네임, 앨범 생성, 사진 업로드·다운로드·삭제를 미리 사용할 수 있습니다. 앨범과 사진은 IndexedDB에 저장되고 브라우저를 다시 열어도 남습니다. 빈 앨범 목록의 '예시 앨범으로 먼저 둘러보기'는 직접 만든 일러스트 3개를 추가합니다.

**체험 모드는 같은 브라우저 안에서만 동작합니다. 다른 기기 간 실제 공유는 아래 Supabase 설정이 필요합니다.** 설정 후 체험 데이터가 서버로 자동 이전되지는 않습니다.

## 실제 공유 모드 설정

1. Supabase 프로젝트를 만듭니다.
2. Authentication 설정에서 **Anonymous Sign-Ins**를 활성화합니다. 이 구현은 닉네임 입력 시 익명 사용자 세션을 생성합니다.
3. 새 프로젝트의 SQL Editor에서 `supabase/schema.sql` 전체를 한 번 실행합니다. 기존 데이터를 지우는 초기화 스크립트가 아니며, 새 프로젝트용으로 작성했습니다.
4. `config.js`의 `supabaseUrl`과 `supabaseKey`에 해당 프로젝트 URL과 **publishable key**를 입력합니다. 기존 프로젝트의 공개 `anon` key도 사용할 수 있습니다. `service_role` 또는 `secret` key는 넣지 마세요. 이 파일은 브라우저에 공개됩니다.
5. `node server.mjs`로 실행하고, 상단의 체험 모드 안내가 사라지는지 확인합니다.
6. 일반 창과 시크릿 창 또는 서로 다른 기기로 접속해 앨범 생성 → 초대 → 업로드 → 상대방 새로고침 → 다운로드를 확인합니다.

```js
export const config = {
  supabaseUrl: 'https://YOUR_PROJECT.supabase.co',
  supabaseKey: 'YOUR_PUBLISHABLE_KEY',
};
```

익명 사용자도 서버에서 발급한 고유 ID로 구분합니다. 닉네임이 같아도 다른 사람의 관리 권한을 얻지 못합니다. 브라우저 데이터 삭제·기기 변경으로 세션을 잃으면 원래 사용자의 권한을 복구할 수 없습니다. 프로필 버튼을 누르면 닉네임을 바꿀 수 있으며, 기존 익명 사용자 ID는 유지합니다.

## 권한과 사진 처리

| 작업 | 앨범 생성자 | 일반 참여자 | 비참여자 |
| --- | --- | --- | --- |
| 사진 조회·업로드·다운로드 | 가능 | 가능 | 불가 |
| 본인 사진 삭제 | 가능 | 가능 | 불가 |
| 타인 사진 삭제 | 가능 | 불가 | 불가 |
| 앨범 제목·설명 수정 및 전체 삭제 | 가능 | 불가 | 불가 |

- 데이터베이스 RLS와 RPC에서 세션의 사용자 ID로 권한을 확인합니다. 화면에서 버튼을 숨기는 것에만 의존하지 않습니다.
- `album-photos`는 **비공개 버킷**입니다. 사진 조회와 다운로드 요청에 사용자 토큰을 전달합니다. 영구 공개 URL을 만들지 않습니다.
- JPEG·PNG·WebP, 파일당 최대 10MB. HEIC와 동영상은 지원하지 않습니다. 클라이언트는 파일 헤더와 크기를 확인하고, 저장소는 허용 MIME과 크기를 제한합니다. 서버에서 이미지 전체를 디코딩해 검사하는 별도 처리 파이프라인은 없습니다.
- 사진은 변환·압축 없이 업로드합니다. 위치 등 원본 이미지의 메타데이터도 유지됩니다.
- 여러 파일을 순서대로 업로드하고 실패한 파일만 재시도합니다. 파일 저장 후 데이터 등록 실패 시 파일 정리를 시도하고 정리 실패도 안내합니다.
- 다운로드는 사진별로 제공합니다. 모바일 브라우저에 따라 열린 사진에서 공유 → 이미지 저장이 필요할 수 있습니다.
- 사진 삭제는 저장소 API로 실제 파일을 먼저 삭제한 뒤 데이터 행을 지웁니다. SQL로 저장소 메타데이터만 삭제하지 않습니다.
- 앨범 삭제는 업로드를 차단한 뒤 저장소 파일을 정리하고 앨범을 지웁니다. 도중 실패하면 삭제 중 상태가 남으며 앨범 생성자가 삭제를 재시도할 수 있습니다.
- 다른 참여자의 최신 업로드는 '새로고침'으로 확인합니다. 실시간 동기화는 첫 버전 범위에 포함하지 않습니다.
- 참여 코드는 32자리 무작위 문자열입니다. 사용자별 코드 입력을 분당 8회로 제한합니다. 코드를 가진 사람은 승인 없이 가입할 수 있으므로 원하는 친구에게만 공유하세요.

## GitHub와 Vercel

이 `shared-album` 폴더의 내용만 하나의 GitHub 저장소에 올리면 됩니다. `node_modules`, 테스트 화면, 빌드 결과, 비밀 환경변수 파일은 `.gitignore`로 제외합니다. 상위 폴더의 과제 PDF는 필요하지 않습니다.

1. GitHub 저장소에 이 폴더의 내용을 업로드합니다.
2. Vercel에서 저장소를 가져옵니다. Framework Preset은 **Other**, Root Directory는 이 폴더가 저장소 루트이면 기본값을 사용합니다. 상위 프로젝트 전체를 올렸다면 `shared-album`으로 지정합니다.
3. `vercel.json`의 설정에 따라 `node build.mjs`로 `dist`를 생성합니다. 별도 의존성 설치는 없습니다.
4. 로컬 `config.js` 대신 Vercel 환경변수로 설정하려면 `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` 두 값을 모두 등록합니다. 빌드 과정에서 공개 설정 파일에 반영됩니다. 변경 후에는 다시 배포합니다.
5. 배포 후 Supabase의 Site URL에 최종 배포 주소를 반영하고, 두 기기에서 사진 공유와 권한을 확인합니다.
6. 아래 배포 URL을 실제 주소로 갱신합니다.

배포 URL: (https://practice3-seven.vercel.app)

빌드 확인:

```sh
node build.mjs
```

정적 배포 결과에는 HTML, CSS, JavaScript, 일러스트와 공개 설정만 들어갑니다. SQL, README, 테스트 코드는 배포되지 않습니다.

## 검증

```sh
node --test tests/core.test.mjs
```

입력 검증, HTML 이스케이프, 관리 UI 권한, 이미지 형식·크기, 세 페이지의 HTTP 응답과 개발 파일 접근 차단을 검사합니다.

브라우저 기능 테스트는 별도로 Playwright와 Chromium이 설치된 환경에서 실행합니다. 앱 실행에는 Playwright가 필요하지 않습니다.

```sh
node tests/browser.mjs
```

설치 위치가 표준 경로가 아니면 `PLAYWRIGHT_MODULE`에 Playwright 모듈의 파일 URL을, 시스템 Chrome을 사용하려면 `BROWSER_EXECUTABLE`에 실행 파일 경로를 지정할 수 있습니다. 테스트는 임시 서버와 격리된 브라우저 저장소를 사용하며, 화면은 `test-results`에 생성합니다.

실제 Supabase 설정 후 서버 측 권한 통합 테스트:

```powershell
$env:RUN_CLOUD_TESTS='1'
node --test tests/cloud.test.mjs
```

테스트는 익명 사용자 3명을 만들며, 동일한 닉네임이어도 권한이 다름을 확인합니다. 테스트 앨범과 사진은 끝날 때 정리하지만 생성된 익명 Auth 사용자 기록은 남습니다. 기본 실행 시 서버 테스트는 건너뜁니다.

## 파일 구조

```text
shared-album/
  index.html                 닉네임 시작
  albums/index.html          내 공유 앨범
  album/index.html           앨범 상세
  assets/                    스타일, 아이콘, 직접 만든 일러스트
  js/app.js                  화면과 사용자 흐름
  js/data.js                 Supabase REST 연동 및 IndexedDB 체험 모드
  js/utils.js                입력·파일 검증과 표시 도우미
  config.js                  공개 프로젝트 연결 설정
  supabase/schema.sql        테이블, RPC, 데이터·파일 접근 정책
  docs/PRD.md                구현 기준 기획서
  docs/DEVELOPMENT.md         실제 작업·검증 기록
  tests/                     기본·브라우저·서버 권한 테스트
  server.mjs                 패키지 없이 실행하는 로컬 서버
  build.mjs                  정적 배포용 빌드
  vercel.json                배포 설정
```

## 구현 참고 자료

- [Supabase 익명 로그인](https://supabase.com/docs/guides/auth/auth-anonymous)
- [비공개 사진 다운로드](https://supabase.com/docs/guides/storage/serving/downloads)
- [저장소 접근 정책](https://supabase.com/docs/guides/storage/security/access-control)
- [저장소 파일 소유권](https://supabase.com/docs/guides/storage/security/ownership)

Google Fonts의 Noto Sans KR을 사용하며, 연결이 안 되는 환경에서는 시스템 글꼴로 표시합니다.
