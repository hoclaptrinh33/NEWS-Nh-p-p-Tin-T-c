"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CmsApiError,
  hasCmsPermission,
  listCmsHighlights,
  overrideCmsHighlight,
  readStoredCmsUser,
  toggleArticleHighlight,
  type CmsAuthUser,
  type CmsHighlightItem,
  type UpdateCmsHighlightOverrideInput,
} from "@/lib/cms-api-client";

type HighlightFilter = "all" | "passed" | "failed";

type HighlightDraft = {
  ruleScore: string;
  aiScore: string;
  finalScore: string;
  passedThreshold: boolean;
  note: string;
};

function resolveErrorMessage(error: unknown, fallbackMessage: string): string {
  if (error instanceof CmsApiError) {
    if (error.status === 401) {
      return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.";
    }

    if (error.status === 403) {
      return "Tài khoản hiện tại không có quyền quản lý highlight AI.";
    }

    return error.message;
  }

  return fallbackMessage;
}

function buildDraft(item: CmsHighlightItem): HighlightDraft {
  return {
    ruleScore: item.ruleScore.toFixed(2),
    aiScore: item.aiScore.toFixed(2),
    finalScore: item.finalScore.toFixed(2),
    passedThreshold: item.passedThreshold,
    note: "",
  };
}

function formatTimestamp(isoTime?: string | null): string {
  if (!isoTime) {
    return "-";
  }

  const parsedDate = new Date(isoTime);
  if (Number.isNaN(parsedDate.getTime())) {
    return "-";
  }

  return parsedDate.toLocaleString("vi-VN");
}

function parseScoreValue(value: string, fallbackLabel: string): number {
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 10) {
    throw new Error(`${fallbackLabel} phải nằm trong khoảng 0 đến 10.`);
  }

  return Number(parsed.toFixed(2));
}

