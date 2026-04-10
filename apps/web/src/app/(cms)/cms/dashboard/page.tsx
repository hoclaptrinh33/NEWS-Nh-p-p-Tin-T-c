"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  CmsApiError,
  hasCmsPermission,
  listCmsArticles,
  logoutCms,
  readStoredCmsUser,
  type CmsArticleItem,
  type CmsAuthUser,
} from "@/lib/cms-api-client";

type WorkflowStatus = "DRAFT" | "PENDING_REVIEW" | "APPROVED" | "PUBLISHED";

const STATUS_META: Record<WorkflowStatus, { label: string; color: string }> = {
  DRAFT: { label: "Bản nháp", color: "#7f8c8d" },
  PENDING_REVIEW: { label: "Chờ duyệt", color: "#e67e22" },
  APPROVED: { label: "Đã duyệt", color: "#27ae60" },
  PUBLISHED: { label: "Đã xuất bản", color: "var(--color-primary)" },
};

function formatDateTime(value: string | null): string {
  if (!value) {
    return "Chưa xuất bản";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Đang cập nhật";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function resolveErrorMessage(error: unknown): string {
  if (error instanceof CmsApiError) {
    if (error.status === 401) {
      return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.";
    }

    if (error.status === 403) {
      return "Tài khoản hiện tại chưa có quyền xem danh sách bài viết CMS.";
    }

    return error.message;
  }

  return "Không tải được dữ liệu bảng điều khiển vào lúc này.";
}

export default function CmsDashboardPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<CmsAuthUser | null>(null);
  const [draftArticles, setDraftArticles] = useState<CmsArticleItem[]>([]);
  const [reviewArticles, setReviewArticles] = useState<CmsArticleItem[]>([]);
  const [statusSummary, setStatusSummary] = useState<Record<WorkflowStatus, number>>({
    DRAFT: 0,
    PENDING_REVIEW: 0,
    APPROVED: 0,
    PUBLISHED: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const canReview = hasCmsPermission(currentUser, "articles.approve") || hasCmsPermission(currentUser, "articles.publish");
  const canManageUsers = hasCmsPermission(currentUser, "users.manage_roles");

  const loadDashboard = useCallback(async () => {
    const storedUser = readStoredCmsUser();
    setCurrentUser(storedUser);

    if (!storedUser) {
      setErrorMessage("Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const [draftPayload, pendingPayload, approvedPayload, publishedPayload] = await Promise.all([
        listCmsArticles({ workflowStatus: "DRAFT", page: 1, pageSize: 8 }),
        listCmsArticles({ workflowStatus: "PENDING_REVIEW", page: 1, pageSize: 8 }),
        listCmsArticles({ workflowStatus: "APPROVED", page: 1, pageSize: 8 }),
        listCmsArticles({ workflowStatus: "PUBLISHED", page: 1, pageSize: 1 }),
      ]);

      setDraftArticles(draftPayload.items);
      setReviewArticles([...pendingPayload.items, ...approvedPayload.items]);
      setStatusSummary({
        DRAFT: draftPayload.pagination.totalItems,
        PENDING_REVIEW: pendingPayload.pagination.totalItems,
        APPROVED: approvedPayload.pagination.totalItems,
        PUBLISHED: publishedPayload.pagination.totalItems,
      });
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  async function handleLogout() {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);
    try {
      await logoutCms();
    } catch {
      // Ignore logout errors to avoid blocking redirect.
    } finally {
      router.replace("/cms/login");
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
          <p className="kicker">CMS Dashboard</p>
          <h1 className="section-title" style={{ marginTop: "0.35rem" }}>
            Trung tâm điều phối toà soạn
          </h1>
          <p className="meta-text" style={{ marginTop: "0.65rem" }}>
            {currentUser
              ? `Xin chào ${currentUser.fullName}. Vai trò: ${currentUser.roles.join(", ") || "N/A"}.`
              : "Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn."}
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap" }}>
          <button
            type="button"
            className="pill"
            onClick={() => {
              void loadDashboard();
            }}
            style={{ cursor: "pointer", border: "1px solid var(--border-soft)", background: "transparent" }}
          >
            Làm mới
          </button>
          {canManageUsers && (
            <Link className="pill" href="/cms/users">
              Quản lý người dùng
            </Link>
          )}
          <button
            type="button"
            className="pill"
            onClick={handleLogout}
            disabled={isLoggingOut}
            style={{
              cursor: isLoggingOut ? "not-allowed" : "pointer",
              border: "1px solid var(--border-soft)",
              background: "transparent",
              opacity: isLoggingOut ? 0.65 : 1,
            }}
          >
            {isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
          </button>
          <Link className="pill" href="/cms/articles/new">
            Viết bài mới
          </Link>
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

      {isLoading ? (
        <p className="meta-text" style={{ marginTop: "1rem", marginBottom: 0 }}>
          Đang tải dữ liệu dashboard...
        </p>
      ) : (
        <div style={{ marginTop: "1rem", display: "grid", gap: "1rem" }}>
          <section className="surface" style={{ padding: "1rem", border: "1px solid var(--border-soft)" }}>
            <h2 style={{ marginTop: 0, marginBottom: "0.8rem", fontSize: "1.12rem" }}>Tổng quan trạng thái bài viết</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "0.7rem" }}>
              {(Object.keys(STATUS_META) as WorkflowStatus[]).map((status) => (
                <article
                  key={status}
                  style={{
                    border: "1px solid var(--border-soft)",
                    borderRadius: "12px",
                    padding: "0.85rem",
                    background: "color-mix(in srgb, var(--color-surface), transparent 5%)",
                  }}
                >
                  <p className="meta-text" style={{ margin: 0 }}>{STATUS_META[status].label}</p>
                  <p style={{ margin: "0.35rem 0 0", fontSize: "1.4rem", fontWeight: 800, color: STATUS_META[status].color }}>
                    {statusSummary[status]}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <section className="surface" style={{ padding: "1rem", border: "1px solid var(--border-soft)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "0.8rem", alignItems: "center", flexWrap: "wrap" }}>
              <h2 style={{ margin: 0, fontSize: "1.12rem" }}>Bản nháp gần đây</h2>
              <Link className="pill" href="/cms/articles/new">Tạo bài mới</Link>
            </div>

            {!draftArticles.length ? (
              <p className="meta-text" style={{ marginTop: "0.8rem", marginBottom: 0 }}>
                Hiện chưa có bài nháp nào. Bạn có thể tạo bài mới từ trình soạn thảo.
              </p>
            ) : (
              <div style={{ marginTop: "0.8rem", display: "grid", gap: "0.55rem" }}>
                {draftArticles.map((article) => (
                  <article key={article.id} className="surface" style={{ padding: "0.8rem", border: "1px solid var(--border-soft)" }}>
                    <h3 style={{ margin: 0, fontSize: "1rem" }}>{article.title}</h3>
                    <p className="meta-text" style={{ margin: "0.35rem 0 0" }}>
                      Tác giả: {article.author.fullName} • Cập nhật: {formatDateTime(article.updatedAt)}
                    </p>
                    <div style={{ marginTop: "0.5rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                      <Link className="pill" href={`/cms/articles/${article.id}/edit`}>Tiếp tục chỉnh sửa</Link>
                      <span className="pill">Trạng thái: {STATUS_META.DRAFT.label}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {canReview && (
            <section className="surface" style={{ padding: "1rem", border: "1px solid var(--border-soft)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.8rem", alignItems: "center", flexWrap: "wrap" }}>
                <h2 style={{ margin: 0, fontSize: "1.12rem" }}>Hàng chờ biên tập</h2>
                <Link className="pill" href="/cms/review">Mở trang duyệt bài</Link>
              </div>

              {!reviewArticles.length ? (
                <p className="meta-text" style={{ marginTop: "0.8rem", marginBottom: 0 }}>
                  Không có bài nào trong hàng chờ duyệt hoặc chờ xuất bản.
                </p>
              ) : (
                <div style={{ marginTop: "0.8rem", display: "grid", gap: "0.55rem" }}>
                  {reviewArticles.slice(0, 6).map((article) => (
                    <article key={article.id} className="surface" style={{ padding: "0.8rem", border: "1px solid var(--border-soft)" }}>
                      <h3 style={{ margin: 0, fontSize: "1rem" }}>{article.title}</h3>
                      <p className="meta-text" style={{ margin: "0.35rem 0 0" }}>
                        Trạng thái: {STATUS_META[article.workflowStatus as WorkflowStatus]?.label ?? article.workflowStatus} • Tác giả: {article.author.fullName}
                      </p>
                      <div style={{ marginTop: "0.5rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                        <Link className="pill" href={`/cms/articles/${article.id}/edit`}>Mở bài viết</Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </section>
  );
}
