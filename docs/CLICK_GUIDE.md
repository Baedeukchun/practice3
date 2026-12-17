# Shared-Album 제출까지: 클릭 순서 안내

Windows + Chrome 기준. 이미 로그인한 서비스의 가입 단계는 건너뛴다. 외부 서비스 버튼 이름은 화면 개편에 따라 조금 다를 수 있다. 괄호 안의 영어 이름을 함께 찾는다. 이 문서는 실행 안내이며, 실제 서버 연결·배포·제출이 완료되었다는 뜻은 아니다.

## Step 1. 작업 폴더 열기

1. 키보드에서 Windows 키와 E를 함께 눌러 파일 탐색기를 연다.
2. 탐색기 위쪽 주소창을 누르고 아래 경로를 붙여 넣은 다음 Enter를 누른다.

```text
C:\Users\bcmch\OneDrive\문서\ChatGPT\인프기 어싸 3\shared-album
```

3. `index.html`, `config.js`, `README.md`가 보이는지 확인한다. 확장자가 안 보이면 탐색기 보기 → 표시 → 파일 확장명을 켠다.
4. 탐색기는 닫지 말고 둔다.
5. Chrome을 켠다. Supabase, GitHub, Vercel을 각각 다른 탭으로 열어 작업한다.
6. 수업 제출 페이지도 열어 정확한 마감 시각과 파일명·제출 형식을 확인한다.

## Step 2. Supabase 프로젝트 생성

1. Chrome 주소창에 `https://supabase.com/dashboard`를 입력하고 Enter를 누른다.
2. 로그인 화면이면 로그인한다. 계정이 없다면 가입을 완료한다.
3. 대시보드에서 New project를 누른다.
4. 조직(Organization)을 선택한다. 조직이 없으면 New organization으로 개인 조직을 만든 후 돌아온다.
5. Project name에 `shared-album`을 입력한다.
6. Database password에 비밀번호를 설정하고 본인이 다시 찾을 수 있는 곳에 보관한다. 이 비밀번호는 앱의 config.js에 입력하는 값이 아니다.
7. Region에서 한국과 가까운 제공 지역을 선택한다.
8. Create new project 또는 Create project를 누른다.
9. 프로젝트 대시보드가 준비될 때까지 기다린다.

확인: 프로젝트 이름이 shared-album으로 표시된다.

## Step 3. 닉네임 방식에 필요한 익명 인증 켜기

1. 해당 Supabase 프로젝트에서 왼쪽 Authentication을 누른다.
2. Sign In / Providers 또는 로그인 제공자 설정을 연다.
3. Anonymous Sign-Ins 또는 Allow anonymous sign-ins 항목을 찾는다.
4. 스위치를 켠다.
5. Save 또는 Save changes가 있으면 누른다.
6. 같은 화면에 다시 들어가 설정이 켜져 있는지 확인한다.

화면에서 항목을 못 찾으면 공식 안내의 Enable anonymous sign-ins 링크로 설정 화면을 연다: https://supabase.com/docs/guides/auth/auth-anonymous

## Step 4. 준비된 SQL로 데이터베이스와 저장소 만들기

1. Windows 파일 탐색기로 돌아간다.
2. `shared-album` 안의 `supabase` 폴더를 연다.
3. `schema.sql`을 마우스 오른쪽 버튼으로 누르고 연결 프로그램 → 메모장 또는 VS Code를 선택한다.
4. 편집기 안을 누르고 Ctrl+A, Ctrl+C를 차례로 눌러 전체 내용을 복사한다.
5. Chrome의 Supabase 탭으로 돌아간다.
6. 왼쪽 SQL Editor를 누른다.
7. New query 또는 새 쿼리를 만드는 + 버튼을 누른다.
8. 비어 있는 SQL 입력 칸을 누르고 Ctrl+V를 누른다.
9. Run을 누른다.
10. 오류 없이 완료되었다는 결과를 확인한다. 결과 행이 없다는 안내는 테이블 생성 같은 명령에서는 정상일 수 있다.
11. 왼쪽 Table Editor에서 `profiles`, `albums`, `album_members`, `photos`, `join_attempts`가 생겼는지 확인한다.
12. 왼쪽 Storage를 누르고 `album-photos`가 있으며 Public이 꺼진 비공개 버킷인지 확인한다.

