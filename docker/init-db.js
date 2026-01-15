#!/usr/bin/env node
/**
 * Database Initialization Script for Docker
 *
 * Prisma 7에서 db push가 복잡해져서 직접 better-sqlite3로 테이블 생성
 * Admin 사용자만 생성 (시드 데이터 없음)
 */
const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");

const DB_PATH = process.env.DATABASE_PATH || "/app/data/docs-portal.db";

console.log("  → Initializing database at:", DB_PATH);

// 데이터베이스 연결 (없으면 생성)
const db = new Database(DB_PATH);

// WAL 모드 활성화
db.pragma("journal_mode = WAL");

// 테이블 생성 SQL (isFolder 제거됨)
const createTables = `
-- Product 테이블
CREATE TABLE IF NOT EXISTS Product (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  icon TEXT,
  "order" INTEGER DEFAULT 0,
  createdAt TEXT DEFAULT (datetime('now')),
  updatedAt TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS Product_slug_idx ON Product(slug);
CREATE INDEX IF NOT EXISTS Product_order_idx ON Product("order");

-- User 테이블
CREATE TABLE IF NOT EXISTS User (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  password TEXT,
  role TEXT DEFAULT 'EDITOR' CHECK(role IN ('ADMIN', 'EDITOR', 'VIEWER')),
  emailVerified TEXT,
  image TEXT,
  createdAt TEXT DEFAULT (datetime('now')),
  updatedAt TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS User_email_idx ON User(email);

-- Session 테이블
CREATE TABLE IF NOT EXISTS Session (
  id TEXT PRIMARY KEY,
  sessionToken TEXT UNIQUE NOT NULL,
  userId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  expires TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS Session_userId_idx ON Session(userId);

-- Account 테이블
CREATE TABLE IF NOT EXISTS Account (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  provider TEXT NOT NULL,
  providerAccountId TEXT NOT NULL,
  refresh_token TEXT,
  access_token TEXT,
  expires_at INTEGER,
  token_type TEXT,
  scope TEXT,
  id_token TEXT,
  session_state TEXT,
  userId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  UNIQUE(provider, providerAccountId)
);
CREATE INDEX IF NOT EXISTS Account_userId_idx ON Account(userId);

-- Document 테이블
CREATE TABLE IF NOT EXISTS Document (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT DEFAULT '',
  slug TEXT UNIQUE NOT NULL,
  section TEXT,
  sectionOrder INTEGER DEFAULT 0,
  "order" INTEGER DEFAULT 0,
  isFolder INTEGER DEFAULT 0,
  isPublished INTEGER DEFAULT 1,
  createdAt TEXT DEFAULT (datetime('now')),
  updatedAt TEXT DEFAULT (datetime('now')),
  parentId TEXT REFERENCES Document(id) ON DELETE CASCADE,
  productId TEXT NOT NULL REFERENCES Product(id) ON DELETE RESTRICT,
  createdBy TEXT NOT NULL REFERENCES User(id),
  updatedBy TEXT NOT NULL REFERENCES User(id)
);
CREATE INDEX IF NOT EXISTS Document_slug_idx ON Document(slug);
CREATE INDEX IF NOT EXISTS Document_productId_idx ON Document(productId);
CREATE INDEX IF NOT EXISTS Document_parentId_idx ON Document(parentId);
CREATE INDEX IF NOT EXISTS Document_productId_parentId_order_idx ON Document(productId, parentId, "order");
CREATE INDEX IF NOT EXISTS Document_productId_section_sectionOrder_idx ON Document(productId, section, sectionOrder);

-- DocumentVersion 테이블
CREATE TABLE IF NOT EXISTS DocumentVersion (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  title TEXT NOT NULL,
  version INTEGER NOT NULL,
  changeNote TEXT,
  createdAt TEXT DEFAULT (datetime('now')),
  documentId TEXT NOT NULL REFERENCES Document(id) ON DELETE CASCADE,
  updatedBy TEXT NOT NULL REFERENCES User(id)
);
CREATE INDEX IF NOT EXISTS DocumentVersion_documentId_idx ON DocumentVersion(documentId);
CREATE INDEX IF NOT EXISTS DocumentVersion_documentId_version_idx ON DocumentVersion(documentId, version DESC);
`;

// 마이그레이션: 기존 Document 테이블에 section, sectionOrder 컬럼 추가
console.log("  → Running migrations...");
try {
  const tableExists = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='Document'"
    )
    .get();

  if (tableExists) {
    const columns = db.prepare("PRAGMA table_info(Document)").all();
    const hasSection = columns.some((col) => col.name === "section");
    const hasSectionOrder = columns.some((col) => col.name === "sectionOrder");

    if (!hasSection) {
      console.log("  → Adding 'section' column to Document table...");
      db.exec("ALTER TABLE Document ADD COLUMN section TEXT");
    }

    if (!hasSectionOrder) {
      console.log("  → Adding 'sectionOrder' column to Document table...");
      db.exec("ALTER TABLE Document ADD COLUMN sectionOrder INTEGER DEFAULT 0");
    }

    console.log("  ✓ Migrations completed");
  } else {
    console.log("  → Document table not found, will be created");
  }
} catch (migrationError) {
  console.log("  → Migration note:", migrationError.message);
}

// 테이블 생성 실행
console.log("  → Creating tables...");
db.exec(createTables);

// Admin 사용자만 생성
console.log("  → Checking admin user...");

const userCount = db.prepare("SELECT COUNT(*) as count FROM User").get();

if (userCount.count === 0) {
  console.log("  → Creating admin user...");

  const hashedPassword = bcrypt.hashSync("admin1234!", 12);
  const insertUser = db.prepare(`
    INSERT INTO User (id, email, name, password, role)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertUser.run(
    "user_admin",
    "admin@docs.internal",
    "Admin",
    hashedPassword,
    "ADMIN"
  );
  console.log("  → Admin user created: admin@docs.internal / admin1234!");
} else {
  console.log("  → Admin user already exists, skipping...");
}

db.close();
console.log("  ✓ Database initialized successfully (clean - no seed data)");
