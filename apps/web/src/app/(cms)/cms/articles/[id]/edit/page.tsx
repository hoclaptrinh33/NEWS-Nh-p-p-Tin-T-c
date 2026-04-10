"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { NewsEditor } from "@/components/cms/news-editor";
import { TagComposer } from "@/components/cms/tag-composer";
import {
  CmsApiError,
  createCmsTag,
  getCmsArticleDetail,
  listCmsCategories,
  listCmsMedia,
  listCmsTags,
  submitCmsArticle,
  uploadCmsMedia,
  updateCmsArticle,
  type CmsCategoryItem,
  type CmsMediaItem,
  type CmsTagItem,
} from "@/lib/cms-api-client";

const EDITOR_DEFAULT_HTML = "<p></p>";

function stripHtml(input: string): string {
  return input.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function parsePositiveInteger(value: string): number | null {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

function toggleNumberInList(currentList: number[], nextValue: number): number[] {
  if (currentList.includes(nextValue)) {
    return currentList.filter((item) => item !== nextValue);
  }
  return [...currentList, nextValue];
}

function resolveErrorMessage(error: unknown): string {
  if (error instanceof CmsApiError) {
    if (error.status === 401) {
      return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
    }

    if (error.status === 403) {
      return "Tài khoản hiện tại chưa có quyền chỉnh sửa bài viết.";
    }

    if (error.status === 404) {
      return "Không tìm thấy bài viết cần chỉnh sửa.";
    }

    return error.message;
  }

  return "Không thể xử lý yêu cầu vào lúc này. Vui lòng thử lại.";
}

function resolveMediaUrl(fileUrl: string): string {
  if (/^https?:\/\//i.test(fileUrl)) {
    return fileUrl;
  }

  const configuredApiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:38789/v1";
  const apiOrigin = configuredApiBase.replace(/\/v1\/?$/, "");
  const normalizedPath = fileUrl.startsWith("/") ? fileUrl : `/${fileUrl}`;

  return `${apiOrigin}${normalizedPath}`;
}

export default function CmsArticleEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const articleId = Array.isArray(params.id) ? params.id[0] : params.id;

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [bodyHtml, setBodyHtml] = useState(EDITOR_DEFAULT_HTML);
  const [workflowStatus, setWorkflowStatus] =
    useState<"DRAFT" | "PENDING_REVIEW" | "APPROVED" | "PUBLISHED" | "ARCHIVED">("DRAFT");

  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const [selectedMediaIds, setSelectedMediaIds] = useState<number[]>([]);

  const [categories, setCategories] = useState<CmsCategoryItem[]>([]);
  const [tags, setTags] = useState<CmsTagItem[]>([]);
  const [mediaItems, setMediaItems] = useState<CmsMediaItem[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [isRefreshingMedia, setIsRefreshingMedia] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const bodyTextLength = useMemo(() => stripHtml(bodyHtml).length, [bodyHtml]);

  useEffect(() => {
    if (!articleId) {
      setErrorMessage("Đường dẫn chỉnh sửa bài viết không hợp lệ.");
      setIsLoading(false);
      return;
    }

    async function loadData() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const [article, fetchedCategories, fetchedTags, fetchedMedia] = await Promise.all([
          getCmsArticleDetail(articleId),
          listCmsCategories(),
          listCmsTags(),
          listCmsMedia(),
        ]);

        setTitle(article.title);
        setExcerpt(article.excerpt ?? "");
        setBodyHtml(article.body || EDITOR_DEFAULT_HTML);
        setWorkflowStatus(article.workflowStatus);

        setSelectedCategoryIds(article.categoryIds ?? []);
        setSelectedTagIds(article.tagIds ?? []);
        setSelectedMediaIds(article.mediaIds ?? []);

        setCategories(fetchedCategories);
        setTags(fetchedTags);
        setMediaItems(fetchedMedia);
      } catch (error) {
        setErrorMessage(resolveErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    }

    void loadData();
  }, [articleId]);

  async function refreshMediaItems() {
    setIsRefreshingMedia(true);
    setErrorMessage(null);

    try {
      const fetchedMedia = await listCmsMedia();
      setMediaItems(fetchedMedia);
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error));
    } finally {
      setIsRefreshingMedia(false);
    }
  }

  async function handleUploadMediaFromEditor(file: File): Promise<CmsMediaItem> {
    const now = new Date();
    const folder = `articles/${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

    const uploaded = await uploadCmsMedia({
      file,
      folder,
    });

    setMediaItems((currentItems) => {
      const deduped = currentItems.filter((item) => item.id !== uploaded.id);
      return [uploaded, ...deduped];
    });

    const mediaId = parsePositiveInteger(uploaded.id);
    if (mediaId) {
      setSelectedMediaIds((currentIds) =>
        currentIds.includes(mediaId) ? currentIds : [...currentIds, mediaId],
      );
    }

    return uploaded;
  }

  function handleAttachMediaFromEditor(mediaId: number): void {
    setSelectedMediaIds((currentIds) =>
      currentIds.includes(mediaId) ? currentIds : [...currentIds, mediaId],
    );
  }

  async function handleCreateTag(tagName: string): Promise<CmsTagItem> {
    const createdTag = await createCmsTag({ name: tagName });

    setTags((currentTags) => {
      const existed = currentTags.some((tag) => tag.id === createdTag.id);
      if (existed) {
        return currentTags;
      }

      return [...currentTags, createdTag].sort((left, right) =>
        left.name.localeCompare(right.name, "vi"),
      );
    });

    return createdTag;
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || !articleId) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);

    const normalizedTitle = title.trim();
    const normalizedExcerpt = excerpt.trim();

    if (normalizedTitle.length < 15) {
      setErrorMessage("Tiêu đề phải có ít nhất 15 ký tự.");
      return;
    }

    if (!selectedCategoryIds.length) {
      setErrorMessage("Cần chọn ít nhất một danh mục cho bài viết.");
      return;
    }

    if (bodyTextLength < 200) {
      setErrorMessage("Nội dung bài viết cần ít nhất 200 ký tự.");
      return;
    }

    setIsSaving(true);

    try {
      const updated = await updateCmsArticle(articleId, {
        title: normalizedTitle,
        excerpt: normalizedExcerpt || undefined,
        body: bodyHtml,
        categoryIds: selectedCategoryIds,
        tagIds: selectedTagIds,
        mediaIds: selectedMediaIds,
      });

      setWorkflowStatus(updated.workflowStatus);
      setSuccessMessage(`Đã lưu cập nhật cho bài viết ID ${updated.id}.`);
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSubmitReview() {
    if (!articleId || isSubmittingReview) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSubmittingReview(true);

    try {
      const updated = await submitCmsArticle(articleId);
      setWorkflowStatus(updated.workflowStatus);
      setSuccessMessage("Đã gửi bài viết sang trạng thái chờ duyệt.");
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error));
    } finally {
      setIsSubmittingReview(false);
    }
  }

  const badgeStyle = (isActive: boolean) => ({
    padding: "0.4rem 0.8rem",
    borderRadius: "20px",
    background: isActive
      ? "var(--color-primary, #4f46e5)"
      : "color-mix(in srgb, var(--color-surface), transparent 50%)",
    color: isActive ? "#ffffff" : "var(--color-text-primary)",
    border: isActive
      ? "1px solid var(--color-primary, #4f46e5)"
      : "1px solid var(--border-soft)",
    cursor: "pointer",
    fontSize: "0.9rem",
    fontWeight: isActive ? 600 : 400,
    transition: "all 0.2s ease",
  });

  return (
    <div style={{ maxWidth: "1440px", margin: "0 auto", padding: "1rem" }}>
      <header
        style={{
          marginBottom: "2rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <div>
          <p className="kicker">CMS Workspace</p>
          <h1 className="section-title" style={{ marginTop: "0.35rem", fontSize: "2.2rem" }}>
            Chỉnh sửa bài viết
          </h1>
          <p className="meta-text" style={{ marginTop: "0.4rem" }}>
            Trạng thái hiện tại: <strong>{workflowStatus}</strong>
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button
            type="button"
            className="pill"
            onClick={() => router.push("/cms/articles")}
            style={{ border: "1px solid var(--border-soft)" }}
          >
            Về danh sách bài viết
          </button>
          <Link className="pill" href="/cms/media">
            Quản lý media
          </Link>
        </div>
      </header>

      {isLoading ? (
        <section className="surface" style={{ padding: "1.2rem", border: "1px solid var(--border-soft)" }}>
          <p className="meta-text">Đang tải dữ liệu bài viết...</p>
        </section>
      ) : (
        <div style={{ display: "grid", gap: "1rem" }}>
          <form id="cms-article-edit-form" onSubmit={handleSave} className="cms-editor-layout">
          <section style={{ display: "grid", gap: "1.5rem" }}>
            <input
              type="text"
              value={title}
              placeholder="Tiêu đề bài viết (từ 15 ký tự)..."
              onChange={(event) => setTitle(event.target.value)}
              style={{
                width: "100%",
                border: "none",
                borderBottom: "2px solid var(--border-soft)",
                padding: "1rem 0",
                background: "transparent",
                color: "var(--color-text-primary)",
                fontSize: "2rem",
                fontWeight: 800,
                outline: "none",
                transition: "border-color 0.2s",
              }}
              onFocus={(event) => {
                event.currentTarget.style.borderBottomColor = "var(--color-primary)";
              }}
              onBlur={(event) => {
                event.currentTarget.style.borderBottomColor = "var(--border-soft)";
              }}
            />

            <div
              className="surface"
              style={{ borderRadius: "16px", padding: "0.5rem", border: "none", boxShadow: "0 2px 20px rgba(0,0,0,0.03)" }}
            >
              <NewsEditor
                content={bodyHtml}
                onChange={setBodyHtml}
                mediaItems={mediaItems}
                isLoadingMedia={isRefreshingMedia || isLoading}
                onRefreshMedia={refreshMediaItems}
                onUploadMedia={handleUploadMediaFromEditor}
                onMediaAttach={handleAttachMediaFromEditor}
                disabled={isSaving || isSubmittingReview}
              />
            </div>
            <p className="meta-text" style={{ textAlign: "right" }}>
              Độ dài nội dung: {bodyTextLength} ký tự
            </p>
          </section>

            <aside className="cms-editor-aside" style={{ display: "flex", flexDirection: "column", gap: "1.5rem", position: "sticky", top: "1rem" }}>
            <div
              className="surface"
              style={{
                padding: "1.5rem",
                borderRadius: "16px",
                boxShadow: "0 2px 20px rgba(0,0,0,0.03)",
                border: "1px solid var(--border-soft)",
              }}
            >
              <div style={{ display: "grid", gap: "0.7rem" }}>
                <button
                  type="submit"
                  disabled={isSaving}
                  style={{
                    width: "100%",
                    border: "none",
                    borderRadius: "12px",
                    padding: "0.8rem",
                    fontSize: "1.05rem",
                    fontWeight: 700,
                    background: "var(--color-primary, #4f46e5)",
                    color: "#ffffff",
                    cursor: isSaving ? "not-allowed" : "pointer",
                    opacity: isSaving ? 0.7 : 1,
                  }}
                >
                  {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
                </button>

                <button
                  type="button"
                  disabled={workflowStatus !== "DRAFT" || isSubmittingReview}
                  onClick={() => {
                    void handleSubmitReview();
                  }}
                  className="pill"
                  style={{
                    width: "100%",
                    justifyContent: "center",
                    borderColor: "var(--color-primary)",
                    opacity: workflowStatus !== "DRAFT" ? 0.6 : 1,
                  }}
                >
                  {isSubmittingReview ? "Đang gửi duyệt..." : "Gửi duyệt bài viết"}
                </button>
              </div>

              {errorMessage && (
                <p
                  style={{
                    marginTop: "1rem",
                    color: "var(--color-danger, #ef4444)",
                    fontSize: "0.9rem",
                    fontWeight: 500,
                  }}
                >
                  {errorMessage}
                </p>
              )}

              {successMessage && (
                <p
                  style={{
                    marginTop: "1rem",
                    color: "var(--color-success, #10b981)",
                    fontSize: "0.9rem",
                    fontWeight: 500,
                  }}
                >
                  {successMessage}
                </p>
              )}
            </div>

            <div className="surface" style={{ padding: "1.5rem", borderRadius: "16px", border: "1px solid var(--border-soft)" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.8rem" }}>Mô tả ngắn (Excerpt/SEO)</h3>
              <textarea
                value={excerpt}
                rows={4}
                placeholder="Nhập tóm tắt để thu hút độc giả..."
                onChange={(event) => setExcerpt(event.target.value)}
                style={{
                  width: "100%",
                  border: "1px solid var(--border-soft)",
                  borderRadius: "12px",
                  padding: "0.8rem",
                  background: "var(--color-surface)",
                  color: "var(--color-text-primary)",
                  resize: "vertical",
                  outline: "none",
                  fontFamily: "inherit",
                }}
              />
            </div>

            <div className="surface" style={{ padding: "1.5rem", borderRadius: "16px", border: "1px solid var(--border-soft)" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.8rem" }}>Chuyên mục</h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {categories.map((category) => {
                  const categoryId = parsePositiveInteger(category.id);
                  if (!categoryId) {
                    return null;
                  }

                  const isActive = selectedCategoryIds.includes(categoryId);

                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategoryIds((prev) => toggleNumberInList(prev, categoryId));
                      }}
                      style={badgeStyle(isActive)}
                    >
                      {category.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="surface" style={{ padding: "1.5rem", borderRadius: "16px", border: "1px solid var(--border-soft)" }}>
              <TagComposer
                availableTags={tags}
                selectedTagIds={selectedTagIds}
                onSelectedTagIdsChange={setSelectedTagIds}
                onAvailableTagsChange={setTags}
                onCreateTag={handleCreateTag}
                disabled={isSaving || isSubmittingReview}
                onError={setErrorMessage}
              />
            </div>

            <div className="surface" style={{ padding: "1.5rem", borderRadius: "16px", border: "1px solid var(--border-soft)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.8rem" }}>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 700 }}>Media đính kèm</h3>
                <button
                  type="button"
                  className="pill"
                  onClick={() => {
                    void refreshMediaItems();
                  }}
                  disabled={isRefreshingMedia}
                >
                  {isRefreshingMedia ? "Đang tải..." : "Làm mới"}
                </button>
              </div>

              {mediaItems.length === 0 ? (
                <p className="meta-text">Chưa có media nào. Hãy tải lên trong trang quản lý media.</p>
              ) : (
                <div style={{ display: "grid", gap: "0.6rem", maxHeight: "260px", overflowY: "auto" }}>
                  {mediaItems.map((media) => {
                    const mediaId = parsePositiveInteger(media.id);
                    if (!mediaId) {
                      return null;
                    }

                    const isSelected = selectedMediaIds.includes(mediaId);
                    const previewUrl = resolveMediaUrl(media.fileUrl);

                    return (
                      <label
                        key={media.id}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "20px 1fr",
                          gap: "0.6rem",
                          alignItems: "start",
                          border: "1px solid var(--border-soft)",
                          borderRadius: "10px",
                          padding: "0.55rem",
                          background: isSelected
                            ? "color-mix(in srgb, var(--color-primary), transparent 92%)"
                            : "transparent",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {
                            setSelectedMediaIds((prev) => toggleNumberInList(prev, mediaId));
                          }}
                        />
                        <div>
                          <p style={{ fontSize: "0.88rem", fontWeight: 600, marginBottom: "0.2rem" }}>
                            {media.mediaType.toUpperCase()} • {media.mimeType}
                          </p>
                          <p className="meta-text" style={{ marginBottom: "0.2rem" }}>
                            {media.fileUrl}
                          </p>
                          <a
                            href={previewUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="meta-text"
                            style={{ textDecoration: "underline" }}
                          >
                            Mở file
                          </a>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
            </aside>
          </form>

          <div
            className="surface"
            style={{
              position: "sticky",
              bottom: "0.75rem",
              padding: "0.8rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.8rem",
              flexWrap: "wrap",
              border: "1px solid var(--border-soft)",
              background: "color-mix(in srgb, var(--color-surface), transparent 3%)",
              zIndex: 12,
            }}
          >
            <p className="meta-text" style={{ margin: 0 }}>
              {workflowStatus === "DRAFT"
                ? "Bài viết đang ở trạng thái bản nháp. Bạn có thể lưu hoặc gửi duyệt."
                : `Trạng thái hiện tại: ${workflowStatus}.`}
            </p>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <button
                type="submit"
                form="cms-article-edit-form"
                disabled={isSaving}
                style={{
                  border: "none",
                  borderRadius: "10px",
                  padding: "0.65rem 1rem",
                  fontWeight: 700,
                  background: "var(--color-primary)",
                  color: "#fff",
                  cursor: isSaving ? "not-allowed" : "pointer",
                  opacity: isSaving ? 0.65 : 1,
                }}
              >
                {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
              <button
                type="button"
                disabled={workflowStatus !== "DRAFT" || isSubmittingReview}
                onClick={() => {
                  void handleSubmitReview();
                }}
                className="pill"
                style={{
                  borderColor: "var(--color-primary)",
                  opacity: workflowStatus !== "DRAFT" || isSubmittingReview ? 0.6 : 1,
                  cursor:
                    workflowStatus !== "DRAFT" || isSubmittingReview
                      ? "not-allowed"
                      : "pointer",
                }}
              >
                {isSubmittingReview ? "Đang gửi duyệt..." : "Gửi duyệt bài viết"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}