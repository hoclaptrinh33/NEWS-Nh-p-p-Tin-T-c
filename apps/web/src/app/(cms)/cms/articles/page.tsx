"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CmsApiError,
  hasCmsPermission,
  listCmsArticles,
  readStoredCmsUser,
  toggleArticleHighlight,
  type CmsArticleItem,
  type CmsAuthUser,
} from "@/lib/cms-api-client";

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  DRAFT: { label: "Bản nháp", color: "var(--color-text-secondary)" },
  PENDING_REVIEW: { label: "Chờ duyệt", color: "#e67e22" },
  APPROVED: { label: "Đã duyệt", color: "#27ae60" },
  PUBLISHED: { label: "Đã xuất bản", color: "var(--color-primary)" },
  ARCHIVED: { label: "Lưu trữ", color: "#7f8c8d" },
};

function resolveErrorMessage(error: unknown, fallbackMessage: string): string {
  if (error instanceof CmsApiError) {
    if (error.status === 401) {
      return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
    }
    return error.message;
  }
  return fallbackMessage;
}

export default function CmsArticlesPage() {
  const [currentUser, setCurrentUser] = useState<CmsAuthUser | null>(null);
  const [articles, setArticles] = useState<CmsArticleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [toggleInFlightId, setToggleInFlightId] = useState<string | null>(null);

  const loadArticles = useCallback(async () => {
    const storedUser = readStoredCmsUser();
    setCurrentUser(storedUser);

    if (!storedUser) {
      setErrorMessage("Vui lòng đăng nhập để xem danh sách bài viết.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const query: any = {};
      if (filterStatus) {
        query.workflowStatus = filterStatus as any;
      }

      const payload = await listCmsArticles(query);
      setArticles(payload.items);
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error, "Không thể tải danh sách bài viết."));
    } finally {
      setIsLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    void loadArticles();
  }, [loadArticles]);

  const canToggleHighlight = hasCmsPermission(currentUser, "highlights.manual_override");

  const handleToggleHighlight = useCallback(
    async (article: CmsArticleItem) => {
      if (article.workflowStatus !== "PUBLISHED") {
        setErrorMessage("Chỉ có thể ghim AI cho bài đã xuất bản.");
        return;
      }

      setToggleInFlightId(article.id);
      setErrorMessage(null);

      try {
        await toggleArticleHighlight(article.id);
        await loadArticles();
      } catch (error) {
        setErrorMessage(resolveErrorMessage(error, "Không thể cập nhật trạng thái ghim AI."));
      } finally {
        setToggleInFlightId((current) => (current === article.id ? null : current));
      }
    },
    [loadArticles],
  );

  return (
    <section className="surface" style={{ padding: "1.2rem" }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <div>
          <p className="kicker">Quản lý nội dung</p>
          <h1 className="section-title" style={{ marginTop: "0.35rem" }}>
            Danh sách bài viết
          </h1>
        </div>

        <Link href="/cms/articles/new" className="pill" style={{ background: "var(--color-primary)", color: "white", border: "none" }}>
          + Soạn bài mới
        </Link>
      </div>

      <div style={{ marginTop: "1.5rem", marginBottom: "1rem", display: "flex", gap: "0.8rem", alignItems: "center" }}>
        <span className="meta-text">Lọc theo trạng thái:</span>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{
            padding: "0.4rem 0.6rem",
            borderRadius: "8px",
            border: "1px solid var(--border-soft)",
            background: "var(--color-surface)",
            color: "var(--color-text-primary)",
            fontSize: "0.9rem"
          }}
        >
          <option value="">Tất cả trạng thái</option>
          {Object.entries(STATUS_LABELS).map(([key, value]) => (
            <option key={key} value={key}>{value.label}</option>
          ))}
        </select>
      </div>

      {errorMessage && (
        <div style={{
          padding: "1rem",
          borderRadius: "12px",
          background: "color-mix(in srgb, var(--color-danger), transparent 90%)",
          border: "1px solid var(--color-danger)",
          color: "var(--color-danger)",
          marginBottom: "1.5rem"
        }}>
          {errorMessage}
        </div>
      )}

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "0.5rem" }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "2px solid var(--border-soft)" }}>
              <th style={{ padding: "1rem 0.5rem" }}>Tiêu đề</th>
              <th style={{ padding: "1rem 0.5rem" }}>Tác giả</th>
              <th style={{ padding: "1rem 0.5rem" }}>Trạng thái</th>
              <th style={{ padding: "1rem 0.5rem" }}>Ngày cập nhật</th>
              <th style={{ padding: "1rem 0.5rem", textAlign: "right" }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={5} style={{ padding: "2rem", textAlign: "center" }} className="meta-text">
                  Đang tải dữ liệu...
                </td>
              </tr>
            ) : articles.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: "2rem", textAlign: "center" }} className="meta-text">
                  Chưa có bài viết nào phù hợp.
                </td>
              </tr>
            ) : (
              articles.map((article) => (
                <tr key={article.id} style={{ borderBottom: "1px solid var(--border-soft)" }}>
                  <td style={{ padding: "1rem 0.5rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                      <span style={{ fontWeight: 600, color: "var(--color-text-primary)" }}>
                        {article.title}
                      </span>
                      {article.isHighlighted ? (
                        <span title="Đã ghim AI" aria-label="Đã ghim AI" style={{ fontSize: "0.95rem" }}>
                          🌟
                        </span>
                      ) : null}
                    </div>
                    <div className="meta-text" style={{ fontSize: "0.8rem" }}>{article.slug}</div>
                  </td>
                  <td style={{ padding: "1rem 0.5rem" }}>
                    <div style={{ fontSize: "0.9rem" }}>{article.author.fullName}</div>
                    <div className="meta-text" style={{ fontSize: "0.75rem" }}>{article.author.email}</div>
                  </td>
                  <td style={{ padding: "1rem 0.5rem" }}>
                    <span
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        color: STATUS_LABELS[article.workflowStatus]?.color || "inherit",
                        textTransform: "uppercase",
                        padding: "0.2rem 0.5rem",
                        borderRadius: "4px",
                        background: "color-mix(in srgb, " + (STATUS_LABELS[article.workflowStatus]?.color || "#ccc") + ", transparent 90%)"
                      }}
                    >
                      {STATUS_LABELS[article.workflowStatus]?.label || article.workflowStatus}
                    </span>
                  </td>
                  <td style={{ padding: "1rem 0.5rem" }} className="meta-text">
                    {new Date(article.updatedAt).toLocaleDateString("vi-VN", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit"
                    })}
                  </td>
                  <td style={{ padding: "1rem 0.5rem", textAlign: "right" }}>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap", justifyContent: "flex-end" }}>
                      {canToggleHighlight ? (
                        <button
                          type="button"
                          className="pill"
                          onClick={() => void handleToggleHighlight(article)}
                          disabled={toggleInFlightId === article.id || article.workflowStatus !== "PUBLISHED"}
                          title={
                            article.workflowStatus === "PUBLISHED"
                              ? "Bật hoặc tắt hiển thị bài ở khối Tiêu điểm AI"
                              : "Chỉ thao tác được với bài đã xuất bản"
                          }
                          style={{
                            fontSize: "0.8rem",
                            padding: "0.3rem 0.7rem",
                            border: "1px solid var(--border-soft)",
                            background:
                              article.isHighlighted
                                ? "color-mix(in srgb, var(--color-primary), white 84%)"
                                : "var(--color-surface)",
                            color: "var(--color-text-primary)",
                            cursor:
                              toggleInFlightId === article.id || article.workflowStatus !== "PUBLISHED"
                                ? "not-allowed"
                                : "pointer",
                            opacity:
                              toggleInFlightId === article.id || article.workflowStatus !== "PUBLISHED"
                                ? 0.65
                                : 1,
                          }}
                        >
                          {toggleInFlightId === article.id
                            ? "Đang xử lý..."
                            : article.isHighlighted
                              ? "Gỡ Ghim AI"
                              : "Ghim AI"}
                        </button>
                      ) : null}

                      <Link
                        href={`/cms/articles/${article.id}/edit`}
                        className="pill"
                        style={{ fontSize: "0.8rem", padding: "0.3rem 0.7rem", border: "1px solid var(--border-soft)" }}
                      >
                        Sửa
                      </Link>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