export default function CmsHighlightsPage() {
  const [currentUser, setCurrentUser] = useState<CmsAuthUser | null>(null);
  const [highlights, setHighlights] = useState<CmsHighlightItem[]>([]);
  const [drafts, setDrafts] = useState<Record<string, HighlightDraft>>({});
  const [filter, setFilter] = useState<HighlightFilter>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const canManageHighlights = useMemo(
    () => hasCmsPermission(currentUser, "highlights.manual_override"),
    [currentUser],
  );

  const loadHighlights = useCallback(async () => {
    const storedUser = readStoredCmsUser();
    setCurrentUser(storedUser);
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!storedUser) {
      setHighlights([]);
      setDrafts({});
      setIsLoading(false);
      setErrorMessage("Bạn chưa đăng nhập CMS. Vui lòng đăng nhập để tiếp tục.");
      return;
    }

    if (!hasCmsPermission(storedUser, "highlights.manual_override")) {
      setHighlights([]);
      setDrafts({});
      setIsLoading(false);
      setErrorMessage("Tài khoản hiện tại không có quyền quản trị highlight AI.");
      return;
    }

    setIsLoading(true);

    try {
      const passedThreshold =
        filter === "all" ? undefined : filter === "passed" ? true : false;
      const payload = await listCmsHighlights({
        page: 1,
        pageSize: 40,
        passedThreshold,
      });

      setHighlights(payload.items);
      setDrafts(
        Object.fromEntries(payload.items.map((item) => [item.id, buildDraft(item)])),
      );
    } catch (error) {
      setHighlights([]);
      setDrafts({});
      setErrorMessage(resolveErrorMessage(error, "Không thể tải danh sách highlight AI."));
    } finally {
      setIsLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void loadHighlights();
  }, [loadHighlights]);

  async function handleToggleHighlight(item: CmsHighlightItem) {
    setProcessingId(`toggle-${item.id}`);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const result = await toggleArticleHighlight(item.article.id);
      setSuccessMessage(
        result.passedThreshold
          ? `Đã ghim highlight cho bài ${result.articleTitle}.`
          : `Đã gỡ ghim highlight cho bài ${result.articleTitle}.`,
      );
      await loadHighlights();
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error, "Không thể cập nhật trạng thái ghim highlight."));
    } finally {
      setProcessingId(null);
    }
  }

  async function handleOverride(item: CmsHighlightItem) {
    const draft = drafts[item.id] ?? buildDraft(item);

    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const payload: UpdateCmsHighlightOverrideInput = {};

      const nextRuleScore = parseScoreValue(draft.ruleScore, "Điểm rule");
      const nextAiScore = parseScoreValue(draft.aiScore, "Điểm AI");
      const nextFinalScore = parseScoreValue(draft.finalScore, "Điểm tổng");

      if (nextRuleScore !== item.ruleScore) {
        payload.ruleScore = nextRuleScore;
      }

      if (nextAiScore !== item.aiScore) {
        payload.aiScore = nextAiScore;
      }

      if (nextFinalScore !== item.finalScore) {
        payload.finalScore = nextFinalScore;
      }

      if (draft.passedThreshold !== item.passedThreshold) {
        payload.passedThreshold = draft.passedThreshold;
      }

      const normalizedNote = draft.note.trim();
      if (normalizedNote.length > 0) {
        payload.note = normalizedNote;
      }

      if (
        payload.ruleScore === undefined &&
        payload.aiScore === undefined &&
        payload.finalScore === undefined &&
        payload.passedThreshold === undefined
      ) {
        setErrorMessage("Bạn chưa thay đổi dữ liệu để override highlight.");
        return;
      }

      setProcessingId(`override-${item.id}`);

      const updatedHighlight = await overrideCmsHighlight(item.id, payload);
      setHighlights((previousState) =>
        previousState.map((currentItem) => {
          if (currentItem.id !== item.id) {
            return currentItem;
          }

          return {
            ...currentItem,
            ruleScore: updatedHighlight.ruleScore,
            aiScore: updatedHighlight.aiScore,
            finalScore: updatedHighlight.finalScore,
            passedThreshold: updatedHighlight.passedThreshold,
            isManualOverride: updatedHighlight.isManualOverride,
            scoredAt: updatedHighlight.scoredAt,
          };
        }),
      );

      setDrafts((previousState) => ({
        ...previousState,
        [item.id]: {
          ruleScore: updatedHighlight.ruleScore.toFixed(2),
          aiScore: updatedHighlight.aiScore.toFixed(2),
          finalScore: updatedHighlight.finalScore.toFixed(2),
          passedThreshold: updatedHighlight.passedThreshold,
          note: "",
        },
      }));

      setSuccessMessage(`Đã override highlight cho bài ${item.article.title}.`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : resolveErrorMessage(error, "Không thể override highlight."),
      );
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <section className="surface" style={{ padding: "1.2rem" }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "0.9rem",
          flexWrap: "wrap",
        }}
      >
        <div>
          <p className="kicker">CMS AI Controls</p>
          <h1 className="section-title" style={{ marginTop: "0.35rem" }}>
            Quản lý điểm highlight AI
          </h1>
          <p className="meta-text" style={{ marginTop: "0.65rem" }}>
            Theo dõi, ghim thủ công và override điểm highlight theo yêu cầu biên tập.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
          <Link className="pill" href="/cms/articles">
            Mở danh sách bài viết
          </Link>
          <button
            type="button"
            className="pill"
            onClick={() => {
              void loadHighlights();
            }}
            style={{
              cursor: "pointer",
              border: "1px solid var(--border-soft)",
              background: "transparent",
            }}
          >
            Làm mới danh sách
          </button>
        </div>
      </div>

      {errorMessage && (
        <p
          style={{
            marginTop: "1rem",
            marginBottom: 0,
            padding: "0.6rem 0.72rem",
            borderRadius: 12,
            border: "1px solid color-mix(in srgb, var(--color-danger), transparent 55%)",
            color: "var(--color-danger)",
            background: "color-mix(in srgb, var(--color-danger), transparent 91%)",
            fontWeight: 600,
          }}
        >
          {errorMessage}
        </p>
      )}

      {successMessage && (
        <p
          style={{
            marginTop: "1rem",
            marginBottom: 0,
            padding: "0.6rem 0.72rem",
            borderRadius: 12,
            border: "1px solid color-mix(in srgb, var(--color-primary), transparent 65%)",
            color: "var(--color-primary)",
            background: "color-mix(in srgb, var(--color-primary), transparent 91%)",
            fontWeight: 600,
          }}
        >
          {successMessage}
        </p>
      )}

      {!currentUser && (
        <div className="surface" style={{ marginTop: "1rem", padding: "0.9rem" }}>
          <p className="meta-text" style={{ margin: 0 }}>
            Bạn cần đăng nhập trước khi truy cập khu vực quản trị.
          </p>
          <Link className="pill" href="/cms/login" style={{ marginTop: "0.7rem" }}>
            Đi đến trang đăng nhập
          </Link>
        </div>
      )}

      {currentUser && !canManageHighlights && (
        <div className="surface" style={{ marginTop: "1rem", padding: "0.9rem" }}>
          <p className="meta-text" style={{ margin: 0 }}>
            Tài khoản của bạn hiện không có quyền quản trị highlight AI.
          </p>
        </div>
      )}

      {currentUser && canManageHighlights && (
        <div style={{ marginTop: "1rem", display: "grid", gap: "0.8rem" }}>
          <div
            className="surface"
            style={{
              padding: "0.85rem",
              border: "1px solid var(--border-soft)",
              display: "flex",
              gap: "0.6rem",
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <span className="meta-text" style={{ margin: 0 }}>
              Bộ lọc trạng thái:
            </span>
            <select
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value as HighlightFilter);
              }}
              style={{
                border: "1px solid var(--border-soft)",
                borderRadius: 10,
                padding: "0.45rem 0.6rem",
                background: "var(--surface-muted)",
              }}
            >
              <option value="all">Tất cả</option>
              <option value="passed">Đang được ghim</option>
              <option value="failed">Đã bỏ ghim</option>
            </select>
          </div>

          {isLoading ? (
            <p className="meta-text" style={{ margin: 0 }}>
              Đang tải danh sách highlight AI...
            </p>
          ) : !highlights.length ? (
            <p className="meta-text" style={{ margin: 0 }}>
              Không có dữ liệu highlight phù hợp với bộ lọc hiện tại.
            </p>
          ) : (
            highlights.map((item) => {
              const draft = drafts[item.id] ?? buildDraft(item);
              const isToggling = processingId === `toggle-${item.id}`;
              const isOverriding = processingId === `override-${item.id}`;

              return (
                <article
                  key={item.id}
                  className="surface"
                  style={{
                    padding: "0.9rem",
                    border: "1px solid var(--border-soft)",
                    display: "grid",
                    gap: "0.8rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "0.75rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <h2 style={{ margin: 0, fontSize: "1.06rem" }}>{item.article.title}</h2>
                      <p className="meta-text" style={{ margin: "0.35rem 0 0" }}>
                        Cập nhật điểm: {formatTimestamp(item.scoredAt)} · Xuất bản: {formatTimestamp(item.article.publishedAt)}
                      </p>
                    </div>

                    <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                      <span className="pill">Điểm: {item.finalScore.toFixed(2)}</span>
                      <span className="pill">{item.passedThreshold ? "Đang ghim" : "Đã bỏ ghim"}</span>
                      {item.isManualOverride && <span className="pill">Override thủ công</span>}
                    </div>
                  </div>

                  <p className="meta-text" style={{ margin: 0 }}>
                    Tóm tắt: {item.latestSummary ?? "Chưa có bản tóm tắt"}
                  </p>

                  <div
                    style={{
                      display: "grid",
                      gap: "0.6rem",
                      gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                    }}
                  >
                    <label style={{ display: "grid", gap: "0.25rem" }}>
                      <span className="meta-text" style={{ margin: 0 }}>
                        Điểm rule
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        step={0.01}
                        value={draft.ruleScore}
                        onChange={(event) => {
                          const nextValue = event.target.value;
                          setDrafts((previousState) => ({
                            ...previousState,
                            [item.id]: {
                              ...draft,
                              ruleScore: nextValue,
                            },
                          }));
                        }}
                        style={{
                          border: "1px solid var(--border-soft)",
                          borderRadius: 10,
                          padding: "0.5rem 0.58rem",
                          background: "var(--surface-muted)",
                        }}
                      />
                    </label>

                    <label style={{ display: "grid", gap: "0.25rem" }}>
                      <span className="meta-text" style={{ margin: 0 }}>
                        Điểm AI
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        step={0.01}
                        value={draft.aiScore}
                        onChange={(event) => {
                          const nextValue = event.target.value;
                          setDrafts((previousState) => ({
                            ...previousState,
                            [item.id]: {
                              ...draft,
                              aiScore: nextValue,
                            },
                          }));
                        }}
                        style={{
                          border: "1px solid var(--border-soft)",
                          borderRadius: 10,
                          padding: "0.5rem 0.58rem",
                          background: "var(--surface-muted)",
                        }}
                      />
                    </label>

                    <label style={{ display: "grid", gap: "0.25rem" }}>
                      <span className="meta-text" style={{ margin: 0 }}>
                        Điểm tổng
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        step={0.01}
                        value={draft.finalScore}
                        onChange={(event) => {
                          const nextValue = event.target.value;
                          setDrafts((previousState) => ({
                            ...previousState,
                            [item.id]: {
                              ...draft,
                              finalScore: nextValue,
                            },
                          }));
                        }}
                        style={{
                          border: "1px solid var(--border-soft)",
                          borderRadius: 10,
                          padding: "0.5rem 0.58rem",
                          background: "var(--surface-muted)",
                        }}
                      />
                    </label>
                  </div>

                  <label style={{ display: "inline-flex", gap: "0.45rem", alignItems: "center" }}>
                    <input
                      type="checkbox"
                      checked={draft.passedThreshold}
                      onChange={(event) => {
                        const nextChecked = event.target.checked;
                        setDrafts((previousState) => ({
                          ...previousState,
                          [item.id]: {
                            ...draft,
                            passedThreshold: nextChecked,
                          },
                        }));
                      }}
                    />
                    <span>Duy trì trạng thái ghim highlight cho bài này</span>
                  </label>

                  <textarea
                    value={draft.note}
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      setDrafts((previousState) => ({
                        ...previousState,
                        [item.id]: {
                          ...draft,
                          note: nextValue,
                        },
                      }));
                    }}
                    rows={3}
                    maxLength={500}
                    placeholder="Ghi chú override (không bắt buộc)"
                    style={{
                      border: "1px solid var(--border-soft)",
                      borderRadius: 10,
                      padding: "0.58rem 0.62rem",
                      background: "var(--surface-muted)",
                      resize: "vertical",
                    }}
                  />

                  <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="pill"
                      disabled={isToggling || isOverriding}
                      onClick={() => {
                        void handleToggleHighlight(item);
                      }}
                      style={{
                        border: "1px solid var(--border-soft)",
                        background: "transparent",
                        cursor: isToggling || isOverriding ? "not-allowed" : "pointer",
                        opacity: isToggling || isOverriding ? 0.7 : 1,
                      }}
                    >
                      {isToggling
                        ? "Đang cập nhật..."
                        : item.passedThreshold
                          ? "Gỡ ghim highlight"
                          : "Ghim highlight"}
                    </button>

                    <button
                      type="button"
                      className="pill"
                      disabled={isToggling || isOverriding}
                      onClick={() => {
                        void handleOverride(item);
                      }}
                      style={{
                        border: "none",
                        background: "var(--color-primary)",
                        color: "white",
                        cursor: isToggling || isOverriding ? "not-allowed" : "pointer",
                        opacity: isToggling || isOverriding ? 0.7 : 1,
                      }}
                    >
                      {isOverriding ? "Đang lưu override..." : "Lưu override"}
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}
    </section>
  );
}