오류가 나오면 오류 문구 전체를 복사해 기록한다. 이 초기 스크립트는 한 번 실행하는 용도이므로 성공 후 반복 실행하지 않는다.

## Step 5. URL과 공개 키 확인해서 앱에 넣기

1. Supabase 프로젝트 위쪽의 Connect 버튼을 누른다.
2. Project URL과 publishable key가 표시되는 연결 정보 화면을 찾는다. 프레임워크 선택이 있다면 브라우저용 JavaScript 정보를 확인한다.
3. URL을 복사한다. 형태는 `https://프로젝트식별자.supabase.co`다.
4. Publishable key를 복사한다. 특정 키를 찾기 어렵다면 Project Settings → API Keys에서 확인한다.
5. 파일 탐색기로 돌아와 `shared-album/config.js`를 메모장 또는 VS Code로 연다.
6. `supabaseUrl: ''`의 작은따옴표 안에 URL을 넣는다.
7. `supabaseKey: ''`의 작은따옴표 안에 publishable key를 넣는다.
8. Ctrl+S로 저장한다. 파일 이름을 바꾸거나 `.txt`를 붙이지 않는다.

```js
export const config = {
  supabaseUrl: 'https://여기에-실제-프로젝트-주소.supabase.co',
  supabaseKey: '여기에-실제-publishable-key',
};
```

이 예시 문자열을 그대로 입력하지 말고 본인 프로젝트 값을 넣는다. Database password, secret key, service_role key는 넣지 않는다. URL과 공개 키는 Vercel 단계에서도 사용하므로 Supabase 탭을 열어 둔다.

## Step 6. 내 컴퓨터에서 실제 공유 모드 실행

1. 파일 탐색기에서 `shared-album` 폴더로 이동한다.
2. 주소창을 누르고 `powershell`을 입력한 다음 Enter를 누른다.
3. 열린 PowerShell에 `node server.mjs`를 입력하고 Enter를 누른다.
4. `Shared-Album: http://localhost:3000`이라는 안내가 나오는지 확인한다.
5. Chrome 새 탭에서 `http://localhost:3000`을 연다.
6. 이전 체험 모드 화면이 남아 있으면 Ctrl+Shift+R로 새로고침한다.
7. 상단의 체험 모드 안내가 사라졌는지 확인한다.
8. 닉네임 칸에 이름을 입력하고 '우리의 추억 시작하기'를 누른다.
9. '앨범 만들기'를 누른다.
10. 제목과 소개를 적고 모달 안의 '앨범 만들기'를 누른다.
11. '사진 올리기'를 눌러 JPEG·PNG·WebP 파일을 선택하고 열기를 누른다.
12. 사진이 보이면 페이지를 새로고침하고 여전히 보이는지 확인한다.

PowerShell 창은 서버 실행 중이므로 닫지 않는다. 이미 실행 중인 서버로 포트 사용 오류가 나면 먼저 기존 `http://localhost:3000`을 확인한다. 기존 PowerShell에서 Ctrl+C로 서버를 종료한 뒤 다시 실행할 수 있다. node를 찾을 수 없다고 나오면 오류 문구를 기록하고 Node 설치·경로를 확인한다.

## Step 7. 두 브라우저 세션으로 공유 확인

