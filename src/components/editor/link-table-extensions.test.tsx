/**
 * LinkTableExtensions 테스트
 *
 * TASK-047 Acceptance Criteria:
 * - AC1: Link Extension 설정
 * - AC2: Table Extension 설정
 * - AC3: 링크 삽입/편집 다이얼로그
 * - AC4: 테이블 삽입 기능
 *
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LinkDialog, TableInsertDialog } from "./link-table-extensions";

describe("Link Extension", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("AC3: LinkDialog 컴포넌트", () => {
    it("다이얼로그가 열린 상태에서 렌더링되어야 한다", () => {
      render(
        <LinkDialog
          isOpen
          onClose={() => {}}
          onSubmit={() => {}}
        />
      );

      expect(screen.getByText("링크 삽입")).toBeInTheDocument();
    });

    it("닫힌 상태에서는 렌더링되지 않아야 한다", () => {
      render(
        <LinkDialog
          isOpen={false}
          onClose={() => {}}
          onSubmit={() => {}}
        />
      );

      expect(screen.queryByText("링크 삽입")).not.toBeInTheDocument();
    });

    it("URL 입력 필드가 있어야 한다", () => {
      render(
        <LinkDialog
          isOpen
          onClose={() => {}}
          onSubmit={() => {}}
        />
      );

      expect(screen.getByPlaceholderText("https://")).toBeInTheDocument();
    });

    it("제출 시 onSubmit이 호출되어야 한다", async () => {
      const handleSubmit = vi.fn();
      render(
        <LinkDialog
          isOpen
          onClose={() => {}}
          onSubmit={handleSubmit}
        />
      );

      const input = screen.getByPlaceholderText("https://");
      fireEvent.change(input, { target: { value: "https://example.com" } });

      const submitButton = screen.getByText("삽입");
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(handleSubmit).toHaveBeenCalledWith("https://example.com");
      });
    });

    it("취소 버튼 클릭 시 onClose가 호출되어야 한다", () => {
      const handleClose = vi.fn();
      render(
        <LinkDialog
          isOpen
          onClose={handleClose}
          onSubmit={() => {}}
        />
      );

      const cancelButton = screen.getByText("취소");
      fireEvent.click(cancelButton);

      expect(handleClose).toHaveBeenCalled();
    });

    it("초기 URL 값이 있으면 입력 필드에 표시되어야 한다", () => {
      render(
        <LinkDialog
          isOpen
          initialUrl="https://existing.com"
          onClose={() => {}}
          onSubmit={() => {}}
        />
      );

      const input = screen.getByPlaceholderText("https://") as HTMLInputElement;
      expect(input.value).toBe("https://existing.com");
    });
  });
});

describe("Table Extension", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("AC4: TableInsertDialog 컴포넌트", () => {
    it("다이얼로그가 열린 상태에서 렌더링되어야 한다", () => {
      render(
        <TableInsertDialog
          isOpen
          onClose={() => {}}
          onSubmit={() => {}}
        />
      );

      expect(screen.getByText("테이블 삽입")).toBeInTheDocument();
    });

    it("행/열 입력 필드가 있어야 한다", () => {
      render(
        <TableInsertDialog
          isOpen
          onClose={() => {}}
          onSubmit={() => {}}
        />
      );

      expect(screen.getByLabelText("행 수")).toBeInTheDocument();
      expect(screen.getByLabelText("열 수")).toBeInTheDocument();
    });

    it("제출 시 행/열 정보와 함께 onSubmit이 호출되어야 한다", async () => {
      const handleSubmit = vi.fn();
      render(
        <TableInsertDialog
          isOpen
          onClose={() => {}}
          onSubmit={handleSubmit}
        />
      );

      const rowInput = screen.getByLabelText("행 수") as HTMLInputElement;
      const colInput = screen.getByLabelText("열 수") as HTMLInputElement;

      fireEvent.change(rowInput, { target: { value: "4" } });
      fireEvent.change(colInput, { target: { value: "5" } });

      const submitButton = screen.getByText("삽입");
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(handleSubmit).toHaveBeenCalledWith({ rows: 4, cols: 5 });
      });
    });

    it("기본값이 3x3이어야 한다", () => {
      render(
        <TableInsertDialog
          isOpen
          onClose={() => {}}
          onSubmit={() => {}}
        />
      );

      const rowInput = screen.getByLabelText("행 수") as HTMLInputElement;
      const colInput = screen.getByLabelText("열 수") as HTMLInputElement;

      expect(rowInput.value).toBe("3");
      expect(colInput.value).toBe("3");
    });
  });
});
