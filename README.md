# Docs Portal

기술 문서 포털 시스템 - 내부 솔루션에 대한 문서를 관리하고 제공하는 웹 애플리케이션

## 목차

- [주요 기능](#주요-기능)
- [기술 스택](#기술-스택)
- [빠른 시작 (Docker)](#빠른-시작-docker)
- [개발 환경 설정](#개발-환경-설정)
- [관리자 포털 사용법](#관리자-포털-사용법)
- [공개 포털 사용법](#공개-포털-사용법)
- [API 문서](#api-문서)
- [데이터 모델](#데이터-모델)
- [프로젝트 구조](#프로젝트-구조)
- [환경 변수](#환경-변수)
- [보안](#보안)
- [문제 해결](#문제-해결)

---

## 주요 기능

### 공개 포털 (Public)
- **문서 조회**: 제품별 문서를 트리 구조로 탐색
- **섹션 분류**: CAST AI 스타일 섹션별 문서 그룹핑
- **목차(TOC)**: 문서 내 헤딩 기반 자동 목차 생성
- **검색**: 문서 제목 및 내용 전문 검색
- **다크 모드**: 시스템 설정 또는 수동 토글로 테마 전환
- **반응형 UI**: 모바일/태블릿/데스크톱 지원
- **이전/다음 네비게이션**: 문서 간 빠른 이동

### 관리자 포털 (Admin)
- **대시보드**: 제품별 문서 현황 및 통계
- **제품 관리**: 제품 추가/수정/삭제, 아이콘 설정
- **문서 CRUD**: 문서 생성, 수정, 삭제
- **WYSIWYG 에디터**: TipTap 기반 리치 텍스트 편집기
- **마크다운 지원**: 실시간 마크다운 편집 및 미리보기
- **섹션 관리**: 문서 섹션(대분류) 생성 및 관리
- **트리 구조**: 드래그앤드롭으로 문서 순서/계층 변경
- **버전 관리**: 문서 변경 이력 추적 및 롤백
- **이미지 업로드**: 에디터 내 이미지 업로드 지원
- **자동 저장**: 편집 중 임시 저장 기능

---

## 기술 스택

| 분류 | 기술 |
|------|------|
| **프레임워크** | Next.js 16 (App Router, Standalone) |
| **언어** | TypeScript 5 |
| **스타일링** | Tailwind CSS 4, ShadCN/UI |
| **데이터베이스** | SQLite + Prisma 7 (better-sqlite3) |
| **인증** | NextAuth.js v5 (Credentials Provider) |
| **에디터** | TipTap (WYSIWYG) + Marked (마크다운) |
| **UI 컴포넌트** | Radix UI, Lucide Icons |
| **컨테이너** | Docker (Alpine Linux) |

---

## 빠른 시작 (Docker)

### 1. Docker 이미지 빌드

```bash
docker build -t docs-portal:latest .
```

### 2. 컨테이너 실행

```bash
docker run -d \
  --name docs-portal \
  -p 3000:3000 \
  -v $(pwd)/data:/app/data \
  docs-portal:latest
```

### 3. 접속

- **공개 포털**: http://localhost:3000/docs
- **관리자 포털**: http://localhost:3000/admin

### 4. 기본 관리자 계정

```
Email: admin@docs.internal
Password: admin1234!
```

### 영구 데이터 저장소

`data/` 폴더가 영구 볼륨으로 마운트되어 다음 데이터가 보존됩니다:

```
data/
├── docs-portal.db      # SQLite 데이터베이스
└── uploads/            # 업로드된 이미지
```

> 컨테이너를 재빌드/재시작해도 데이터가 유지됩니다.

---

## 개발 환경 설정

### 필수 요구사항

- Node.js 18 이상
- npm 또는 yarn

### 설치

```bash
# 의존성 설치
npm install

# 데이터베이스 설정
npm run db:push

# 초기 데이터 시드 (선택)
npm run db:seed
```

### 개발 서버 실행

```bash
npm run dev
```

http://localhost:3000 에서 확인할 수 있습니다.

### 스크립트

| 명령어 | 설명 |
|--------|------|
| `npm run dev` | 개발 서버 실행 (Turbopack) |
| `npm run build` | 프로덕션 빌드 |
| `npm run start` | 프로덕션 서버 실행 |
| `npm run lint` | ESLint 검사 |
| `npm test` | 테스트 실행 |
| `npm run db:push` | 스키마를 DB에 적용 |
| `npm run db:seed` | 초기 데이터 생성 |
| `npm run db:studio` | Prisma Studio 실행 |

---

## 관리자 포털 사용법

### 1. 로그인

1. http://localhost:3000/admin 접속
2. 이메일과 비밀번호 입력
3. "로그인" 버튼 클릭

### 2. 대시보드

로그인 후 대시보드에서 다음을 확인할 수 있습니다:

- **제품별 문서 현황**: 각 제품의 문서 수, 게시 상태
- **최근 수정 문서**: 최근에 수정된 문서 목록
- **빠른 액션**: 제품 추가, 문서 작성 바로가기

### 3. 제품 관리

#### 제품 추가
1. 대시보드에서 "제품 추가" 버튼 클릭
2. 제품 정보 입력:
   - **이름**: 제품 표시명 (예: Skuber+ Client)
   - **슬러그**: URL 경로 (예: skuber-client)
   - **설명**: 제품 설명
   - **아이콘**: 아이콘 선택 (lucide-icons)
3. "저장" 버튼 클릭

#### 제품 수정/삭제
- 대시보드에서 제품 카드의 설정 아이콘 클릭
- 수정 또는 삭제 선택

### 4. 문서 관리

#### 문서 목록 화면
1. 대시보드에서 제품 카드 클릭
2. 좌측: 문서 트리 (섹션별 그룹핑)
3. 우측: 선택된 문서 미리보기

#### 섹션 추가
1. "섹션 추가" 버튼 클릭
2. 섹션 이름 입력 (예: GETTING STARTED, API REFERENCE)
3. 섹션이 사이드바에 대문자로 표시됨

#### 새 문서 작성
1. "새 문서" 버튼 클릭
2. 문서 정보 입력:
   - **제목**: 문서 제목
   - **슬러그**: URL 경로 (자동 생성)
   - **섹션**: 문서가 속할 섹션 선택
   - **부모 문서**: 하위 문서로 만들 경우 선택
3. 에디터에서 내용 작성
4. "게시" 또는 "임시저장" 버튼 클릭

#### 문서 편집
1. 문서 목록에서 문서 클릭
2. 미리보기 패널에서 "편집" 버튼 클릭
3. 에디터에서 내용 수정
4. "저장" 버튼 클릭

#### 문서 순서/계층 변경 (드래그앤드롭)
1. 문서 항목 좌측의 핸들(⋮⋮) 드래그
2. 원하는 위치에 드롭:
   - **위/아래**: 같은 레벨에서 순서 변경
   - **가운데**: 해당 문서의 하위로 이동
3. 섹션 라벨에 드롭하면 해당 섹션으로 이동

#### 문서 삭제
1. 문서 항목에 마우스 오버
2. 휴지통 아이콘 클릭
3. 확인 다이얼로그에서 "삭제" 클릭

> 하위 문서가 있는 경우 함께 삭제됩니다.

### 5. 에디터 기능

#### 툴바 기능
| 기능 | 단축키 | 설명 |
|------|--------|------|
| 굵게 | Ctrl+B | 텍스트 굵게 |
| 기울임 | Ctrl+I | 텍스트 기울임 |
| 취소선 | Ctrl+Shift+S | 텍스트 취소선 |
| 코드 | Ctrl+E | 인라인 코드 |
| 제목 | - | H1~H6 선택 |
| 목록 | - | 순서/비순서 목록 |
| 체크리스트 | - | 체크박스 목록 |
| 링크 | Ctrl+K | URL 링크 삽입 |
| 이미지 | - | 이미지 업로드/삽입 |
| 코드 블록 | - | 구문 강조 코드 블록 |
| 인용구 | - | 블록 인용 |
| 테이블 | - | 테이블 삽입 |
| 구분선 | - | 가로줄 |

#### 이미지 업로드
1. 툴바에서 이미지 아이콘 클릭
2. 파일 선택 또는 드래그앤드롭
3. 업로드 완료 후 자동 삽입
- 지원 형식: JPG, PNG, GIF, WebP
- 최대 크기: 5MB

#### 마크다운 모드
- 에디터 우측 상단에서 "마크다운" 탭 선택
- 직접 마크다운 문법으로 작성 가능
- 실시간 미리보기 제공

### 6. 버전 관리

#### 버전 이력 확인
1. 문서 편집 화면에서 "버전 이력" 버튼 클릭
2. 변경 이력 목록 확인:
   - 버전 번호
   - 수정 일시
   - 수정자
   - 변경 노트

#### 이전 버전으로 롤백
1. 원하는 버전 선택
2. "이 버전으로 복원" 버튼 클릭
3. 확인 다이얼로그에서 "복원" 클릭

### 7. 비밀번호 변경

1. 우측 상단 사용자 메뉴 클릭
2. "비밀번호 변경" 선택
3. 현재 비밀번호와 새 비밀번호 입력
4. "변경" 버튼 클릭

---

## 공개 포털 사용법

### 1. 문서 홈

http://localhost:3000/docs 접속

- 전체 제품 목록 표시
- 제품 클릭 시 해당 제품의 문서로 이동

### 2. 문서 탐색

#### 사이드바
- **솔루션 선택**: 드롭다운에서 제품 전환
- **섹션별 그룹**: 대문자 라벨로 섹션 구분
- **트리 구조**: 폴더 아이콘으로 펼침/접힘
- **현재 위치**: 활성 문서 하이라이트

#### 문서 본문
- **제목**: 문서 제목 및 최종 수정일
- **본문**: 마크다운 렌더링된 내용
- **목차(TOC)**: 우측에 헤딩 기반 목차 표시

#### 이전/다음 네비게이션
- 화면 하단에 고정
- 이전/다음 문서로 빠르게 이동

### 3. 검색

1. 헤더의 검색 아이콘 클릭 또는 `/search` 접속
2. 검색어 입력
3. 결과에서 원하는 문서 클릭

### 4. 다크 모드

- 헤더의 테마 토글 버튼 클릭
- 시스템 설정 자동 감지 지원

---

## API 문서

### Public API

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/api/products` | 제품 목록 조회 |
| GET | `/api/documents?productId={id}` | 제품별 문서 트리 조회 |
| GET | `/api/documents/{id}` | 문서 상세 조회 |
| GET | `/api/search?q={query}` | 문서 검색 |
| GET | `/api/sidebar/{productSlug}` | 사이드바 데이터 조회 |
| GET | `/uploads/{filename}` | 업로드된 이미지 조회 |

### Admin API (인증 필요)

| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/api/admin/dashboard` | 대시보드 통계 |
| GET | `/api/admin/products` | 제품 목록 |
| POST | `/api/admin/products` | 제품 생성 |
| PATCH | `/api/admin/product/{id}` | 제품 수정 |
| DELETE | `/api/admin/product/{id}` | 제품 삭제 |
| GET | `/api/admin/products/{slug}/documents` | 제품별 문서 목록 |
| GET | `/api/admin/documents` | 문서 조회 (productSlug, docSlug) |
| POST | `/api/admin/documents` | 문서 생성 |
| PATCH | `/api/admin/documents/{id}` | 문서 수정 |
| DELETE | `/api/admin/documents/{id}` | 문서 삭제 |
| PATCH | `/api/admin/documents/{id}/move` | 문서 이동 |
| GET | `/api/admin/documents/{id}/versions` | 버전 이력 조회 |
| POST | `/api/admin/documents/{id}/versions/rollback` | 버전 롤백 |
| POST | `/api/admin/upload` | 이미지 업로드 |
| POST | `/api/admin/user/password` | 비밀번호 변경 |

---

## 데이터 모델

```
┌─────────────┐       ┌─────────────┐       ┌─────────────────┐
│   Product   │──1:N──│  Document   │──1:N──│ DocumentVersion │
│             │       │  (트리구조) │       │                 │
│ - name      │       │ - title     │       │ - content       │
│ - slug      │       │ - content   │       │ - version       │
│ - icon      │       │ - slug      │       │ - changeNote    │
│ - description│      │ - parentId  │       └─────────────────┘
└─────────────┘       │ - section   │
                      │ - sectionOrder│
                      │ - isFolder  │
                      │ - isPublished│
                      │ - order     │
                      └─────────────┘
                             │
                            N:1
                             │
                      ┌─────────────┐
                      │    User     │
                      │             │
                      │ - email     │
                      │ - name      │
                      │ - role      │
                      │ - password  │
                      └─────────────┘
```

---

## 프로젝트 구조

```
src/
├── app/                          # Next.js App Router
│   ├── (public)/                 # 공개 라우트 그룹
│   │   ├── [product]/            # 제품 홈
│   │   │   └── [...slug]/        # 문서 상세
│   │   ├── docs/                 # 문서 홈
│   │   ├── search/               # 검색 페이지
│   │   └── layout.tsx            # 공개 레이아웃
│   ├── admin/                    # 관리자 라우트
│   │   ├── login/                # 로그인 페이지
│   │   ├── docs/[productSlug]/   # 문서 관리
│   │   │   ├── [docSlug]/edit/   # 문서 편집
│   │   │   └── new/              # 새 문서
│   │   ├── products/             # 제품 관리
│   │   └── page.tsx              # 대시보드
│   ├── api/                      # API 라우트
│   │   ├── admin/                # 관리자 API
│   │   ├── auth/                 # NextAuth
│   │   └── ...                   # Public API
│   └── uploads/[...path]/        # 이미지 서빙
├── components/                   # React 컴포넌트
│   ├── editor/                   # TipTap 에디터
│   ├── layout/                   # 레이아웃
│   ├── navigation/               # 네비게이션
│   ├── ui/                       # ShadCN UI
│   └── viewer/                   # 문서 뷰어
├── lib/                          # 유틸리티
│   ├── prisma.ts                 # Prisma 클라이언트
│   └── utils.ts                  # 공통 유틸리티
└── middleware.ts                 # 인증 미들웨어

prisma/
├── schema.prisma                 # 데이터베이스 스키마
└── seed.ts                       # 초기 데이터

data/                             # 영구 데이터 (볼륨)
├── docs-portal.db                # SQLite 데이터베이스
└── uploads/                      # 업로드된 이미지

docker/
├── Dockerfile                    # Docker 이미지 정의
├── entrypoint.sh                 # 컨테이너 시작 스크립트
└── init-db.js                    # DB 초기화 스크립트
```

---

## 환경 변수

```env
# .env
DATABASE_URL="file:./data/docs-portal.db"
AUTH_SECRET="your-secret-key-here"
AUTH_URL="http://localhost:3000"

# IP 화이트리스트 (선택, 쉼표로 구분)
IP_WHITELIST="127.0.0.1,::1,192.168.1.0/24"
```

### 환경 변수 설명

| 변수 | 필수 | 설명 |
|------|------|------|
| `DATABASE_URL` | O | SQLite 데이터베이스 경로 |
| `AUTH_SECRET` | O | NextAuth 암호화 키 (32자 이상 권장) |
| `AUTH_URL` | O | 애플리케이션 URL |
| `IP_WHITELIST` | X | 접근 허용 IP 목록 |

---

## 보안

### 인증
- NextAuth.js Credentials Provider 사용
- 세션 기반 인증 (JWT)
- 비밀번호 bcrypt 해싱

### 역할 기반 접근 제어

| 역할 | 권한 |
|------|------|
| ADMIN | 모든 기능 (제품/문서/사용자 관리) |
| EDITOR | 문서 생성/수정/삭제 |
| VIEWER | 문서 조회만 |

### IP 화이트리스트
- `IP_WHITELIST` 환경 변수로 접근 IP 제한
- CIDR 표기법 지원 (예: 192.168.1.0/24)

### 파일 업로드 보안
- 허용 형식: JPG, PNG, GIF, WebP
- 최대 크기: 5MB
- 파일명 랜덤 생성 (nanoid)

---

## 문제 해결

### 이미지가 표시되지 않음

**원인**: 업로드된 이미지가 영구 볼륨에 없음

**해결**:
```bash
# data/uploads 폴더 확인
ls -la data/uploads/

# Docker 볼륨 마운트 확인
docker inspect docs-portal | grep -A 10 Mounts
```

### 데이터베이스 연결 오류

**원인**: data 폴더 권한 문제

**해결**:
```bash
# 폴더 권한 확인
ls -la data/

# 권한 수정 (필요시)
chmod 777 data/
```

### 로그인 실패

**원인**: 기본 관리자 계정이 없음

**해결**:
```bash
# Prisma Studio에서 사용자 확인
npm run db:studio

# 또는 컨테이너 로그 확인
docker logs docs-portal
```

### 컨테이너 시작 실패

**원인**: 포트 충돌 또는 볼륨 문제

**해결**:
```bash
# 기존 컨테이너 정리
docker stop docs-portal && docker rm docs-portal

# 로그 확인
docker logs docs-portal

# 다른 포트로 실행
docker run -d -p 3001:3000 -v $(pwd)/data:/app/data docs-portal:latest
```

---

## 라이선스

Private - 내부 사용 전용
