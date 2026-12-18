# 성도교회 2027 청년부

공개 공유와 잠금 글을 지원하는 정적 웹사이트입니다. 일정·할 일·일반 게시글과 새 일반 첨부는 로그인 없이 누구나 열고 수정할 수 있습니다. 안부 연락처와 관리자 설정은 임원 로그인으로 접근합니다. 소스와 SQL 변경 이력은 GitHub에, 일정·회의록·연락 기록·화면 설정·첨부자료는 Supabase에 저장됩니다.

## 실행 및 GitHub Pages 배포

- 로컬에서 저장소 루트에 들어가 `python -m http.server 8000`을 실행하고 `http://localhost:8000`을 엽니다. 브라우저는 고정 버전의 Supabase JS 모듈을 CDN에서 받아옵니다.
- GitHub 저장소 Settings → Pages → Build and deployment에서 **Deploy from a branch**, **main**, **/(root)**를 선택하고 저장합니다. 배포가 끝나면 **Visit site**를 엽니다.
- `config.js`에는 Supabase 프로젝트 URL과 브라우저용 publishable key만 둡니다. 빌드 단계는 필요 없습니다.

## Supabase 설정

기존 운영 프로젝트에 적용된 스키마입니다. 새 프로젝트를 연결할 때는 SQL Editor에서 아래 순서로 실행합니다.

1. `schema.sql` — 임원 명부와 안부 기록
2. `shared-schedules.sql` — 기존 공개 일정 테이블의 호환용 스키마. 새 환경에서도 다음 전환 SQL까지 연속 적용합니다.
3. `supabase/portal.sql` — 임원 일정·메모·첨부·꾸미기와 비공개 Storage
4. `supabase/attachment-types.sql` — 문서 형식 추가
5. `supabase/board.sql` — 연도별 게시판과 블로그형·카드형 꾸미기
6. `supabase/season.sql` — 계절 배너 선택
7. `supabase/weather.sql` — 관리자 수동 날씨 장식
8. `supabase/private-cutover.sql` — 이전 공개 일정의 보관 처리
9. `supabase/open-portal.sql`, `supabase/password-edit.sql`, `supabase/password-publication.sql`, `supabase/open-theme.sql` — 공개 일정과 비밀번호 글
10. `supabase/password-officer-read.sql` — 승인된 임원의 잠금 글 열람

Authentication 설정에서 공개 회원가입을 끕니다. 사용자에게는 고유 이메일과 비밀번호를 사용하도록 하고 테스트 계정도 서로 다른 이메일을 사용합니다.

## 임원 등록과 회수

Supabase **Authentication → Users → Add user**에서 계정을 만든 후 사용자 UID를 복사합니다. 첫 관리자는 SQL Editor에서 다음을 실행합니다.

```sql
insert into public.officers (user_id) values ('관리자-사용자-UUID') on conflict do nothing;
insert into public.portal_admins (user_id) values ('관리자-사용자-UUID') on conflict do nothing;
```

관리자는 홈페이지 **설정 → 임원 접근 관리**에서 Auth 계정의 UID로 임원 권한을 부여하거나 회수할 수 있습니다. 회수하면 즉시 새 데이터 요청이 차단됩니다. 사용자 기기에 이미 저장한 파일이나 데이터를 회수할 수는 없습니다. Supabase Auth에서도 필요에 따라 해당 계정을 비활성화하고 세션을 회수하세요. 로그인 후 **설정 → 계정 설정**에서 본인 비밀번호를 변경할 수 있습니다.

## 첨부 및 백업

- 자료함과 행사·회의록 첨부는 파일당 최대 20MB입니다. 이미지 미리보기, PDF, Word(`.doc/.docx`), 한글(`.hwp/.hwpx`), Excel(`.xls/.xlsx`), CSV와 공유 링크를 지원합니다. 첨부자료에서 JPEG·PNG·WebP·GIF를 게시판처럼 미리 볼 수 있습니다.
- `youth-private` Storage 버킷은 비공개입니다. 업로드·다운로드 요청은 로그인과 임원 권한을 검사합니다. 공유 링크 자체의 접근 권한은 원본 서비스에서 관리합니다.
- 관리자 화면 **설정 → 데이터 백업**에서 운영 테이블과 현재 첨부·배너 객체가 포함된 ZIP을 내려받을 수 있습니다. 128MB 한도이며 Auth 계정 비밀번호, 세션, 스키마를 포함하지 않습니다. ZIP은 제한된 위치에 보관합니다.
- 프로젝트의 **Database → Backups**에서 데이터베이스 백업을 관리하고, Storage 객체는 별도로 내보내 접근 제한 위치에 보관합니다. 복원 시 DB와 첨부 객체를 함께 복원한 뒤 RLS와 버킷의 비공개 설정을 확인합니다.
- GitHub에는 실제 연락처, 엑셀, 비공개 첨부, 데이터 내보내기, 데이터베이스 비밀번호와 서버 키를 커밋하지 않습니다.
- Notion 이전은 원본 페이지 ID를 `source_id`로 사용합니다. 같은 ID를 다시 이전할 때는 기존 수정 내용을 덮어쓰지 않습니다. 확인이 필요한 파일과 개인정보는 승인 후 Supabase에 직접 저장합니다.

## 확인 방법

- 휴대폰 너비에서 로그인 후 월 이동 버튼을 눌러 캘린더와 목록의 월이 함께 바뀌는지 확인합니다.
- 별도 브라우저 세션에서 두 임원 계정으로 접속해 일정과 안부 기록을 수정하고 변경이 새로고침 없이 표시되는지 확인합니다.
- 동일한 안부 기록을 두 창에서 열고 차례로 저장합니다. 두 번째 창에서 충돌 안내가 표시되어야 합니다.
- 미승인 계정으로 접속해 화면과 첨부에 접근할 수 없는지 확인합니다. 일반 임원 계정에는 화면 꾸미기 및 접근 관리 메뉴가 표시되지 않습니다.

## 비밀번호 글과 파일

**비밀번호 글·파일 → 새 비밀번호 글**에서 공개 제목을 작성한 후 내용과 최대 4MB 파일을 잠글 수 있습니다. 일반 접속용 본문·첨부는 브라우저에서 암호화해 저장합니다. 승인된 임원용 사본은 Supabase의 별도 RLS 테이블에 저장되며, 임원은 비밀번호 없이 읽을 수 있습니다. 동일한 비밀번호로 다른 기기에서도 열고 수정할 수 있습니다. 서버에서 비밀번호를 복구할 수 없으므로 저장 시 14자 이상을 사용하세요. 제목은 공개됩니다. 이 기능으로 저장한 데이터는 브라우저의 일반 운영 ZIP과 별도로 Supabase 전체 데이터베이스 백업에 포함됩니다.

## 내 블로그 꾸미기

임원 로그인 후 상단 **꾸미기**를 엽니다. Supabase에서 `supabase/private-blog-customizer.sql`을 적용합니다. 설정은 사용자별 `portal_blog_preferences`, 이미지는 `youth-blog-private`에 비공개로 보관됩니다. 기존 공용 테마 사본은 `portal_internal.blog_theme_backup_before_customizer`에 있습니다.

스프라이트 입력은 `pet.json`과 `spritesheet.png` 두 파일입니다. 예시 JSON은 `{"frames":[{"x":0,"y":0,"w":32,"h":32}],"animations":{"idle":[0],"move":[0]},"fps":8}`입니다. 이미지당 5MB, 계정당 16개까지 지원합니다.
