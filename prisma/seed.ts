import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import path from "path";

/**
 * Prisma 7 - better-sqlite3 adapter 설정
 *
 * Prisma 7에서는 adapter factory를 PrismaClient에 직접 전달
 * URL 형식: file:./path/to/db 또는 절대 경로
 */
const dbPath = path.resolve(__dirname, "dev.db");
const adapter = new PrismaBetterSqlite3({ url: `file:${dbPath}` });

const prisma = new PrismaClient({ adapter });

/**
 * Seed 데이터 스크립트
 *
 * 초기 데이터 생성:
 * - 3개 제품 (Skuber+ Client, 옵저버빌리티, 옵티마이즈)
 * - 관리자 계정 (admin@docs.internal)
 * - 샘플 문서
 *
 * @see 04-erd.md - 3.1 Product 초기 데이터
 */
async function main() {
  console.log("🌱 Seeding database...");

  // =========================================================================
  // 1. 제품 생성
  // =========================================================================
  console.log("📦 Creating products...");

  const products = await Promise.all([
    prisma.product.upsert({
      where: { slug: "skuber-client" },
      update: {},
      create: {
        name: "Skuber+ Client",
        slug: "skuber-client",
        description: "Kubernetes 클러스터 관리 클라이언트",
        icon: "🚀",
        order: 1,
      },
    }),
    prisma.product.upsert({
      where: { slug: "observability" },
      update: {},
      create: {
        name: "옵저버빌리티",
        slug: "observability",
        description: "모니터링 및 로깅 솔루션",
        icon: "📊",
        order: 2,
      },
    }),
    prisma.product.upsert({
      where: { slug: "optimize" },
      update: {},
      create: {
        name: "옵티마이즈",
        slug: "optimize",
        description: "리소스 최적화 솔루션",
        icon: "⚡",
        order: 3,
      },
    }),
  ]);

  console.log(`  ✓ Created ${products.length} products`);

  // =========================================================================
  // 2. 관리자 계정 생성
  // =========================================================================
  console.log("👤 Creating admin user...");

  const hashedPassword = await bcrypt.hash("admin1234!", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@docs.internal" },
    update: {},
    create: {
      email: "admin@docs.internal",
      name: "Admin",
      password: hashedPassword,
      role: Role.ADMIN,
    },
  });

  console.log(`  ✓ Created admin user: ${admin.email}`);

  // =========================================================================
  // 3. 샘플 문서 생성
  // =========================================================================
  console.log("📄 Creating sample documents...");

  // Skuber+ Client 문서
  await prisma.document.upsert({
    where: { slug: "skuber-client/getting-started" },
    update: {},
    create: {
      title: "시작하기",
      slug: "skuber-client/getting-started",
      content: `# 시작하기

Skuber+ Client를 시작하는 방법을 안내합니다.

## 설치

\`\`\`bash
npm install skuber-client
\`\`\`

## 빠른 시작

\`\`\`typescript
import { SkuberClient } from 'skuber-client';

const client = new SkuberClient({
  apiServer: 'https://k8s.example.com',
});
\`\`\`
`,
      isFolder: false,
      isPublished: true,
      order: 1,
      productId: products[0].id,
      createdBy: admin.id,
      updatedBy: admin.id,
    },
  });

  // 설치 가이드 폴더
  const installGuide = await prisma.document.upsert({
    where: { slug: "skuber-client/installation" },
    update: {},
    create: {
      title: "설치 가이드",
      slug: "skuber-client/installation",
      content: "",
      isFolder: true,
      isPublished: true,
      order: 2,
      productId: products[0].id,
      createdBy: admin.id,
      updatedBy: admin.id,
    },
  });

  // 하위 문서
  await prisma.document.upsert({
    where: { slug: "skuber-client/installation/requirements" },
    update: {},
    create: {
      title: "시스템 요구사항",
      slug: "skuber-client/installation/requirements",
      content: `# 시스템 요구사항

## 지원 환경

- Node.js 18 이상
- Kubernetes 1.25 이상

## 권장 사양

- 메모리: 4GB 이상
- CPU: 2코어 이상
`,
      isFolder: false,
      isPublished: true,
      order: 1,
      parentId: installGuide.id,
      productId: products[0].id,
      createdBy: admin.id,
      updatedBy: admin.id,
    },
  });

  // Docker 설치 문서
  await prisma.document.upsert({
    where: { slug: "skuber-client/installation/docker" },
    update: {},
    create: {
      title: "Docker로 설치하기",
      slug: "skuber-client/installation/docker",
      content: `# Docker로 설치하기

Docker를 사용하여 Skuber+ Client를 실행하는 방법입니다.

## Docker 이미지 받기

\`\`\`bash
docker pull wondermove/skuber-client:latest
\`\`\`

## 컨테이너 실행

\`\`\`bash
docker run -d \\
  --name skuber-client \\
  -p 8080:8080 \\
  -v ~/.kube:/root/.kube \\
  wondermove/skuber-client:latest
\`\`\`

## 환경 변수

| 변수 | 설명 | 기본값 |
|------|------|--------|
| \`KUBE_CONFIG\` | kubeconfig 경로 | \`~/.kube/config\` |
| \`LOG_LEVEL\` | 로그 레벨 | \`info\` |
`,
      isFolder: false,
      isPublished: true,
      order: 2,
      parentId: installGuide.id,
      productId: products[0].id,
      createdBy: admin.id,
      updatedBy: admin.id,
    },
  });

  // API Reference
  await prisma.document.upsert({
    where: { slug: "skuber-client/api-reference" },
    update: {},
    create: {
      title: "API 레퍼런스",
      slug: "skuber-client/api-reference",
      content: `# API 레퍼런스

Skuber+ Client의 주요 API를 설명합니다.

## SkuberClient

메인 클라이언트 클래스입니다.

### Constructor

\`\`\`typescript
new SkuberClient(options: SkuberClientOptions)
\`\`\`

### Methods

#### getPods()

현재 네임스페이스의 Pod 목록을 조회합니다.

\`\`\`typescript
const pods = await client.getPods();
console.log(pods);
\`\`\`

#### getDeployments()

Deployment 목록을 조회합니다.

\`\`\`typescript
const deployments = await client.getDeployments({
  namespace: 'production'
});
\`\`\`

## 아키텍처

\`\`\`mermaid
flowchart TB
    A[SkuberClient] --> B[API Server]
    B --> C[Kubernetes API]
    C --> D[etcd]
\`\`\`
`,
      isFolder: false,
      isPublished: true,
      order: 3,
      productId: products[0].id,
      createdBy: admin.id,
      updatedBy: admin.id,
    },
  });

  // 옵저버빌리티 문서
  await prisma.document.upsert({
    where: { slug: "observability/overview" },
    update: {},
    create: {
      title: "개요",
      slug: "observability/overview",
      content: `# 옵저버빌리티 개요

옵저버빌리티 솔루션은 Kubernetes 클러스터의 모니터링, 로깅, 트레이싱을 통합 제공합니다.

## 주요 기능

- **메트릭 수집**: Prometheus 기반 메트릭 수집
- **로그 관리**: Loki를 활용한 로그 중앙화
- **트레이싱**: Jaeger 분산 추적
- **대시보드**: Grafana 통합 대시보드

## 아키텍처

\`\`\`mermaid
flowchart LR
    A[Application] --> B[Prometheus]
    A --> C[Loki]
    A --> D[Jaeger]
    B --> E[Grafana]
    C --> E
    D --> E
\`\`\`

## 시작하기

1. Helm 차트 설치
2. ServiceMonitor 설정
3. 대시보드 접속
`,
      isFolder: false,
      isPublished: true,
      order: 1,
      productId: products[1].id,
      createdBy: admin.id,
      updatedBy: admin.id,
    },
  });

  // 메트릭 가이드
  await prisma.document.upsert({
    where: { slug: "observability/metrics" },
    update: {},
    create: {
      title: "메트릭 수집",
      slug: "observability/metrics",
      content: `# 메트릭 수집

Prometheus를 사용한 메트릭 수집 방법을 설명합니다.

## ServiceMonitor 설정

\`\`\`yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: my-app
spec:
  selector:
    matchLabels:
      app: my-app
  endpoints:
    - port: metrics
      interval: 30s
\`\`\`

## 커스텀 메트릭

애플리케이션에서 커스텀 메트릭을 노출하려면:

\`\`\`typescript
import { Counter, Histogram } from 'prom-client';

const requestCounter = new Counter({
  name: 'http_requests_total',
  help: 'Total HTTP requests',
  labelNames: ['method', 'path', 'status']
});

const latencyHistogram = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request latency',
  labelNames: ['method', 'path']
});
\`\`\`
`,
      isFolder: false,
      isPublished: true,
      order: 2,
      productId: products[1].id,
      createdBy: admin.id,
      updatedBy: admin.id,
    },
  });

  // 옵티마이즈 문서
  await prisma.document.upsert({
    where: { slug: "optimize/overview" },
    update: {},
    create: {
      title: "개요",
      slug: "optimize/overview",
      content: `# 옵티마이즈 개요

옵티마이즈는 Kubernetes 리소스를 자동으로 분석하고 최적화하는 솔루션입니다.

## 주요 기능

- **리소스 분석**: CPU/메모리 사용량 분석
- **권장 사항**: 최적 리소스 설정 제안
- **자동 스케일링**: HPA/VPA 통합
- **비용 최적화**: 클라우드 비용 절감

## 동작 방식

\`\`\`mermaid
flowchart TB
    A[메트릭 수집] --> B[사용량 분석]
    B --> C[권장 사항 생성]
    C --> D{승인?}
    D -->|Yes| E[자동 적용]
    D -->|No| F[수동 검토]
\`\`\`

## 절감 효과

| 항목 | 평균 절감률 |
|------|------------|
| CPU | 30% |
| 메모리 | 25% |
| 비용 | 40% |
`,
      isFolder: false,
      isPublished: true,
      order: 1,
      productId: products[2].id,
      createdBy: admin.id,
      updatedBy: admin.id,
    },
  });

  // 옵티마이즈 설정 가이드
  await prisma.document.upsert({
    where: { slug: "optimize/configuration" },
    update: {},
    create: {
      title: "설정 가이드",
      slug: "optimize/configuration",
      content: `# 설정 가이드

옵티마이즈 에이전트 설정 방법입니다.

## 기본 설정

\`\`\`yaml
apiVersion: optimize.wondermove.io/v1
kind: OptimizeConfig
metadata:
  name: default
spec:
  analysis:
    period: 7d
    percentile: 95
  recommendations:
    cpuMargin: 0.1
    memoryMargin: 0.15
  automation:
    enabled: true
    approvalRequired: true
\`\`\`

## 네임스페이스 제외

특정 네임스페이스를 최적화 대상에서 제외:

\`\`\`yaml
spec:
  excludeNamespaces:
    - kube-system
    - monitoring
    - cert-manager
\`\`\`
`,
      isFolder: false,
      isPublished: true,
      order: 2,
      productId: products[2].id,
      createdBy: admin.id,
      updatedBy: admin.id,
    },
  });

  console.log("  ✓ Created sample documents");

  console.log("✅ Seeding completed!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
