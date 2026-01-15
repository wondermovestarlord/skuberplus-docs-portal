/**
 * @vitest-environment jsdom
 */
/**
 * Markdown Mode Toggle 테스트
 *
 * TDD Red Phase: 테스트 먼저 작성
 *
 * @see TASK-045 - WYSIWYG ↔ Markdown 모드 전환
 * @see PRD F-012 - Markdown 모드 전환 기능
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";

import {
  MarkdownToggle,
  useMarkdownMode,
  htmlToMarkdown,
  markdownToHtml,
} from "./markdown-toggle";

describe("htmlToMarkdown 변환", () => {
  it("기본 HTML을 Markdown으로 변환한다", () => {
    const html = "<p>Hello World</p>";
    const markdown = htmlToMarkdown(html);
    expect(markdown).toContain("Hello World");
  });

  it("헤딩을 Markdown 형식으로 변환한다", () => {
    const html = "<h1>Title</h1><h2>Subtitle</h2>";
    const markdown = htmlToMarkdown(html);
    expect(markdown).toContain("# Title");
    expect(markdown).toContain("## Subtitle");
  });

  it("Bold/Italic을 Markdown 형식으로 변환한다", () => {
    const html = "<p><strong>bold</strong> and <em>italic</em></p>";
    const markdown = htmlToMarkdown(html);
    expect(markdown).toContain("**bold**");
    expect(markdown).toContain("*italic*");
  });

  it("링크를 Markdown 형식으로 변환한다", () => {
    const html = '<a href="https://example.com">Example</a>';
    const markdown = htmlToMarkdown(html);
    expect(markdown).toContain("[Example](https://example.com)");
  });

  it("순서 있는 리스트를 변환한다", () => {
    const html = "<ol><li>First</li><li>Second</li></ol>";
    const markdown = htmlToMarkdown(html);
    expect(markdown).toContain("1.");
    expect(markdown).toContain("First");
    expect(markdown).toContain("2.");
    expect(markdown).toContain("Second");
  });

  it("순서 없는 리스트를 변환한다", () => {
    const html = "<ul><li>Item A</li><li>Item B</li></ul>";
    const markdown = htmlToMarkdown(html);
    expect(markdown).toContain("-");
    expect(markdown).toContain("Item A");
    expect(markdown).toContain("Item B");
  });

  it("코드 블록을 변환한다", () => {
    const html = '<pre><code class="language-javascript">const x = 1;</code></pre>';
    const markdown = htmlToMarkdown(html);
    expect(markdown).toContain("```");
    expect(markdown).toContain("const x = 1;");
  });
});

describe("markdownToHtml 변환", () => {
  it("기본 Markdown을 HTML로 변환한다", async () => {
    const markdown = "Hello World";
    const html = await markdownToHtml(markdown);
    expect(html).toContain("<p>Hello World</p>");
  });

  it("헤딩을 HTML로 변환한다", async () => {
    const markdown = "# Title\n## Subtitle";
    const html = await markdownToHtml(markdown);
    expect(html).toContain("<h1");
    expect(html).toContain("Title");
    expect(html).toContain("<h2");
    expect(html).toContain("Subtitle");
  });

  it("Bold/Italic을 HTML로 변환한다", async () => {
    const markdown = "**bold** and *italic*";
    const html = await markdownToHtml(markdown);
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<em>italic</em>");
  });

  it("링크를 HTML로 변환한다", async () => {
    const markdown = "[Example](https://example.com)";
    const html = await markdownToHtml(markdown);
    expect(html).toContain('<a href="https://example.com"');
    expect(html).toContain("Example");
  });

  it("코드 블록을 HTML로 변환한다", async () => {
    const markdown = "```javascript\nconst x = 1;\n```";
    const html = await markdownToHtml(markdown);
    expect(html).toContain("<pre>");
    expect(html).toContain("<code");
    expect(html).toContain("const x = 1;");
  });
});

describe("MarkdownToggle 컴포넌트", () => {
  const defaultProps = {
    content: "<p>Hello World</p>",
    onChange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("기본 렌더링", () => {
    it("모드 전환 버튼이 렌더링된다", () => {
      render(<MarkdownToggle {...defaultProps} />);

      expect(screen.getByTestId("mode-toggle-button")).toBeInTheDocument();
    });

    it("기본 모드는 WYSIWYG이다", () => {
      render(<MarkdownToggle {...defaultProps} />);

      // 버튼이 Markdown으로 전환 옵션을 표시 (현재 WYSIWYG 모드)
      expect(screen.getByTestId("mode-toggle-button")).toHaveTextContent(/Markdown으로 전환/i);
    });

    it("현재 모드를 표시한다", () => {
      render(<MarkdownToggle {...defaultProps} />);

      expect(screen.getByTestId("current-mode")).toBeInTheDocument();
    });
  });

  describe("모드 전환", () => {
    it("버튼 클릭 시 Markdown 모드로 전환한다", async () => {
      render(<MarkdownToggle {...defaultProps} />);

      const toggleButton = screen.getByTestId("mode-toggle-button");
      fireEvent.click(toggleButton);

      await waitFor(() => {
        expect(screen.getByTestId("markdown-editor")).toBeInTheDocument();
      });
    });

    it("Markdown 모드에서 버튼 클릭 시 WYSIWYG 모드로 돌아온다", async () => {
      render(<MarkdownToggle {...defaultProps} />);

      const toggleButton = screen.getByTestId("mode-toggle-button");

      // Markdown 모드로 전환
      fireEvent.click(toggleButton);
      await waitFor(() => {
        expect(screen.getByTestId("markdown-editor")).toBeInTheDocument();
      });

      // WYSIWYG 모드로 돌아오기
      fireEvent.click(toggleButton);
      await waitFor(() => {
        expect(screen.queryByTestId("markdown-editor")).not.toBeInTheDocument();
      });
    });

    it("모드 전환 시 콘텐츠가 변환된다", async () => {
      const onChange = vi.fn();
      render(<MarkdownToggle {...defaultProps} onChange={onChange} />);

      const toggleButton = screen.getByTestId("mode-toggle-button");
      fireEvent.click(toggleButton);

      await waitFor(() => {
        expect(screen.getByTestId("markdown-editor")).toBeInTheDocument();
      });
    });
  });

  describe("Markdown 편집", () => {
    it("Markdown 모드에서 텍스트 편집이 가능하다", async () => {
      render(<MarkdownToggle {...defaultProps} />);

      // Markdown 모드로 전환
      fireEvent.click(screen.getByTestId("mode-toggle-button"));

      await waitFor(() => {
        const editor = screen.getByTestId("markdown-editor");
        expect(editor).toBeInTheDocument();
      });

      const editor = screen.getByTestId("markdown-editor") as HTMLTextAreaElement;
      fireEvent.change(editor, { target: { value: "# New Title" } });

      expect(editor.value).toBe("# New Title");
    });

    it("Markdown 변경 시 onChange 콜백이 호출된다", async () => {
      const onChange = vi.fn();
      render(<MarkdownToggle {...defaultProps} onChange={onChange} />);

      // Markdown 모드로 전환
      fireEvent.click(screen.getByTestId("mode-toggle-button"));

      await waitFor(() => {
        const editor = screen.getByTestId("markdown-editor");
        fireEvent.change(editor, { target: { value: "# Test" } });
      });

      expect(onChange).toHaveBeenCalled();
    });
  });
});

describe("useMarkdownMode 훅", () => {
  it("초기 모드가 wysiwyg이다", () => {
    // 훅 테스트용 래퍼 컴포넌트
    function TestComponent() {
      const { mode } = useMarkdownMode("<p>test</p>");
      return <div data-testid="mode">{mode}</div>;
    }

    render(<TestComponent />);
    expect(screen.getByTestId("mode")).toHaveTextContent("wysiwyg");
  });

  it("toggleMode로 모드를 전환할 수 있다", async () => {
    function TestComponent() {
      const { mode, toggleMode } = useMarkdownMode("<p>test</p>");
      return (
        <div>
          <div data-testid="mode">{mode}</div>
          <button onClick={toggleMode} data-testid="toggle">
            Toggle
          </button>
        </div>
      );
    }

    render(<TestComponent />);

    fireEvent.click(screen.getByTestId("toggle"));

    await waitFor(() => {
      expect(screen.getByTestId("mode")).toHaveTextContent("markdown");
    });
  });
});
