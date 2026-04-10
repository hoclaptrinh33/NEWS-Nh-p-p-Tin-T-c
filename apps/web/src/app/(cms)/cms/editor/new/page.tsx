"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CmsApiError,
  createCmsArticle,
  createCmsTag,
  listCmsCategories,
  listCmsMedia,
  listCmsTags,
  submitCmsArticle,
  uploadCmsMedia,
  type CmsCategoryItem,
  type CmsMediaItem,
  type CmsTagItem,
} from "@/lib/cms-api-client";
import { NewsEditor } from "@/components/cms/news-editor";
import { TagComposer } from "@/components/cms/tag-composer";

const EDITOR_DEFAULT_HTML = "<p></p>";
const DRAFT_STORAGE_KEY = "cms_article_draft";

type DraftSaveState = "idle" | "saving" | "saved" | "error";
type SubmitIntent = "draft" | "review";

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

function normalizeIntegerArray(input: unknown): number[] {
  if (!Array.isArray(input)) {
    return [];
  }

  return input
    .map((item) => Number(item))
    .filter((item) => Number.isInteger(item) && item > 0);
}

function resolveErrorMessage(error: unknown): string {
  if (error instanceof CmsApiError) {
    if (error.status === 401) return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục soạn bài.";
    if (error.status === 403) return "Tài khoản hiện tại chưa có quyền tạo bài viết mới.";
    return error.message;
  }
  return "Không thể lưu bài viết vào lúc này. Vui lòng thử lại.";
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

function formatDraftSavedAt(isoTime: string | null): string {
  if (!isoTime) {
    return "";
  }

  const date = new Date(isoTime);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

export default function CmsNewEditorPage() {
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [bodyHtml, setBodyHtml] = useState(EDITOR_DEFAULT_HTML);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const [selectedMediaIds, setSelectedMediaIds] = useState<number[]>([]);

  const [categories, setCategories] = useState<CmsCategoryItem[]>([]);
  const [tags, setTags] = useState<CmsTagItem[]>([]);
  const [mediaItems, setMediaItems] = useState<CmsMediaItem[]>([]);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [isRefreshingMedia, setIsRefreshingMedia] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitIntent, setSubmitIntent] = useState<SubmitIntent>("draft");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [hasDraft, setHasDraft] = useState(false);
  const [draftSaveState, setDraftSaveState] = useState<DraftSaveState>("idle");
  const [lastDraftSavedAt, setLastDraftSavedAt] = useState<string | null>(null);

  const bodyTextLength = useMemo(() => stripHtml(bodyHtml).length, [bodyHtml]);

  const draftStatusText = useMemo(() => {
    if (draftSaveState === "saving") {
      return "Đang lưu nháp tự động...";
    }

    if (draftSaveState === "error") {
      return "Không thể lưu nháp tự động. Kiểm tra quyền truy cập localStorage.";
    }

    if (draftSaveState === "saved") {
      const formattedTime = formatDraftSavedAt(lastDraftSavedAt);
      return formattedTime ? `Đã lưu nháp lúc ${formattedTime}.` : "Đã lưu nháp thành công.";
    }

    if (hasDraft) {
      return "Đã phát hiện bản nháp cục bộ có thể khôi phục.";
    }

    return "Auto-save được bật. Nội dung được lưu cục bộ trên trình duyệt.";
  }, [draftSaveState, hasDraft, lastDraftSavedAt]);

  // Load taxonomies
  useEffect(() => {
    async function loadTaxonomyOptions() {
      setIsLoadingOptions(true);
      setErrorMessage(null);
      try {
        const [fetchedCategories, fetchedTags, fetchedMedia] = await Promise.all([
          listCmsCategories(),
          listCmsTags(),
          listCmsMedia(),
        ]);
        setCategories(fetchedCategories);
        setTags(fetchedTags);
        setMediaItems(fetchedMedia);
      } catch (error) {
        setErrorMessage(resolveErrorMessage(error));
      } finally {
        setIsLoadingOptions(false);
      }
    }
    void loadTaxonomyOptions();
  }, []);

  // Check saved draft on mount
  useEffect(() => {
    try {
      const draftStr = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!draftStr) {
        return;
      }

      const parsed = JSON.parse(draftStr) as Record<string, unknown>;
      if (parsed && typeof parsed === "object") {
        setHasDraft(true);
        if (typeof parsed.updatedAt === "string") {
          setLastDraftSavedAt(parsed.updatedAt);
          setDraftSaveState("saved");
        }
        return;
      }
    } catch {
      // Xóa nháp hỏng để tránh lỗi runtime do dữ liệu cũ không hợp lệ
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      setDraftSaveState("error");
    }
  }, []);

  // Auto-save hook
  useEffect(() => {
    const hasDraftableData =
      title ||
      excerpt ||
      bodyHtml !== EDITOR_DEFAULT_HTML ||
      selectedCategoryIds.length > 0 ||
      selectedTagIds.length > 0 ||
      selectedMediaIds.length > 0;

    if (!hasDraftableData) {
      setDraftSaveState(hasDraft ? "saved" : "idle");
      return;
    }

    setDraftSaveState("saving");

    const handler = setTimeout(() => {
      try {
        if (
          title ||
          excerpt ||
          bodyHtml !== EDITOR_DEFAULT_HTML ||
          selectedCategoryIds.length > 0 ||
          selectedTagIds.length > 0 ||
          selectedMediaIds.length > 0
        ) {
          const updatedAt = new Date().toISOString();
          const draft = {
            title,
            excerpt,
            bodyHtml,
            selectedCategoryIds,
            selectedTagIds,
            selectedMediaIds,
            updatedAt,
          };
          localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
          setHasDraft(true);
          setLastDraftSavedAt(updatedAt);
          setDraftSaveState("saved");
        }
      } catch {
        setDraftSaveState("error");
      }
    }, 1500);

    return () => clearTimeout(handler);
  }, [
    title,
    excerpt,
    bodyHtml,
    selectedCategoryIds,
    selectedTagIds,
    selectedMediaIds,
    hasDraft,
  ]);

  function restoreDraft() {
    const draftStr = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (draftStr) {
      try {
        const draft = JSON.parse(draftStr) as Record<string, unknown>;
        if (typeof draft.title === "string") setTitle(draft.title);
        if (typeof draft.excerpt === "string") setExcerpt(draft.excerpt);
        if (typeof draft.bodyHtml === "string") setBodyHtml(draft.bodyHtml);

        setSelectedCategoryIds(normalizeIntegerArray(draft.selectedCategoryIds));
        setSelectedTagIds(normalizeIntegerArray(draft.selectedTagIds));
        setSelectedMediaIds(normalizeIntegerArray(draft.selectedMediaIds));
        if (typeof draft.updatedAt === "string") {
          setLastDraftSavedAt(draft.updatedAt);
        }

        setErrorMessage(null);
        setSuccessMessage("Đã khôi phục bản nháp thành công.");
        setDraftSaveState("saved");
      } catch {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        setHasDraft(false);
        setErrorMessage("Bản nháp cũ bị lỗi định dạng và đã được xóa.");
        setDraftSaveState("error");
      }
    }
  }

  function clearDraft() {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setHasDraft(false);
    setTitle("");
    setExcerpt("");
    setBodyHtml(EDITOR_DEFAULT_HTML);
    setSelectedCategoryIds([]);
    setSelectedTagIds([]);
    setSelectedMediaIds([]);
    setLastDraftSavedAt(null);
    setDraftSaveState("idle");
  }

  function toggleNumberInList(currentList: number[], nextValue: number): number[] {
    if (currentList.includes(nextValue)) {
      return currentList.filter((item) => item !== nextValue);
    }
    return [...currentList, nextValue];
  }

  async function refreshMediaItems() {
    setIsRefreshingMedia(true);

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

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const nativeEvent = event.nativeEvent as SubmitEvent;
    const submitter = nativeEvent.submitter;
    const nextIntent: SubmitIntent =
      submitter instanceof HTMLButtonElement && submitter.value === "review" ? "review" : "draft";

    setErrorMessage(null);
    setSuccessMessage(null);
    setSubmitIntent(nextIntent);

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

    setIsSubmitting(true);

    try {
      const article = await createCmsArticle({
        title: normalizedTitle,
        excerpt: normalizedExcerpt || undefined,
        body: bodyHtml,
        categoryIds: selectedCategoryIds,
        tagIds: selectedTagIds.length ? selectedTagIds : undefined,
        mediaIds: selectedMediaIds.length ? selectedMediaIds : undefined,
      });

      if (nextIntent === "review") {
        try {
          const submitted = await submitCmsArticle(article.id);
          clearDraft();
          setSuccessMessage(`Đã tạo bài viết ID ${submitted.id} và gửi duyệt thành công.`);
        } catch (submitError) {
          clearDraft();
          setErrorMessage(
            `Đã tạo bài nháp ID ${article.id}, nhưng chưa gửi duyệt được. ${resolveErrorMessage(submitError)}`,
          );
        }
        return;
      }

      clearDraft();
      setSuccessMessage(`Đã tạo bài nháp thành công với ID ${article.id}.`);
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error));
    } finally {
      setIsSubmitting(false);
      setSubmitIntent("draft");
    }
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

  const badgeStyle = (isActive: boolean) => ({
    padding: "0.4rem 0.8rem",
    borderRadius: "20px",
    background: isActive ? "var(--color-primary, #4f46e5)" : "color-mix(in srgb, var(--color-surface), transparent 50%)",
    color: isActive ? "#ffffff" : "var(--color-text-primary)",
    border: isActive ? "1px solid var(--color-primary, #4f46e5)" : "1px solid var(--border-soft)",
    cursor: "pointer",
    fontSize: "0.9rem",
    fontWeight: isActive ? 600 : 400,
    transition: "all 0.2s ease",
  });

  return (
    <div style={{ maxWidth: "1440px", margin: "0 auto", padding: "1rem" }}>
      <header style={{ marginBottom: "2rem", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <p className="kicker">CMS Workspace</p>
          <h1 className="section-title" style={{ marginTop: "0.35rem", fontSize: "2.2rem" }}>
            Trình soạn thảo mới
          </h1>
          <p className="meta-text" style={{ marginTop: "0.4rem" }} aria-live="polite">
            {draftStatusText}
          </p>
        </div>
        {hasDraft && (
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              type="button"
              onClick={restoreDraft}
              style={{
                padding: "0.5rem 1rem", borderRadius: "8px", border: "1px solid var(--color-primary)",
                background: "color-mix(in srgb, var(--color-primary), transparent 90%)", color: "var(--color-primary)", cursor: "pointer", fontWeight: 600
              }}
            >
              Khôi phục Nháp
            </button>
            <button
              type="button"
              onClick={clearDraft}
              style={{
                padding: "0.5rem 1rem", borderRadius: "8px", border: "1px solid var(--border-soft)",
                background: "transparent", cursor: "pointer"
              }}
            >
              Xóa Nháp
            </button>
          </div>
        )}
      </header>

      <form
        id="cms-article-create-form"
        onSubmit={handleSubmit}
        className="cms-editor-layout"
      >
        {/* Cột trái: Workspace */}
        <section style={{ display: "grid", gap: "1.5rem" }}>
          <input
            type="text"
            value={title}
            placeholder="Tiêu đề bài viết rực rỡ (từ 15 ký tự)..."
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
              transition: "border-color 0.2s"
            }}
            onFocus={(e) => e.target.style.borderBottomColor = "var(--color-primary)"}
            onBlur={(e) => e.target.style.borderBottomColor = "var(--border-soft)"}
          />
          
          <div className="surface" style={{ borderRadius: "16px", padding: "0.5rem", border: "none", boxShadow: "0 2px 20px rgba(0,0,0,0.03)" }}>
            <NewsEditor
              content={bodyHtml}
              onChange={setBodyHtml}
              mediaItems={mediaItems}
              isLoadingMedia={isLoadingOptions || isRefreshingMedia}
              onRefreshMedia={refreshMediaItems}
              onUploadMedia={handleUploadMediaFromEditor}
              onMediaAttach={handleAttachMediaFromEditor}
              disabled={isSubmitting}
            />
          </div>
          <p className="meta-text" style={{ textAlign: "right" }}>
            Độ dài nội dung: {bodyTextLength} ký tự
          </p>
        </section>

        {/* Cột phải: Settings & Publish */}
        <aside className="cms-editor-aside" style={{ display: "flex", flexDirection: "column", gap: "1.5rem", position: "sticky", top: "1rem" }}>
          
          {/* Action Card */}
          <div className="surface" style={{ padding: "1.5rem", borderRadius: "16px", boxShadow: "0 2px 20px rgba(0,0,0,0.03)", border: "1px solid var(--border-soft)" }}>
            <div style={{ display: "grid", gap: "0.7rem" }}>
              <button
                type="submit"
                value="draft"
                disabled={isSubmitting || isLoadingOptions}
                style={{
                  width: "100%",
                  border: "none",
                  borderRadius: "12px",
                  padding: "0.8rem",
                  fontSize: "1.05rem",
                  fontWeight: 700,
                  background: "var(--color-primary, #4f46e5)",
                  color: "#ffffff",
                  cursor: isSubmitting || isLoadingOptions ? "not-allowed" : "pointer",
                  opacity: isSubmitting || isLoadingOptions ? 0.7 : 1,
                  boxShadow: "0 4px 12px rgba(79, 70, 229, 0.3)",
                  transition: "all 0.2s ease"
                }}
              >
                {isSubmitting && submitIntent === "draft" ? "Đang lưu nháp..." : "Lưu bài nháp"}
              </button>

              <button
                type="submit"
                value="review"
                className="pill"
                disabled={isSubmitting || isLoadingOptions}
                style={{
                  width: "100%",
                  justifyContent: "center",
                  borderColor: "var(--color-primary)",
                  cursor: isSubmitting || isLoadingOptions ? "not-allowed" : "pointer",
                  opacity: isSubmitting || isLoadingOptions ? 0.7 : 1,
                }}
              >
                {isSubmitting && submitIntent === "review"
                  ? "Đang tạo và gửi duyệt..."
                  : "Lưu và gửi duyệt bài viết"}
              </button>
            </div>

            {errorMessage && (
              <p style={{ marginTop: "1rem", color: "var(--color-danger, #ef4444)", fontSize: "0.9rem", fontWeight: 500 }}>
                {errorMessage}
              </p>
            )}

            {successMessage && (
              <p style={{ marginTop: "1rem", color: "var(--color-success, #10b981)", fontSize: "0.9rem", fontWeight: 500 }}>
                {successMessage}
              </p>
            )}
          </div>

          {/* Excerpt Meta */}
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
              onFocus={(e) => e.target.style.borderColor = "var(--color-primary)"}
              onBlur={(e) => e.target.style.borderColor = "var(--border-soft)"}
            />
          </div>

          {/* Categories */}
          <div className="surface" style={{ padding: "1.5rem", borderRadius: "16px", border: "1px solid var(--border-soft)" }}>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.8rem" }}>Chuyên mục</h3>
            {isLoadingOptions ? (
              <p className="meta-text">Đang tải danh mục...</p>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {categories.map((category) => {
                  const categoryId = parsePositiveInteger(category.id);
                  if (!categoryId) return null;
                  const isActive = selectedCategoryIds.includes(categoryId);

                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => setSelectedCategoryIds((prev) => toggleNumberInList(prev, categoryId))}
                      style={badgeStyle(isActive)}
                    >
                      {category.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Tags */}
          <div className="surface" style={{ padding: "1.5rem", borderRadius: "16px", border: "1px solid var(--border-soft)" }}>
            {isLoadingOptions ? (
              <p className="meta-text">Đang tải thẻ...</p>
            ) : (
              <TagComposer
                availableTags={tags}
                selectedTagIds={selectedTagIds}
                onSelectedTagIdsChange={setSelectedTagIds}
                onAvailableTagsChange={setTags}
                onCreateTag={handleCreateTag}
                disabled={isSubmitting}
                onError={setErrorMessage}
              />
            )}
          </div>

          <div className="surface" style={{ padding: "1.5rem", borderRadius: "16px", border: "1px solid var(--border-soft)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.6rem", marginBottom: "0.8rem" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700, margin: 0 }}>Media đính kèm</h3>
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

            <p className="meta-text" style={{ marginTop: 0, marginBottom: "0.7rem" }}>
              Ảnh/video được chọn tại đây sẽ gắn với bài viết và xuất hiện trong thư viện biên tập.
            </p>

            {mediaItems.length === 0 ? (
              <p className="meta-text">Chưa có media nào. Hãy tải từ thanh công cụ trong trình soạn thảo.</p>
            ) : (
              <div style={{ display: "grid", gap: "0.6rem", maxHeight: "280px", overflowY: "auto" }}>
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
                          setSelectedMediaIds((currentIds) => toggleNumberInList(currentIds, mediaId));
                        }}
                      />

                      <div style={{ display: "grid", gap: "0.2rem" }}>
                        <p style={{ fontSize: "0.88rem", fontWeight: 600, margin: 0 }}>
                          {media.mediaType.toUpperCase()} • {media.mimeType}
                        </p>
                        <p className="meta-text" style={{ margin: 0 }}>
                          {media.caption || media.altText || media.fileUrl}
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

            <p className="meta-text" style={{ marginTop: "0.85rem", marginBottom: 0 }}>
              Đã chọn {selectedMediaIds.length} media cho bài viết.
            </p>
          </div>

        </aside>
      </form>

      <div
        className="surface"
        style={{
          position: "sticky",
          bottom: "0.75rem",
          marginTop: "1rem",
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
          {draftStatusText}
        </p>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button
            type="submit"
            form="cms-article-create-form"
            value="draft"
            disabled={isSubmitting || isLoadingOptions}
            style={{
              border: "none",
              borderRadius: "10px",
              padding: "0.65rem 1rem",
              fontWeight: 700,
              background: "var(--color-primary)",
              color: "#fff",
              cursor: isSubmitting || isLoadingOptions ? "not-allowed" : "pointer",
              opacity: isSubmitting || isLoadingOptions ? 0.65 : 1,
            }}
          >
            {isSubmitting && submitIntent === "draft" ? "Đang lưu nháp..." : "Lưu bài nháp"}
          </button>

          <button
            type="submit"
            form="cms-article-create-form"
            value="review"
            className="pill"
            disabled={isSubmitting || isLoadingOptions}
            style={{
              borderColor: "var(--color-primary)",
              cursor: isSubmitting || isLoadingOptions ? "not-allowed" : "pointer",
              opacity: isSubmitting || isLoadingOptions ? 0.65 : 1,
            }}
          >
            {isSubmitting && submitIntent === "review"
              ? "Đang tạo và gửi duyệt..."
              : "Lưu và gửi duyệt"}
          </button>
        </div>
      </div>
    </div>
  );
}