1. 일반 Chrome 창에서 앨범의 '친구 초대'를 누른다.
2. 참여 코드 옆 '복사'를 누른다.
3. Ctrl+Shift+N을 눌러 시크릿 창을 연다. 시크릿 탭만 새로 여는 것이 아니라 일반 창과 구분된 세션을 만든다.
4. 시크릿 창에서 `http://localhost:3000`을 연다.
5. 친구 역할의 닉네임을 입력하고 시작한다.
6. 내 앨범 화면의 '코드로 참여'를 누른다.
7. 코드를 붙여 넣고 '앨범 참여하기'를 누른다.
8. 첫 사용자가 올린 사진이 보이는지 확인한다.
9. 시크릿 창에서도 사진을 한 장 올린다.
10. 일반 창으로 돌아가 앨범의 '새로고침'을 누른다.
11. 친구가 올린 사진이 보이는지 확인한다.
12. 사진을 눌러 확대하고 '다운로드'를 누른다. Chrome 다운로드 목록에서 내려받은 파일을 열어본다.
13. 친구 역할에서는 본인 사진만 삭제할 수 있고, 앨범 생성자는 모든 사진과 앨범 정보를 관리할 수 있는지 확인한다.
14. 독립된 다른 브라우저 또는 새로 격리한 세션에서 코드 참여 없이 앨범 URL을 열었을 때 사진이 보이지 않는지 확인한다. Chrome 시크릿 창끼리는 세션을 공유할 수 있으므로 세 번째 사용자는 다른 브라우저를 사용하는 편이 명확하다.
15. PowerShell을 하나 더 열고 아래 명령으로 실제 서버 통합 테스트도 실행한다.

```powershell
$env:RUN_CLOUD_TESTS='1'
node --test tests/cloud.test.mjs
```

건너뜀(SKIP)이 아니라 통과인지 확인한다. 오류가 나면 오류를 해결한 뒤 다음 단계로 진행한다. 이 테스트가 만드는 익명 Auth 사용자 기록은 남는다.

## Step 8. GitHub 저장소 생성

1. Chrome 새 탭에서 `https://github.com`을 열고 로그인한다.
2. 오른쪽 위 + 버튼을 누르고 New repository를 누른다. 또는 `https://github.com/new`로 이동한다.
3. Repository name에 `shared-album`을 입력한다.
4. Description에는 서비스 소개 한 줄을 적는다.
5. 수업에 비공개 요구가 없다면 평가자가 쉽게 열 수 있도록 Public을 선택할 수 있다. Private이면 평가자의 접근 권한을 별도로 준비한다.
6. Add a README, .gitignore, License 자동 생성은 선택하지 않는다. 준비된 파일을 올린다.
7. Create repository를 누른다.

## Step 9. GitHub에 앱 파일 업로드

1. 비어 있는 저장소의 uploading an existing file 링크를 누른다. 파일 목록이 있는 저장소라면 Add file → Upload files를 누른다.
2. Windows 파일 탐색기에서 `shared-album` 폴더를 연다.
3. 아래 항목만 선택한다. Ctrl을 누른 채 항목을 클릭하면 여러 개를 고를 수 있다. `.gitignore`가 안 보이면 숨긴 항목 표시도 확인한다.

```text
album/
albums/
assets/
docs/
js/
supabase/
tests/
.gitignore
build.mjs
config.js
index.html
package.json
README.md
server.mjs
vercel.json
```

4. 선택한 항목들을 GitHub 업로드 화면으로 끌어 놓는다. `shared-album` 바깥 폴더 자체를 올리지 않는다.
5. 업로드가 끝날 때까지 기다린다. `dist`, `test-results`, 비밀 환경변수 파일은 수동 업로드에서도 직접 제외한다.
6. Commit message에 `Initial Shared-Album implementation`을 적는다.
7. 본인 과제용 새 저장소의 기본 브랜치에 반영하도록 선택하고 Commit changes를 누른다. 화면에서 제안 브랜치로 올리도록 선택했다면 PR을 거쳐 기본 브랜치에 반영해야 한다.
8. 저장소 첫 화면에 `index.html`, `package.json`, `vercel.json`, `README.md`가 바로 보이는지 확인한다.
9. 주소창의 저장소 URL을 복사해서 보관한다.

웹 업로드는 .gitignore만으로 제외 처리가 되었다고 가정하지 않고 선택 항목을 직접 확인한다.

