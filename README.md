# KB Star 관리자 대시보드

## 📋 프로젝트 개요

KB Star 관리자 대시보드는 KISS 원칙에 따라 간소화된 관리자 도구입니다.
핵심 기능 4가지만 제공하여 복잡성을 배제하고 사용하기 쉽게 설계되었습니다.

## ✨ 핵심 기능

1. **회원등록** - 새로운 사용자 생성
2. **계좌개설** - 사용자의 계좌 생성 
3. **수동거래** - 개별 거래 등록
4. **대량거래** - CSV 파일을 통한 거래 일괄 등록

## 🛠 기술 스택

- **Frontend**: React 18 + TypeScript
- **UI Framework**: Ant Design 5
- **Backend**: Supabase (PostgreSQL)
- **Styling**: Styled Components

## 🚀 시작하기

### 설치 및 실행

```bash
# 의존성 설치
npm install

# 개발 서버 실행
npm start
```

브라우저에서 [http://localhost:3000](http://localhost:3000)으로 접속

### 빌드

```bash
# 프로덕션 빌드
npm run build
```

## 📁 프로젝트 구조

```
src/
├── components/          # React 컴포넌트
│   ├── UserForm.tsx        # 회원등록 폼
│   ├── AccountForm.tsx     # 계좌개설 폼  
│   ├── TransactionForm.tsx # 수동거래 폼
│   └── BulkTransactionForm.tsx # 대량거래 폼
├── services/            # API 서비스
│   └── api.ts             # Supabase 연동
├── types/              # TypeScript 타입
│   └── index.ts           # 기본 타입 정의
└── App.tsx             # 메인 앱 컴포넌트
```

## 🎯 사용법

### 1. 회원등록
- 이메일, 이름, 전화번호 입력하여 새 사용자 생성
- 이메일 중복 체크 및 유효성 검사

### 2. 계좌개설  
- 기존 사용자를 선택하여 계좌 생성
- 계좌번호 자동 생성 기능
- 초기 잔액 설정

### 3. 수동거래
- 기존 계좌 선택하여 거래 등록
- 입금/출금 선택
- 잔액 자동 계산 및 검증

### 4. 대량거래
- CSV 파일 업로드로 대량 거래 등록
- CSV 형식: `거래일자,거래유형,거래내용,금액`
- 예시: `2024-01-01,입금,급여,3000000`
- 샘플 CSV 파일 다운로드 제공

## ⚙️ 환경 설정

### Supabase 설정 (필요시)

환경변수 설정:
```bash
REACT_APP_SUPABASE_URL=your_supabase_url
REACT_APP_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## 🗄 데이터베이스 스키마

### 필요한 테이블:
- `profiles` - 사용자 정보
- `accounts` - 계좌 정보  
- `transactions` - 거래 내역

## 📝 주의사항

- React 18 기반으로 개발됨
- TypeScript strict mode 활성화
- 모든 컴파일 에러 해결 완료
- 프로덕션 빌드 성공 검증

## 🔧 트러블슈팅

### 개발 서버 실행 오류
```bash
# 의존성 재설치
rm -rf node_modules package-lock.json
npm install
```

### 빌드 오류
```bash
# TypeScript 체크
npx tsc --noEmit

# ESLint 체크  
npx eslint src --ext .ts,.tsx
```

## ✅ 프로젝트 완성도

- ✅ TypeScript 컴파일 성공 (0 errors)
- ✅ 프로덕션 빌드 성공
- ✅ 개발 서버 정상 실행
- ✅ 모든 컴포넌트 구현 완료
- ✅ Supabase 연동 완료
- ✅ KISS 원칙 준수
