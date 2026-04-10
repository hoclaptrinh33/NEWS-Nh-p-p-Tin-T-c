"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CmsApiError,
  deleteCmsMedia,
  listCmsMedia,
  uploadCmsMedia,
  type CmsMediaItem,
} from "@/lib/cms-api-client";

function resolveErrorMessage(error: unknown): string {
  if (error instanceof CmsApiError) {
    if (error.status === 401) {
      return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
    }

    if (error.status === 403) {
      return "Tài khoản hiện tại chưa có quyền quản lý thư viện media.";
    }

    return error.message;
  }

  return "Không thể xử lý yêu cầu media vào lúc này. Vui lòng thử lại.";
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

function formatBytes(sizeBytes: number): string {
  if (sizeBytes < 1024) {
    return `${sizeBytes} B`;
  }

  const kb = sizeBytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(1)} KB`;
  }

  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export default function CmsMediaPage() {
  const [mediaItems, setMediaItems] = useState<CmsMediaItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [folder, setFolder] = useState("");
  const [altText, setAltText] = useState("");
  const [caption, setCaption] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [deletingMediaId, setDeletingMediaId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function loadMediaItems() {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const fetched = await listCmsMedia();
      setMediaItems(fetched);
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadMediaItems();
  }, []);

  async function handleUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedFile || isUploading) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsUploading(true);

    try {
      await uploadCmsMedia({
        file: selectedFile,
        folder: folder.trim() || undefined,
        altText: altText.trim() || undefined,
        caption: caption.trim() || undefined,
      });

      setSelectedFile(null);
      setFolder("");
      setAltText("");
      setCaption("");
      setSuccessMessage("Tải media lên thành công.");
      await loadMediaItems();
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error));
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDelete(mediaId: string) {
    if (deletingMediaId || !window.confirm("Bạn có chắc chắn muốn xóa media này?")) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setDeletingMediaId(mediaId);

    try {
      await deleteCmsMedia(mediaId);
      setSuccessMessage(`Đã xóa media ID ${mediaId}.`);
      setMediaItems((currentItems) => currentItems.filter((item) => item.id !== mediaId));
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error));
    } finally {
      setDeletingMediaId(null);
    }
  }

  return (
    <div style={{ maxWidth: "1360px", margin: "0 auto", padding: "1rem", display: "grid", gap: "1.5rem" }}>
      <header
        style={{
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
            Quản lý Media
          </h1>
          <p className="meta-text" style={{ marginTop: "0.4rem" }}>
            Tải lên, xem trước và xóa tài nguyên ảnh hoặc video dùng trong bài viết.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
          <Link className="pill" href="/cms/articles">
            Danh sách bài viết
          </Link>
          <Link className="pill" href="/cms/articles/new">
            Soạn bài mới
          </Link>
        </div>
      </header>

      <section className="surface" style={{ border: "1px solid var(--border-soft)", borderRadius: "16px", padding: "1.3rem" }}>
        <h2 style={{ margin: 0, marginBottom: "0.9rem", fontSize: "1.2rem" }}>Tải media mới</h2>

        <form onSubmit={handleUpload} style={{ display: "grid", gap: "0.85rem" }}>
          <input
            type="file"
            required
            onChange={(event) => {
              setSelectedFile(event.currentTarget.files?.[0] ?? null);
            }}
            style={{ fontSize: "0.95rem" }}
          />

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.65rem" }}>
            <input
              type="text"
              value={folder}
              onChange={(event) => setFolder(event.target.value)}
              placeholder="Thư mục (ví dụ: articles/2026)"
              style={{
                border: "1px solid var(--border-soft)",
                borderRadius: "10px",
                padding: "0.7rem 0.8rem",
                background: "var(--color-surface)",
                color: "var(--color-text-primary)",
              }}
            />
            <input
              type="text"
              value={altText}
              onChange={(event) => setAltText(event.target.value)}
              placeholder="Alt text (khuyến nghị cho ảnh)"
              style={{
                border: "1px solid var(--border-soft)",
                borderRadius: "10px",
                padding: "0.7rem 0.8rem",
                background: "var(--color-surface)",
                color: "var(--color-text-primary)",
              }}
            />
            <input
              type="text"
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              placeholder="Caption"
              style={{
                border: "1px solid var(--border-soft)",
                borderRadius: "10px",
                padding: "0.7rem 0.8rem",
                background: "var(--color-surface)",
                color: "var(--color-text-primary)",
              }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <p className="meta-text" style={{ margin: 0 }}>
              Hỗ trợ định dạng ảnh/video theo cấu hình backend.
            </p>
            <button
              type="submit"
              disabled={!selectedFile || isUploading}
              style={{
                border: "none",
                borderRadius: "10px",
                padding: "0.72rem 1rem",
                background: "var(--color-primary)",
                color: "white",
                fontWeight: 700,
                cursor: !selectedFile || isUploading ? "not-allowed" : "pointer",
                opacity: !selectedFile || isUploading ? 0.7 : 1,
              }}
            >
              {isUploading ? "Đang tải lên..." : "Tải lên media"}
            </button>
          </div>
        </form>

        {errorMessage && (
          <p style={{ marginTop: "0.9rem", color: "var(--color-danger, #ef4444)", fontWeight: 600 }}>{errorMessage}</p>
        )}
        {successMessage && (
          <p style={{ marginTop: "0.9rem", color: "var(--color-success, #10b981)", fontWeight: 600 }}>{successMessage}</p>
        )}
      </section>

      <section className="surface" style={{ border: "1px solid var(--border-soft)", borderRadius: "16px", padding: "1.3rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <h2 style={{ margin: 0, fontSize: "1.2rem" }}>Thư viện media</h2>
          <button
            type="button"
            className="pill"
            onClick={() => {
              void loadMediaItems();
            }}
            disabled={isLoading}
          >
            {isLoading ? "Đang tải..." : "Làm mới danh sách"}
          </button>
        </div>

        {isLoading ? (
          <p className="meta-text" style={{ marginTop: "0.85rem" }}>
            Đang tải thư viện media...
          </p>
        ) : mediaItems.length === 0 ? (
          <p className="meta-text" style={{ marginTop: "0.85rem" }}>
            Chưa có media nào trong hệ thống.
          </p>
        ) : (
          <div style={{ marginTop: "1rem", display: "grid", gap: "0.8rem" }}>
            {mediaItems.map((item) => {
              const mediaUrl = resolveMediaUrl(item.fileUrl);
              const canPreviewImage = item.mediaType === "image";

              return (
                <article
                  key={item.id}
                  style={{
                    border: "1px solid var(--border-soft)",
                    borderRadius: "12px",
                    padding: "0.75rem",
                    display: "grid",
                    gridTemplateColumns: "100px 1fr auto",
                    gap: "0.8rem",
                    alignItems: "center",
                  }}
                >
                  <div
                    style={{
                      width: "100px",
                      height: "72px",
                      borderRadius: "10px",
                      border: "1px solid var(--border-soft)",
                      overflow: "hidden",
                      background: "var(--color-bg-subtle)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {canPreviewImage ? (
                      <img
                        src={mediaUrl}
                        alt={item.altText ?? item.caption ?? "Media preview"}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <span className="meta-text">{item.mediaType.toUpperCase()}</span>
                    )}
                  </div>

                  <div>
                    <p style={{ margin: 0, fontWeight: 700, fontSize: "0.95rem" }}>
                      {item.mediaType.toUpperCase()} • {item.mimeType}
                    </p>
                    <p className="meta-text" style={{ margin: "0.2rem 0" }}>
                      {item.fileUrl}
                    </p>
                    <p className="meta-text" style={{ margin: 0 }}>
                      Kích thước: {formatBytes(item.sizeBytes)}
                      {item.folder ? ` • Thư mục: ${item.folder}` : ""}
                    </p>
                    {(item.altText || item.caption) && (
                      <p className="meta-text" style={{ marginTop: "0.2rem" }}>
                        {item.altText ? `Alt: ${item.altText}` : ""}
                        {item.altText && item.caption ? " • " : ""}
                        {item.caption ? `Caption: ${item.caption}` : ""}
                      </p>
                    )}
                    <a
                      href={mediaUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="meta-text"
                      style={{ textDecoration: "underline" }}
                    >
                      Mở file gốc
                    </a>
                  </div>

                  <button
                    type="button"
                    className="pill"
                    onClick={() => {
                      void handleDelete(item.id);
                    }}
                    disabled={deletingMediaId === item.id}
                    style={{ borderColor: "var(--color-danger, #ef4444)", color: "var(--color-danger, #ef4444)" }}
                  >
                    {deletingMediaId === item.id ? "Đang xóa..." : "Xóa"}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}