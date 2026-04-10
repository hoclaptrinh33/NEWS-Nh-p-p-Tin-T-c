"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CmsApiError,
  listCmsArticles,
  readStoredCmsUser,
  hasCmsPermission,
  approveCmsArticle,
  rejectCmsArticle,
  publishCmsArticle,
  unpublishCmsArticle,
  type CmsArticleItem,
  type CmsAuthUser,
} from "@/lib/cms-api-client";

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  PENDING_REVIEW: { label: "Chờ duyệt", color: "#e67e22" },
  APPROVED: { label: "Đã duyệt", color: "#27ae60" },
  PUBLISHED: { label: "Đã xuất bản", color: "var(--color-primary)" },
};

function resolveErrorMessage(error: unknown, fallbackMessage: string): string {
  if (error instanceof CmsApiError) {
    return error.message;
  }
  return fallbackMessage;
}

export default function CmsReviewPage() {
  const [currentUser, setCurrentUser] = useState<CmsAuthUser | null>(null);
  const [articles, setArticles] = useState<CmsArticleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isProcessingId, setIsProcessingId] = useState<string | null>(null);

  const canApprove = hasCmsPermission(currentUser, "articles.approve");
  const canPublish = hasCmsPermission(currentUser, "articles.publish");
  const canReviewArticles = canApprove || canPublish;

  const loadReviewArticles = useCallback(async () => {
    const storedUser = readStoredCmsUser();
    setCurrentUser(storedUser);
    
    if (!storedUser) {
      setErrorMessage("Vui lòng đăng nhập để thực hiện duyệt bài.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      // Lấy danh sách các bài viết cần Review hoặc đã Approved nhưng chưa Publish
      const payload = await listCmsArticles();
      const reviewList = payload.items.filter(item => 
        ["PENDING_REVIEW", "APPROVED"].includes(item.workflowStatus)
      );
      setArticles(reviewList);
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error, "Không thể tải danh sách bài viết cần duyệt."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReviewArticles();
  }, [loadReviewArticles]);

  const handleApprove = async (id: string) => {
    setIsProcessingId(id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await approveCmsArticle(id);
      setSuccessMessage("Đã duyệt bài viết thành công.");
      await loadReviewArticles();
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error, "Lỗi khi duyệt bài."));
    } finally {
      setIsProcessingId(null);
    }
  };

  const handleReject = async (id: string) => {
    setIsProcessingId(id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const note =
        typeof window !== "undefined"
          ? (window.prompt("Nhập ghi chú trả bài (không bắt buộc):", "") ?? "").trim()
          : "";

      await rejectCmsArticle(id, note || undefined);
      setSuccessMessage("Đã trả bài về trạng thái nháp thành công.");
      await loadReviewArticles();
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error, "Lỗi khi trả bài."));
    } finally {
      setIsProcessingId(null);
    }
  };

  const handlePublish = async (id: string) => {
    setIsProcessingId(id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await publishCmsArticle(id);
      setSuccessMessage("Đã xuất bản bài viết thành công.");
      await loadReviewArticles();
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error, "Lỗi khi xuất bản bài."));
    } finally {
      setIsProcessingId(null);
    }
  };

  return (
    <section className="surface" style={{ padding: "1.2rem" }}>
      <header>
        <p className="kicker">Toà soạn</p>
        <h1 className="section-title">Danh sách chờ duyệt</h1>
        <p className="meta-text" style={{ marginTop: "0.5rem" }}>
          Nơi Editor thẩm định nội dung trước khi đưa tới độc giả.
        </p>
      </header>

      {successMessage && (
        <div style={{ padding: "0.8rem", borderRadius: "8px", background: "#d4edda", color: "#155724", marginTop: "1rem", border: "1px solid #c3e6cb" }}>
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div style={{ padding: "0.8rem", borderRadius: "8px", background: "#f8d7da", color: "#721c24", marginTop: "1rem", border: "1px solid #f5c6cb" }}>
          {errorMessage}
        </div>
      )}

      {!isLoading && !canReviewArticles && (
        <div style={{ padding: "0.8rem", borderRadius: "8px", background: "#fff3cd", color: "#856404", marginTop: "1rem", border: "1px solid #ffeeba" }}>
          Tài khoản hiện tại chưa có quyền duyệt hoặc xuất bản bài viết. Bạn vẫn có thể mở bài để kiểm tra nội dung.
        </div>
      )}

      <div style={{ marginTop: "2rem" }}>
        {isLoading ? (
          <p className="meta-text">Đang tải...</p>
        ) : articles.length === 0 ? (
          <div className="surface" style={{ padding: "2rem", textAlign: "center", border: "1px dashed var(--border-soft)" }}>
            <p className="meta-text">Hiện tại không có bài viết nào cần duyệt.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "1rem" }}>
            {articles.map((article) => (
              <article key={article.id} className="surface" style={{ padding: "1rem", border: "1px solid var(--border-soft)", position: "relative" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
                  <div style={{ flex: 1 }}>
                    <h2 style={{ fontSize: "1.2rem", margin: 0 }}>{article.title}</h2>
                    <p className="meta-text" style={{ margin: "0.4rem 0" }}>
                      Tác giả: <strong>{article.author.fullName}</strong> · Cập nhật: {new Date(article.updatedAt).toLocaleString("vi-VN")}
                    </p>
                    <div style={{ marginTop: "0.5rem" }}>
                      <span style={{ 
                        fontSize: "0.7rem", 
                        fontWeight: 800, 
                        background: "color-mix(in srgb, " + (STATUS_LABELS[article.workflowStatus]?.color || "#ccc") + ", transparent 85%)",
                        color: STATUS_LABELS[article.workflowStatus]?.color,
                        padding: "0.2rem 0.5rem",
                        borderRadius: "4px"
                      }}>
                        {STATUS_LABELS[article.workflowStatus]?.label}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
                    <Link href={`/cms/articles/${article.id}/edit`} className="pill" style={{ fontSize: "0.8rem" }}>
                      Xem/Sửa
                    </Link>
                    
                    {article.workflowStatus === "PENDING_REVIEW" && (
                      canApprove ? (
                        <>
                          <button
                            onClick={() => handleApprove(article.id)}
                            disabled={isProcessingId === article.id}
                            className="pill"
                            style={{ background: "#27ae60", color: "white", border: "none" }}
                          >
                            {isProcessingId === article.id ? "..." : "Duyệt bài"}
                          </button>
                          <button
                            onClick={() => handleReject(article.id)}
                            disabled={isProcessingId === article.id}
                            className="pill"
                            style={{
                              background: "color-mix(in srgb, var(--color-danger), transparent 18%)",
                              color: "white",
                              border: "none",
                            }}
                          >
                            {isProcessingId === article.id ? "..." : "Trả bài"}
                          </button>
                        </>
                      ) : (
                        <span className="pill" style={{ fontSize: "0.76rem", opacity: 0.8 }}>Chưa có quyền duyệt</span>
                      )
                    )}

                    {article.workflowStatus === "APPROVED" && (
                      canPublish ? (
                        <button
                          onClick={() => handlePublish(article.id)}
                          disabled={isProcessingId === article.id}
                          className="pill"
                          style={{ background: "var(--color-primary)", color: "white", border: "none" }}
                        >
                          {isProcessingId === article.id ? "..." : "Xuất bản"}
                        </button>
                      ) : (
                        <span className="pill" style={{ fontSize: "0.76rem", opacity: 0.8 }}>Chưa có quyền xuất bản</span>
                      )
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
