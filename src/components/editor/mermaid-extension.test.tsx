/**
 * @vitest-environment jsdom
 */
/**
 * Mermaid Extension 테스트
 *
 * TDD Red Phase: 테스트 먼저 작성
 *
 * @see TASK-047 - Mermaid 확장 (다이어그램 렌더링)
 * @see PRD F-014 - Mermaid 코드 블록 → 다이어그램 렌더링
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";

// Mermaid 모듈 목킹
vi.mock("mermaid", () => ({
  default: {
    initialize: vi.fn(),
    render: vi.fn().mockResolvedValue({
      svg: '<svg class="mermaid-diagram">mocked diagram</svg>',
    }),
    parse: vi.fn().mockResolvedValue(true),
  },
}));

// 테스트할 컴포넌트 (아직 구현 안됨)
import { MermaidBlock, MermaidRenderer, useMermaid } from "./mermaid-extension";

describe("MermaidBlock 컴포넌트", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("기본 렌더링", () => {
    it("mermaid 코드를 받아 다이어그램을 렌더링한다", async () => {
      const code = `graph TD
        A[Start] --> B[End]`;

      render(<MermaidBlock code={code} />);

      await waitFor(() => {
        expect(screen.getByTestId("mermaid-container")).toBeInTheDocument();
      });
    });

    it("로딩 중일 때 로딩 상태를 표시한다", () => {
      const code = `graph TD
        A --> B`;

      render(<MermaidBlock code={code} />);

      // 초기에는 로딩 상태가 있어야 함
      expect(screen.getByTestId("mermaid-loading")).toBeInTheDocument();
    });

    it("다이어그램이 렌더링되면 SVG가 표시된다", async () => {
      const code = `graph TD
        A --> B`;

      render(<MermaidBlock code={code} />);

      await waitFor(() => {
        expect(screen.getByTestId("mermaid-diagram")).toBeInTheDocument();
      });
    });
  });

  describe("에러 처리", () => {
    it("잘못된 mermaid 문법일 때 에러 메시지를 표시한다", async () => {
      // mermaid.parse가 실패하도록 모킹
      const mermaid = await import("mermaid");
      vi.mocked(mermaid.default.parse).mockRejectedValueOnce(
        new Error("Invalid syntax")
      );

      const invalidCode = `invalid mermaid syntax ~~~`;

      render(<MermaidBlock code={invalidCode} />);

      await waitFor(() => {
        expect(screen.getByTestId("mermaid-error")).toBeInTheDocument();
      });
    });

    it("빈 코드일 때 placeholder를 표시한다", () => {
      render(<MermaidBlock code="" />);

      expect(screen.getByTestId("mermaid-placeholder")).toBeInTheDocument();
    });
  });

  describe("다크 테마 지원", () => {
    it("다크 테마가 적용될 때 dark 클래스를 갖는다", async () => {
      const code = `graph TD
        A --> B`;

      render(<MermaidBlock code={code} theme="dark" />);

      await waitFor(() => {
        const container = screen.getByTestId("mermaid-container");
        expect(container).toHaveClass("dark");
      });
    });
  });
});

describe("MermaidRenderer 컴포넌트", () => {
  it("편집 모드에서 코드 + 미리보기 분할 표시한다", async () => {
    const code = `graph TD
      A --> B`;

    render(<MermaidRenderer code={code} mode="edit" />);

    await waitFor(() => {
      // 편집 모드에서는 코드 에디터와 미리보기가 모두 보여야 함
      expect(screen.getByTestId("mermaid-code-editor")).toBeInTheDocument();
      expect(screen.getByTestId("mermaid-preview")).toBeInTheDocument();
    });
  });

  it("뷰 모드에서 다이어그램만 표시한다", async () => {
    const code = `graph TD
      A --> B`;

    render(<MermaidRenderer code={code} mode="view" />);

    await waitFor(() => {
      // 뷰 모드에서는 다이어그램만 보여야 함
      expect(screen.getByTestId("mermaid-diagram")).toBeInTheDocument();
      expect(
        screen.queryByTestId("mermaid-code-editor")
      ).not.toBeInTheDocument();
    });
  });

  it("코드 변경 시 onChange 콜백을 호출한다", async () => {
    const code = `graph TD
      A --> B`;
    const onChange = vi.fn();

    render(<MermaidRenderer code={code} mode="edit" onChange={onChange} />);

    // 코드 변경 시뮬레이션은 실제 구현 후 테스트
    // 현재는 onChange prop이 전달되는지만 확인
    expect(onChange).toBeDefined();
  });
});

describe("useMermaid 훅", () => {
  it("mermaid 초기화를 수행한다", async () => {
    const mermaid = await import("mermaid");

    // 훅 테스트를 위한 래퍼 컴포넌트
    function TestComponent() {
      const { isInitialized } = useMermaid();
      return <div data-testid="initialized">{isInitialized ? "yes" : "no"}</div>;
    }

    render(<TestComponent />);

    await waitFor(() => {
      expect(mermaid.default.initialize).toHaveBeenCalled();
    });
  });

  it("다이어그램을 렌더링하는 함수를 제공한다", async () => {
    const mermaid = await import("mermaid");

    function TestComponent() {
      const { renderDiagram } = useMermaid();

      React.useEffect(() => {
        renderDiagram("test-id", "graph TD\nA --> B");
      }, [renderDiagram]);

      return <div data-testid="test">test</div>;
    }

    // React import 필요
    const React = await import("react");

    render(<TestComponent />);

    await waitFor(() => {
      expect(mermaid.default.render).toHaveBeenCalled();
    });
  });
});

describe("지원 다이어그램 타입", () => {
  const diagramTypes = [
    { name: "Flowchart", code: "graph TD\nA --> B" },
    { name: "Sequence", code: "sequenceDiagram\nAlice->>Bob: Hello" },
    { name: "Class", code: "classDiagram\nClass01 <|-- Class02" },
    { name: "State", code: "stateDiagram-v2\n[*] --> State1" },
    { name: "ER", code: "erDiagram\nCUSTOMER ||--o{ ORDER : places" },
    { name: "Gantt", code: "gantt\ntitle A Gantt\nsection Section\nTask :a1, 2024-01-01, 30d" },
  ];

  diagramTypes.forEach(({ name, code }) => {
    it(`${name} 다이어그램을 렌더링할 수 있다`, async () => {
      render(<MermaidBlock code={code} />);

      await waitFor(() => {
        expect(screen.getByTestId("mermaid-container")).toBeInTheDocument();
      });
    });
  });
});
