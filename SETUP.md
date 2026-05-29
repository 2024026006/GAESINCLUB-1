# 개신클럽 — 설정 가이드

## 1. Supabase 프로젝트 설정

### 1.1 프로젝트 생성
1. https://supabase.com 접속 후 새 프로젝트 생성
2. 프로젝트 이름: `gaesinclub`
3. Region: Northeast Asia (Seoul)

### 1.2 API 키 복사
Settings > API에서 다음 값을 복사:
- `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
- `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`

### 1.3 환경변수 설정
`.env.local` 파일을 열어 위 값으로 교체:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...
SUPABASE_SERVICE_ROLE_KEY=eyJxxx...
```

## 2. 데이터베이스 스키마 실행

1. Supabase Dashboard > SQL Editor 접속
2. `supabase/schema.sql` 파일 내용 전체 복사 후 실행
3. `supabase/seed.sql` 파일 내용 전체 복사 후 실행 (50개 동아리 초기 데이터)

## 3. Supabase Storage 버킷 생성

Storage > New Bucket에서 다음 버킷 생성 (모두 Public):
- `gallery` — 갤러리 사진/영상
- `profiles` — 프로필 이미지
- `clubs` — 동아리 대표 이미지
- `receipts` — 회비 영수증

## 4. Supabase Auth 설정

Authentication > Settings:
- Email Confirmations: **ON**
- Site URL: `http://localhost:3000` (로컬) / Vercel 도메인 (배포 후)

## 5. Realtime 활성화

Database > Replication에서 다음 테이블 활성화:
- `messages`
- `posts`
- `join_requests`
- `event_votes`

## 6. 로컬 개발 실행

```bash
cd gaesinclub
npm install
npm run dev
```

http://localhost:3000 접속

## 7. Vercel 배포

1. GitHub에 코드 푸시
2. Vercel에서 레포지토리 연결
3. Environment Variables에 `.env.local`의 값 등록
4. Deploy

---

## 시드 데이터 주의사항

`supabase/seed.sql`의 동아리 데이터는 `president_id`가 임시값(`00000000-0000-0000-0000-000000000001`)으로 설정되어 있습니다.

실제 운영 시:
1. 관리자 계정으로 회원가입
2. 해당 계정의 UUID를 Supabase Dashboard > Authentication > Users에서 확인
3. seed.sql의 `dummy_president` 값을 실제 UUID로 변경 후 실행