## Step 10. Vercel 프로젝트 만들고 배포

1. 새 Chrome 탭에서 `https://vercel.com`을 연다.
2. Log In 또는 Sign Up에서 GitHub 계정으로 로그인한다.
3. 대시보드에서 Add New… → Project를 누른다.
4. Import Git Repository 목록에서 본인 `shared-album` 저장소를 찾는다.
5. 저장소가 안 보이면 GitHub 연결·설치 또는 Configure GitHub App 메뉴에서 해당 저장소 접근을 허용한 뒤 목록으로 돌아온다.
6. 저장소 옆 Import를 누른다.
7. Project Name은 `shared-album` 또는 사용 가능한 이름을 입력한다.
8. Framework Preset은 Other를 선택한다.
9. Step 9 방식으로 올렸다면 Root Directory는 기본값 `./`를 유지한다.
10. Build and Output Settings를 열어 Build Command가 `node build.mjs`, Output Directory가 `dist`인지 확인한다. vercel.json 값이 적용된다면 중복 변경하지 않는다.
11. Environment Variables 영역을 연다.
12. 첫 변수 이름에 `SUPABASE_URL`, 값에 Supabase 프로젝트 URL을 입력한다.
13. Add More 또는 Add Another를 눌러 두 번째 변수 이름에 `SUPABASE_PUBLISHABLE_KEY`, 값에 publishable key를 입력한다.
14. 환경 선택이 있으면 Production을 포함한다.
15. Deploy를 누른다.
16. 완료 화면이 나올 때까지 기다린다. 실패하면 Build Logs를 열어 오류를 기록한다.
17. Visit 또는 생성된 도메인을 눌러 사이트를 연다.
18. 프로젝트의 대표 Production 도메인 주소를 복사해 보관한다. 미리보기 전용 주소 대신 제출용 대표 주소를 사용한다.

환경변수를 나중에 추가·수정했다면 Settings → Environment Variables → 저장 후 Deployments에서 새로 배포(Redeploy)해야 반영된다.

## Step 11. 배포 주소로 PC와 휴대폰 테스트

1. PC에서 배포한 `https://...vercel.app` 주소를 연다.
2. 체험 모드 문구가 없는지 확인한다.
3. 닉네임 입력 후 시연용 앨범을 만들고 사진을 올린다.
4. 친구 초대 → 초대 링크 옆 복사를 누른다.
5. 링크를 휴대폰으로 보내고 휴대폰 브라우저에서 연다. localhost 주소를 보내지 않는다.
6. 휴대폰에서 닉네임을 입력하고 앨범 참여를 완료한다.
7. PC 사진이 보이는지 확인하고 휴대폰에서도 사진을 올린다.
8. PC에서 앨범 새로고침을 눌러 휴대폰 사진을 확인한다.
9. 휴대폰에서 사진을 눌러 다운로드한다. 새 창으로 열리면 브라우저 공유 메뉴의 이미지 저장 기능을 확인한다.
10. 시크릿 창에서 대표 배포 주소를 열어 Vercel 계정 로그인 없이 웹사이트 시작 페이지가 보이는지 확인한다. 외부 접근이 막히면 Vercel 프로젝트 Settings → Deployment Protection에서 제출용 도메인의 접근 설정을 확인한다.
11. Supabase Authentication의 URL Configuration에서 Site URL을 대표 배포 주소로 맞추고 저장한다. 익명 인증은 이메일 리디렉션을 사용하지 않지만 프로젝트의 대표 주소를 일치시킨다.
12. 닉네임 시작·내 앨범·앨범 상세 화면을 각각 열어 Windows+Shift+S로 캡처하고 파일로 저장한다.

## Step 12. README와 최종 보고서 정리

