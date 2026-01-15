#!/bin/sh
# =============================================================================
# Docs Portal - Container Entrypoint
# =============================================================================
# 컨테이너 시작 시 실행되는 스크립트
# - 데이터 디렉토리 초기화
# - 데이터베이스 초기화 (better-sqlite3 직접 사용)
# - 초기 시드 데이터
# =============================================================================

set -e

echo "=========================================="
echo " Docs Portal - Starting..."
echo "=========================================="

# -----------------------------------------------------------------------------
# 1. 데이터 디렉토리 확인
# -----------------------------------------------------------------------------
echo "[1/3] Checking data directories..."

DATA_DIR="/app/data"
UPLOADS_DIR="/app/public/uploads"

# 데이터 디렉토리 생성 (없으면)
if [ ! -d "$DATA_DIR" ]; then
    echo "  → Creating data directory..."
    mkdir -p "$DATA_DIR"
fi

if [ ! -d "$UPLOADS_DIR" ]; then
    echo "  → Creating uploads directory..."
    mkdir -p "$UPLOADS_DIR"
fi

echo "  ✓ Data directories ready"

# -----------------------------------------------------------------------------
# 2. 데이터베이스 초기화
# -----------------------------------------------------------------------------
echo "[2/3] Checking database..."

DB_FILE="$DATA_DIR/docs-portal.db"

if [ ! -f "$DB_FILE" ] || [ ! -s "$DB_FILE" ]; then
    echo "  → Database not found or empty, initializing..."

    # 빈 파일 삭제 (있으면)
    rm -f "$DB_FILE" "$DB_FILE-wal" "$DB_FILE-shm"

    # Node.js 스크립트로 데이터베이스 초기화
    DATABASE_PATH="$DB_FILE" node /app/docker/init-db.js

    echo "  ✓ Database initialized"
else
    echo "  ✓ Database exists"
    echo "  → Running migrations on existing database..."
    DATABASE_PATH="$DB_FILE" node /app/docker/init-db.js
    echo "  ✓ Migrations completed"
fi

# -----------------------------------------------------------------------------
# 3. DATABASE_URL 환경변수 설정 (Prisma용)
# -----------------------------------------------------------------------------
export DATABASE_URL="$DB_FILE"
echo "[3/3] Environment info:"
echo "  → NODE_ENV: ${NODE_ENV:-development}"
echo "  → PORT: ${PORT:-3000}"
echo "  → Database: $DB_FILE"
echo "  → DATABASE_URL: $DATABASE_URL"
echo "  → Uploads: $UPLOADS_DIR"

echo "=========================================="
echo " Starting Next.js server..."
echo "=========================================="

# 메인 프로세스 실행 (CMD 전달)
exec "$@"
