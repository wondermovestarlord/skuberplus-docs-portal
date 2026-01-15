# =============================================================================
# Docs Portal - Multi-stage Dockerfile
# =============================================================================
# Stage 1: deps     - 의존성 설치
# Stage 2: builder  - Next.js 빌드
# Stage 3: runner   - 프로덕션 실행
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1: Dependencies
# -----------------------------------------------------------------------------
FROM node:22-alpine AS deps

# 필수 패키지 설치 (native 모듈 빌드용)
RUN apk add --no-cache libc6-compat python3 make g++

WORKDIR /app

# 패키지 파일 복사
COPY package.json package-lock.json ./
COPY prisma ./prisma/

# 의존성 설치 (devDependencies 포함 - 빌드에 필요)
RUN npm ci

# Prisma 클라이언트 생성
RUN npx prisma generate

# -----------------------------------------------------------------------------
# Stage 2: Builder
# -----------------------------------------------------------------------------
FROM node:22-alpine AS builder

WORKDIR /app

# deps 스테이지에서 node_modules 복사
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/prisma ./prisma

# 소스 코드 복사
COPY . .

# 환경 변수 설정 (빌드 시)
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Next.js 빌드 (standalone 모드)
RUN npm run build

# -----------------------------------------------------------------------------
# Stage 3: Runner (Production)
# -----------------------------------------------------------------------------
FROM node:22-alpine AS runner

WORKDIR /app

# 필수 패키지 (better-sqlite3 런타임 의존성)
RUN apk add --no-cache libc6-compat

# 환경 변수
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# 비루트 사용자 생성
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# public 폴더 복사 (정적 파일)
COPY --from=builder /app/public ./public

# standalone 빌드 결과물 복사
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Prisma 관련 파일 복사
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/node_modules/better-sqlite3 ./node_modules/better-sqlite3
COPY --from=builder /app/node_modules/bindings ./node_modules/bindings
COPY --from=builder /app/node_modules/file-uri-to-path ./node_modules/file-uri-to-path
COPY --from=builder /app/node_modules/prebuild-install ./node_modules/prebuild-install

# Seed 스크립트용 추가 모듈
COPY --from=builder /app/node_modules/bcryptjs ./node_modules/bcryptjs
COPY --from=builder /app/node_modules/dotenv ./node_modules/dotenv
COPY --from=builder /app/node_modules/nanoid ./node_modules/nanoid

# 디렉토리 생성 및 권한 설정 (data 디렉토리 포함)
RUN mkdir -p /app/prisma /app/public/uploads /app/docker /app/data
RUN chown -R nextjs:nodejs /app/prisma /app/public/uploads /app/docker /app/data

# Docker 스크립트 복사
COPY --chmod=755 docker/entrypoint.sh /app/entrypoint.sh
COPY docker/init-db.js /app/docker/init-db.js

# 환경변수 파일 복사 (.env)
COPY --from=builder --chown=nextjs:nodejs /app/.env ./.env

# 사용자 전환
USER nextjs

# 포트 노출
EXPOSE 3000

# 헬스체크 (IPv4 명시)
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3000/api/products || exit 1

# 시작 명령
ENTRYPOINT ["/app/entrypoint.sh"]
CMD ["node", "server.js"]