1. `shared-album/README.md`를 편집기로 연다.
2. `배포 URL: 아직 배포하지 않음` 부분을 실제 대표 배포 URL로 바꾸고 저장한다.
3. `docs/DEVELOPMENT.md`를 열고 이후 실제로 수행한 서버 테스트·배포 결과와 발견한 오류·해결 내용을 추가한다.
4. 문서의 '아직 확인하지 않은 항목' 중 완료된 내용을 사실에 맞게 수정한다.
5. 최종 배포 URL을 보고서에도 넣는다.
6. PRD와 실제 기능이 일치하는지 대조하고 상위 `PRD.md`와 `docs/PRD.md`를 맞춘다.
7. GitHub 저장소에서 Add file → Upload files로 수정한 파일을 같은 경로에 올린다. `docs` 파일은 로컬에서 docs 폴더째 올리거나 GitHub의 docs 폴더 안에서 업로드해 경로를 유지한다.
8. Commit changes를 누른다.
9. Vercel Deployments에서 최신 변경의 배포 성공을 확인한다.

## Step 13. 최종 PDF 준비

1. PRD, GitHub URL, Vercel URL, 실제 검증 결과를 최종 확인한다.
2. PRD PDF와 AI 개발 보고서 PDF를 만든다. 보고서는 PRD 뒤에 합쳐도 된다.
3. PDF 제작을 Codex에 맡길 경우 '최종 PRD와 AI 개발 보고서를 제출용 PDF로 만들어줘'라고 요청하고 GitHub·배포 URL과 이름·학번 등 수업 필수 표기를 함께 전달한다. Markdown 파일의 확장자만 PDF로 바꾸지 않는다.
4. 직접 제작할 경우 Word 등 문서 편집기에서 새 문서를 열고 최종 원문을 옮긴 후 제목·목록·표 서식을 적용한다. 파일 → 다른 이름으로 저장 또는 내보내기에서 PDF 형식을 선택한다. 화면은 설치된 편집기에 따라 다르다.
5. 생성된 PDF를 더블클릭해 열고 첫 페이지부터 마지막 페이지까지 확인한다.
6. 한글, 표, 페이지 나눔, 대표 프롬프트 3개 이상, 오류 해결 기록, 배포 URL이 누락되지 않았는지 확인한다.
7. PDF 안의 저장소·배포 링크를 눌러 본다.
8. 수업 파일명 규칙에 맞게 파일 이름을 정한다.

## Step 14. 과제 제출

1. 학교 LMS 또는 과제 제출 사이트에 로그인한다.
2. 해당 과목 → Assignment 3 과제 페이지를 연다.
3. 제출하기 또는 제출물 추가 버튼을 누른다. 실제 LMS 버튼명에 맞춰 진행한다.
4. 파일 추가·업로드 영역에서 최종 PRD PDF를 선택한다.
5. AI 보고서가 별도 PDF라면 함께 선택한다.
6. 링크 입력 칸 또는 제출 설명 칸에 다음 두 줄을 적고 실제 URL을 붙여 넣는다.

```text
GitHub 저장소: https://github.com/본인아이디/shared-album
Vercel 배포: https://본인-대표주소.vercel.app
```

7. 업로드된 파일 이름과 두 링크를 확인한다.
8. 제출 또는 최종 제출 버튼을 누른다. 저장만 하고 끝내지 않는다.
9. 제출 완료·제출 시각이 표시되는지 확인한다.
10. 제출된 파일을 열 수 있으면 다시 열어 최종본인지 확인한다.
11. 제출 완료 화면을 캡처해 보관한다.

## 공식 안내

- Supabase 새 프로젝트 흐름: https://supabase.com/docs/guides/getting-started/quickstarts/reactjs
- Supabase 익명 인증: https://supabase.com/docs/guides/auth/auth-anonymous
- Supabase URL·공개 키: https://supabase.com/docs/guides/getting-started/api-keys
- GitHub 저장소 생성: https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository
- GitHub 파일 업로드: https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
- Vercel 프로젝트 생성: https://vercel.com/docs/projects/managing-projects
- Vercel 환경변수 변경: https://vercel.com/academy/vercel-foundations/vercel-settings
