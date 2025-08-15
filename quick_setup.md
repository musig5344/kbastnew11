# 빠른 테스트 계정 설정 가이드

## 방법 1: 앱에서 직접 생성 (권장)

1. `npm start`로 앱 실행
2. 로그인 화면에서 **"테스트 계정 생성하기"** 버튼 클릭
3. 자동으로 생성되는 계정:
   - **이메일**: admin@kbstar.com
   - **비밀번호**: Admin123!
4. 생성 후 바로 로그인 가능

## 방법 2: Supabase Dashboard에서 직접 생성

1. [Supabase Dashboard](https://app.supabase.com) 접속
2. 프로젝트 선택 → Authentication → Users
3. "Invite user" 버튼 클릭
4. 다음 정보 입력:
   - Email: admin@kbstar.com
   - Password: Admin123!
5. "Send invitation" 클릭
6. 이메일 확인 없이 바로 사용하려면:
   - Authentication → Providers → Email
   - "Confirm email" 옵션 OFF

## 방법 3: SQL로 테스트 데이터 생성

Supabase SQL Editor에서 실행:

```sql
-- profiles 테이블에 직접 데이터 삽입 (Auth 우회)
INSERT INTO profiles (id, email, name, phone)
VALUES (
  gen_random_uuid(),
  'demo@test.com',
  '데모 사용자',
  '010-9999-9999'
);
```

## 테스트 계정 정보

### 메인 관리자
- 이메일: admin@kbstar.com
- 비밀번호: Admin123!

### 추가 테스트 계정
- test1@kbstar.com / Test1234!
- test2@kbstar.com / Test1234!
- user@kbstar.com / User1234!

## 문제 해결

### "User already registered" 오류
- 이미 계정이 존재합니다
- 로그인 화면에서 위 정보로 로그인

### 로그인이 안 되는 경우
1. Supabase Dashboard에서 이메일 확인 설정 확인
2. Authentication → Providers → Email
3. "Confirm email" 옵션 OFF 확인

### 계정은 있는데 비밀번호를 모르는 경우
1. Supabase Dashboard → Authentication → Users
2. 해당 사용자 찾기
3. "Send password reset" 클릭
4. 또는 사용자 삭제 후 재생성