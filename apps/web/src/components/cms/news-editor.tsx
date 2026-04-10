"use client";

import { useEffect, useMemo, useState } from "react";
import { type Editor, EditorContent, useEditor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Image from "@tiptap/extension-image";
import {
  Bold,
  Italic,
  Strikethrough,
  Heading2,
  Heading3,
  Quote,
  List,
  ListOrdered,
  Image as ImageIcon,
  Undo,
  Redo,
  Expand,
  Shrink,
  Slash,
  Sparkles,
} from "lucide-react";

type ImageAlign = "left" | "center" | "right";
type ImageSize = "narrow" | "normal" | "full";

type SlashCommandItem = {
  id: "media-panel" | "image-url";
  title: string;
  aliases: string[];
  description: string;
};

const IMAGE_ALIGN_OPTIONS: Array<{ value: ImageAlign; label: string }> = [
  { value: "left", label: "Trái" },
  { value: "center", label: "Giữa" },
  { value: "right", label: "Phải" },
];

const IMAGE_SIZE_OPTIONS: Array<{ value: ImageSize; label: string }> = [
  { value: "narrow", label: "Hẹp" },
  { value: "normal", label: "Tiêu chuẩn" },
  { value: "full", label: "Toàn chiều rộng" },
];

const SLASH_COMMANDS: SlashCommandItem[] = [
  {
    id: "media-panel",
    title: "/media",
    aliases: ["/media", "/anh"],
    description: "Mở thư viện media để chọn ảnh/video cho bài viết",
  },
  {
    id: "image-url",
    title: "/anh-url",
    aliases: ["/anh-url", "/image"],
    description: "Chèn ảnh bằng đường dẫn URL",
  },
];

const NewsImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      align: {
        default: "center",
        parseHTML: (element: HTMLElement) => element.getAttribute("data-align") ?? "center",
        renderHTML: (attributes: { align?: string }) => ({
          "data-align": attributes.align ?? "center",
        }),
      },
      size: {
        default: "normal",
        parseHTML: (element: HTMLElement) => element.getAttribute("data-size") ?? "normal",
        renderHTML: (attributes: { size?: string }) => ({
          "data-size": attributes.size ?? "normal",
        }),
      },
    };
  },

  renderHTML({ HTMLAttributes }) {
    const align =
      typeof HTMLAttributes.align === "string" && ["left", "center", "right"].includes(HTMLAttributes.align)
        ? (HTMLAttributes.align as ImageAlign)
        : "center";
    const size =
      typeof HTMLAttributes.size === "string" && ["narrow", "normal", "full"].includes(HTMLAttributes.size)
        ? (HTMLAttributes.size as ImageSize)
        : "normal";

    const className = [
      typeof HTMLAttributes.class === "string" ? HTMLAttributes.class : "",
      "editor-image",
      `editor-image--${align}`,
      `editor-image--${size}`,
    ]
      .filter(Boolean)
      .join(" ");

    const nextAttributes: Record<string, unknown> = {
      ...HTMLAttributes,
      class: className,
      "data-align": align,
      "data-size": size,
    };

    delete nextAttributes.align;
    delete nextAttributes.size;

    return ["img", nextAttributes];
  },
});

function resolveMediaUrl(fileUrl: string): string {
  if (/^https?:\/\//i.test(fileUrl)) {
    return fileUrl;
  }

  const configuredApiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:38789/v1";
  const apiOrigin = configuredApiBase.replace(/\/v1\/?$/, "");
  const normalizedPath = fileUrl.startsWith("/") ? fileUrl : `/${fileUrl}`;

  return `${apiOrigin}${normalizedPath}`;
}

function parsePositiveInteger(value: string): number | null {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }

  return parsed;
}

function resolveErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Không thể tải media lên vào lúc này. Vui lòng thử lại.";
}

function readImageAttrs(editor: Editor): { align: ImageAlign; size: ImageSize } {
  const attrs = editor.getAttributes("image") as { align?: string; size?: string };

  const align =
    typeof attrs.align === "string" && ["left", "center", "right"].includes(attrs.align)
      ? (attrs.align as ImageAlign)
      : "center";

  const size =
    typeof attrs.size === "string" && ["narrow", "normal", "full"].includes(attrs.size)
      ? (attrs.size as ImageSize)
      : "normal";

  return { align, size };
}

export type NewsEditorMediaItem = {
  id: string;
  fileUrl: string;
  mediaType: string;
  mimeType: string;
  altText: string | null;
  caption: string | null;
};

type NewsEditorProps = {
  content: string;
  onChange: (html: string) => void;
  mediaItems?: NewsEditorMediaItem[];
  isLoadingMedia?: boolean;
  onRefreshMedia?: () => Promise<void> | void;
  onUploadMedia?: (file: File) => Promise<NewsEditorMediaItem>;
  onMediaAttach?: (mediaId: number) => void;
  disabled?: boolean;
};

type MenuBarProps = {
  editor: Editor | null;
  mediaItems: NewsEditorMediaItem[];
  isLoadingMedia: boolean;
  onRefreshMedia?: () => Promise<void> | void;
  onUploadMedia?: (file: File) => Promise<NewsEditorMediaItem>;
  onMediaAttach?: (mediaId: number) => void;
  disabled?: boolean;
  isFocusMode: boolean;
  onToggleFocusMode: () => void;
};

const MenuBar = ({
  editor,
  mediaItems,
  isLoadingMedia,
  onRefreshMedia,
  onUploadMedia,
  onMediaAttach,
  disabled = false,
  isFocusMode,
  onToggleFocusMode,
}: MenuBarProps) => {
  const [isMediaPanelOpen, setIsMediaPanelOpen] = useState(false);
  const [selectedUploadFile, setSelectedUploadFile] = useState<File | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [mediaErrorMessage, setMediaErrorMessage] = useState<string | null>(null);
  const [alignPreference, setAlignPreference] = useState<ImageAlign>("center");
  const [sizePreference, setSizePreference] = useState<ImageSize>("normal");
  const [slashQuery, setSlashQuery] = useState("");

  const imageItems = useMemo(() => {
    return mediaItems.filter((item) => item.mediaType.toLowerCase() === "image");
  }, [mediaItems]);

  const isImageSelected = Boolean(editor?.isActive("image"));

  const filteredSlashCommands = useMemo(() => {
    if (!slashQuery.trim()) {
      return [];
    }

    const normalizedQuery = slashQuery.trim().toLowerCase();
    return SLASH_COMMANDS.filter((command) =>
      command.aliases.some((alias) => alias.startsWith(normalizedQuery)),
    );
  }, [slashQuery]);

  function attachMedia(mediaIdRaw: string): void {
    const mediaId = parsePositiveInteger(mediaIdRaw);
    if (!mediaId || !onMediaAttach) {
      return;
    }

    onMediaAttach(mediaId);
  }

  function insertMedia(media: NewsEditorMediaItem): void {
    if (!editor) {
      return;
    }

    const mediaUrl = resolveMediaUrl(media.fileUrl);
    const mediaType = media.mediaType.toLowerCase();
    const altText = media.altText?.trim() || media.caption?.trim() || "Ảnh bài viết";

    if (mediaType === "image") {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "image",
          attrs: {
            src: mediaUrl,
            alt: altText,
            title: media.caption ?? "",
            align: alignPreference,
            size: sizePreference,
          },
        })
        .run();
    } else {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "paragraph",
          content: [{ type: "text", text: `Video: ${mediaUrl}` }],
        })
        .run();
    }

    attachMedia(media.id);
  }

  function addImageByUrl(): void {
    if (!editor) {
      return;
    }

    const url = window.prompt("Nhập đường dẫn hình ảnh (URL):");
    if (!url || !url.trim()) {
      return;
    }

    editor
      .chain()
      .focus()
      .insertContent({
        type: "image",
        attrs: {
          src: url.trim(),
          align: alignPreference,
          size: sizePreference,
        },
      })
      .run();
  }

  function openMediaPanel(): void {
    setIsMediaPanelOpen(true);
    setSlashQuery("");
  }

  function closeMediaPanel(): void {
    setIsMediaPanelOpen(false);
  }

  function applyAlign(nextAlign: ImageAlign): void {
    setAlignPreference(nextAlign);

    if (!editor || !editor.isActive("image")) {
      return;
    }

    editor.chain().focus().updateAttributes("image", { align: nextAlign }).run();
  }

  function applySize(nextSize: ImageSize): void {
    setSizePreference(nextSize);

    if (!editor || !editor.isActive("image")) {
      return;
    }

    editor.chain().focus().updateAttributes("image", { size: nextSize }).run();
  }

  function applySlashCommand(command: SlashCommandItem): void {
    if (editor) {
      const from = editor.state.selection.from;
      const currentText = editor.state.doc.textBetween(Math.max(from - 40, 0), from, "\n", "\n");
      const matched = currentText.match(/(?:^|\s)(\/[^\s]{1,24})$/);
      if (matched) {
        editor
          .chain()
          .focus()
          .deleteRange({ from: Math.max(0, from - matched[1].length), to: from })
          .run();
      }
    }

    if (command.id === "media-panel") {
      openMediaPanel();
      return;
    }

    if (command.id === "image-url") {
      addImageByUrl();
    }

    setSlashQuery("");
  }

  async function handleUploadMedia(): Promise<void> {
    if (!onUploadMedia || !selectedUploadFile || isUploadingMedia) {
      return;
    }

    setMediaErrorMessage(null);
    setIsUploadingMedia(true);

    try {
      const uploaded = await onUploadMedia(selectedUploadFile);
      setSelectedUploadFile(null);
      insertMedia(uploaded);
      openMediaPanel();
    } catch (error) {
      setMediaErrorMessage(resolveErrorMessage(error));
    } finally {
      setIsUploadingMedia(false);
    }
  }

  useEffect(() => {
    if (!editor) {
      return;
    }

    const syncImagePreference = () => {
      const attrs = readImageAttrs(editor);
      setAlignPreference(attrs.align);
      setSizePreference(attrs.size);
    };

    syncImagePreference();
    editor.on("selectionUpdate", syncImagePreference);

    return () => {
      editor.off("selectionUpdate", syncImagePreference);
    };
  }, [editor]);

  useEffect(() => {
    if (!editor) {
      return;
    }

    const updateSlashQuery = () => {
      const from = editor.state.selection.from;
      const currentText = editor.state.doc.textBetween(Math.max(from - 40, 0), from, "\n", "\n");
      const matched = currentText.match(/(?:^|\s)(\/[^\s]{0,24})$/);
      if (!matched) {
        setSlashQuery("");
        return;
      }

      setSlashQuery(matched[1]);
    };

    updateSlashQuery();
    editor.on("selectionUpdate", updateSlashQuery);
    editor.on("transaction", updateSlashQuery);

    return () => {
      editor.off("selectionUpdate", updateSlashQuery);
      editor.off("transaction", updateSlashQuery);
    };
  }, [editor]);

  if (!editor) {
    return null;
  }

  const btnStyle = (isActive: boolean) => ({
    padding: "0.5rem",
    borderRadius: "8px",
    background: isActive ? "var(--color-primary-light, #e0e7ff)" : "transparent",
    color: isActive ? "var(--color-primary, #4f46e5)" : "var(--color-text-secondary, #64748b)",
    border: "none",
    cursor: disabled ? "not-allowed" : "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "all 0.2s ease",
    opacity: disabled ? 0.45 : 1,
  });

  const filterButtonStyle = (isActive: boolean) => ({
    border: "1px solid var(--border-soft)",
    borderRadius: "8px",
    padding: "0.32rem 0.52rem",
    background: isActive
      ? "color-mix(in srgb, var(--color-primary), transparent 86%)"
      : "color-mix(in srgb, var(--color-surface), transparent 10%)",
    color: isActive ? "var(--color-primary)" : "var(--color-text-secondary)",
    fontSize: "0.78rem",
    fontWeight: 600,
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.6 : 1,
  });

  return (
    <div style={{ marginBottom: "1rem" }}>
      <div
        className="news-editor-toolbar"
        style={{
          display: "flex",
          gap: "0.4rem",
          flexWrap: "wrap",
          padding: "0.6rem 0.8rem",
          position: "sticky",
          top: "20px",
          zIndex: 10,
          background: "rgba(255, 255, 255, 0.75)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          borderRadius: "12px",
          border: "1px solid rgba(0, 0, 0, 0.08)",
          boxShadow: "0 4px 24px -8px rgba(0,0,0,0.08)",
        }}
      >
        <button
          onClick={() => editor.chain().focus().toggleBold().run()}
          disabled={disabled || !editor.can().chain().focus().toggleBold().run()}
          style={btnStyle(editor.isActive("bold"))}
          title="In đậm"
          type="button"
        >
          <Bold size={18} />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleItalic().run()}
          disabled={disabled || !editor.can().chain().focus().toggleItalic().run()}
          style={btnStyle(editor.isActive("italic"))}
          title="In nghiêng"
          type="button"
        >
          <Italic size={18} />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleStrike().run()}
          disabled={disabled || !editor.can().chain().focus().toggleStrike().run()}
          style={btnStyle(editor.isActive("strike"))}
          title="Gạch ngang"
          type="button"
        >
          <Strikethrough size={18} />
        </button>

        <div style={{ width: "1px", background: "rgba(0,0,0,0.1)", margin: "0 0.5rem" }} />

        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          disabled={disabled}
          style={btnStyle(editor.isActive("heading", { level: 2 }))}
          title="Tiêu đề 2"
          type="button"
        >
          <Heading2 size={18} />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          disabled={disabled}
          style={btnStyle(editor.isActive("heading", { level: 3 }))}
          title="Tiêu đề 3"
          type="button"
        >
          <Heading3 size={18} />
        </button>

        <div style={{ width: "1px", background: "rgba(0,0,0,0.1)", margin: "0 0.5rem" }} />

        <button
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          disabled={disabled}
          style={btnStyle(editor.isActive("bulletList"))}
          title="Danh sách dấu chấm"
          type="button"
        >
          <List size={18} />
        </button>
        <button
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          disabled={disabled}
          style={btnStyle(editor.isActive("orderedList"))}
          title="Danh sách số"
          type="button"
        >
          <ListOrdered size={18} />
        </button>

        <div style={{ width: "1px", background: "rgba(0,0,0,0.1)", margin: "0 0.5rem" }} />

        <button
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          disabled={disabled}
          style={btnStyle(editor.isActive("blockquote"))}
          title="Trích dẫn"
          type="button"
        >
          <Quote size={18} />
        </button>

        <button
          onClick={addImageByUrl}
          style={btnStyle(false)}
          title="Chèn hình ảnh bằng URL"
          type="button"
          disabled={disabled}
        >
          <ImageIcon size={18} />
        </button>

        <button
          type="button"
          className="pill"
          onClick={() => {
            if (isMediaPanelOpen) {
              closeMediaPanel();
            } else {
              openMediaPanel();
            }
          }}
          disabled={disabled}
          style={{ opacity: disabled ? 0.6 : 1 }}
        >
          {isMediaPanelOpen ? "Đóng thư viện media" : "Mở thư viện media"}
        </button>

        <button
          type="button"
          className="pill"
          onClick={onToggleFocusMode}
          disabled={disabled}
          title="Chuyển chế độ tập trung"
          style={{
            opacity: disabled ? 0.6 : 1,
            borderColor: isFocusMode ? "var(--color-primary)" : "var(--border-soft)",
            color: isFocusMode ? "var(--color-primary)" : "var(--color-text-primary)",
          }}
        >
          {isFocusMode ? <Shrink size={14} /> : <Expand size={14} />}
          <span style={{ marginLeft: "0.35rem" }}>
            {isFocusMode ? "Thoát toàn khung tab" : "Toàn khung trong tab"}
          </span>
        </button>

        <div style={{ width: "1px", background: "rgba(0,0,0,0.1)", margin: "0 0.5rem" }} />

        <button
          onClick={() => editor.chain().focus().undo().run()}
          disabled={disabled || !editor.can().chain().focus().undo().run()}
          style={btnStyle(false)}
          title="Hoàn tác"
          type="button"
        >
          <Undo size={18} />
        </button>
        <button
          onClick={() => editor.chain().focus().redo().run()}
          disabled={disabled || !editor.can().chain().focus().redo().run()}
          style={btnStyle(false)}
          title="Tiến lên"
          type="button"
        >
          <Redo size={18} />
        </button>
      </div>

      <div
        style={{
          marginTop: "0.6rem",
          border: "1px solid var(--border-soft)",
          borderRadius: "10px",
          padding: "0.55rem 0.75rem",
          background: "color-mix(in srgb, var(--color-surface), transparent 3%)",
          display: "grid",
          gap: "0.5rem",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: "0.7rem", flexWrap: "wrap", alignItems: "center" }}>
          <p className="meta-text" style={{ margin: 0 }}>
            Gợi ý nhanh: gõ <strong>/anh</strong> hoặc <strong>/media</strong> trong nội dung để mở thư viện ngay tại vị trí đang viết.
          </p>
        </div>

        {filteredSlashCommands.length > 0 && (
          <div
            style={{
              display: "grid",
              gap: "0.45rem",
              border: "1px dashed var(--border-soft)",
              borderRadius: "10px",
              padding: "0.55rem",
              background: "color-mix(in srgb, var(--color-surface-soft), transparent 24%)",
            }}
          >
            {filteredSlashCommands.map((command) => (
              <button
                key={command.id}
                type="button"
                onClick={() => applySlashCommand(command)}
                className="pill"
                style={{
                  justifyContent: "space-between",
                  width: "100%",
                  borderRadius: "10px",
                  border: "1px solid var(--border-soft)",
                  background: "var(--color-surface)",
                  color: "var(--color-text-primary)",
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                  <Slash size={14} /> {command.title}
                </span>
                <span className="meta-text">{command.description}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {isImageSelected && (
        <div
          style={{
            marginTop: "0.65rem",
            border: "1px solid var(--border-soft)",
            borderRadius: "10px",
            padding: "0.65rem 0.75rem",
            background: "color-mix(in srgb, var(--color-primary), transparent 93%)",
            display: "grid",
            gap: "0.6rem",
          }}
        >
          <p style={{ margin: 0, fontSize: "0.84rem", fontWeight: 700, color: "var(--color-primary)" }}>
            Điều chỉnh ảnh đang chọn
          </p>

          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
            <strong style={{ fontSize: "0.82rem" }}>Vị trí ảnh:</strong>
            {IMAGE_ALIGN_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => applyAlign(option.value)}
                style={filterButtonStyle(alignPreference === option.value)}
                disabled={disabled}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
            <strong style={{ fontSize: "0.82rem" }}>Kích thước ảnh:</strong>
            {IMAGE_SIZE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => applySize(option.value)}
                style={filterButtonStyle(sizePreference === option.value)}
                disabled={disabled}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div
        className={`cms-media-panel-shell${isMediaPanelOpen ? " is-open" : ""}`}
        aria-hidden={!isMediaPanelOpen}
      >
        <div className="cms-media-panel-content">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
            <strong>Thư viện media</strong>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              {onRefreshMedia && (
                <button
                  type="button"
                  className="pill"
                  onClick={() => {
                    void onRefreshMedia();
                  }}
                  disabled={disabled || isLoadingMedia}
                >
                  {isLoadingMedia ? "Đang tải..." : "Làm mới"}
                </button>
              )}
              <button type="button" className="pill" onClick={closeMediaPanel}>
                Thu gọn
              </button>
            </div>
          </div>

          {onUploadMedia && (
            <div style={{ display: "grid", gap: "0.5rem" }}>
              <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>Tải media trực tiếp vào bài</label>
              <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap", alignItems: "center" }}>
                <input
                  type="file"
                  onChange={(event) => {
                    setSelectedUploadFile(event.currentTarget.files?.[0] ?? null);
                  }}
                  disabled={disabled || isUploadingMedia}
                />
                <button
                  type="button"
                  className="pill"
                  onClick={() => {
                    void handleUploadMedia();
                  }}
                  disabled={disabled || !selectedUploadFile || isUploadingMedia}
                >
                  {isUploadingMedia ? "Đang tải lên..." : "Tải lên và chèn"}
                </button>
              </div>

              {mediaErrorMessage && (
                <p style={{ margin: 0, color: "var(--color-danger, #ef4444)", fontSize: "0.85rem", fontWeight: 600 }}>
                  {mediaErrorMessage}
                </p>
              )}
            </div>
          )}

          <div style={{ display: "grid", gap: "0.55rem", maxHeight: "260px", overflowY: "auto" }}>
            {isLoadingMedia ? (
              <p className="meta-text" style={{ margin: 0 }}>
                Đang tải thư viện media...
              </p>
            ) : imageItems.length === 0 ? (
              <p className="meta-text" style={{ margin: 0 }}>
                Chưa có ảnh nào để chèn. Hãy tải ảnh mới ở phần trên.
              </p>
            ) : (
              imageItems.map((media) => {
                const previewUrl = resolveMediaUrl(media.fileUrl);

                return (
                  <article
                    key={media.id}
                    style={{
                      border: "1px solid var(--border-soft)",
                      borderRadius: "10px",
                      padding: "0.55rem",
                      display: "grid",
                      gridTemplateColumns: "72px 1fr auto",
                      gap: "0.55rem",
                      alignItems: "center",
                    }}
                  >
                    <img
                      src={previewUrl}
                      alt={media.altText ?? media.caption ?? "Media preview"}
                      style={{ width: "72px", height: "50px", objectFit: "cover", borderRadius: "8px" }}
                    />
                    <div>
                      <p style={{ margin: 0, fontSize: "0.82rem", fontWeight: 700 }}>
                        {media.caption?.trim() || media.altText?.trim() || "Ảnh chưa có mô tả"}
                      </p>
                      <p className="meta-text" style={{ margin: "0.16rem 0 0", fontSize: "0.75rem" }}>
                        {media.mimeType}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="pill"
                      onClick={() => insertMedia(media)}
                      disabled={disabled}
                      style={{ fontSize: "0.78rem", padding: "0.28rem 0.5rem" }}
                    >
                      Chèn
                    </button>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export function NewsEditor({
  content,
  onChange,
  mediaItems = [],
  isLoadingMedia = false,
  onRefreshMedia,
  onUploadMedia,
  onMediaAttach,
  disabled = false,
}: NewsEditorProps) {
  const [isFocusMode, setIsFocusMode] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: "Viết nội dung bài báo của bạn tại đây...",
        emptyEditorClass: "is-editor-empty",
      }),
      NewsImage.configure({
        inline: false,
        HTMLAttributes: {
          class: "editor-image",
        },
      }),
    ],
    content: content,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: "prose prose-sm sm:prose lg:prose-lg xl:prose-2xl mx-auto focus:outline-none custom-tiptap-editor",
      },
    },
  });

  useEffect(() => {
    if (!editor) {
      return;
    }

    editor.setEditable(!disabled);
  }, [editor, disabled]);

  useEffect(() => {
    if (!editor) {
      return;
    }

    const currentHtml = editor.getHTML();
    if (currentHtml !== content) {
      editor.commands.setContent(content, { emitUpdate: false });
    }
  }, [editor, content]);

  useEffect(() => {
    if (typeof window === "undefined" || !isFocusMode) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsFocusMode(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFocusMode]);

  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    if (isFocusMode) {
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isFocusMode]);

  function toggleFocusMode() {
    setIsFocusMode((currentValue) => !currentValue);
  }

  return (
    <div
      className={`news-editor-root${isFocusMode ? " news-editor-root--tab-focus" : ""}`}
      style={{ position: "relative" }}
    >
      <MenuBar
        editor={editor}
        mediaItems={mediaItems}
        isLoadingMedia={isLoadingMedia}
        onRefreshMedia={onRefreshMedia}
        onUploadMedia={onUploadMedia}
        onMediaAttach={onMediaAttach}
        disabled={disabled}
        isFocusMode={isFocusMode}
        onToggleFocusMode={() => {
          toggleFocusMode();
        }}
      />

      {editor && (
        <BubbleMenu
          editor={editor}
          shouldShow={(props) =>
            props.editor.isFocused &&
            !props.editor.isActive("image") &&
            !props.state.selection.empty
          }
          options={{
            placement: "top",
            offset: 8,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.3rem",
              border: "1px solid rgba(0,0,0,0.1)",
              borderRadius: "10px",
              padding: "0.25rem",
              background: "rgba(255,255,255,0.95)",
              boxShadow: "0 8px 28px -14px rgba(0,0,0,0.35)",
            }}
          >
            <button type="button" style={{ border: "none", background: "transparent", padding: "0.35rem", cursor: "pointer" }} onClick={() => editor.chain().focus().toggleBold().run()}>
              <Bold size={16} />
            </button>
            <button type="button" style={{ border: "none", background: "transparent", padding: "0.35rem", cursor: "pointer" }} onClick={() => editor.chain().focus().toggleItalic().run()}>
              <Italic size={16} />
            </button>
            <button type="button" style={{ border: "none", background: "transparent", padding: "0.35rem", cursor: "pointer" }} onClick={() => editor.chain().focus().toggleStrike().run()}>
              <Strikethrough size={16} />
            </button>
            <button type="button" style={{ border: "none", background: "transparent", padding: "0.35rem", cursor: "pointer" }} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
              <Heading2 size={16} />
            </button>
            <button type="button" style={{ border: "none", background: "transparent", padding: "0.35rem", cursor: "pointer" }} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
              <Quote size={16} />
            </button>
          </div>
        </BubbleMenu>
      )}

      <div
        className={`editor-content-wrapper${isFocusMode ? " editor-content-wrapper--zen" : ""}`}
        style={{
          minHeight: isFocusMode ? "68vh" : "400px",
          padding: isFocusMode ? "1.25rem 1rem" : "1rem",
          fontSize: "1.1rem",
          lineHeight: 1.7,
          border: isFocusMode ? "1px solid color-mix(in srgb, var(--color-primary), transparent 68%)" : "none",
          borderRadius: isFocusMode ? "14px" : 0,
          background: isFocusMode ? "color-mix(in srgb, var(--color-surface), transparent 2%)" : "transparent",
          transition: "all 220ms ease",
        }}
      >
        <EditorContent editor={editor} />
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
        .custom-tiptap-editor p.is-editor-empty:first-child::before {
          color: #adb5bd;
          content: attr(data-placeholder);
          float: left;
          height: 0;
          pointer-events: none;
        }
        .custom-tiptap-editor img.editor-image {
          display: block;
          max-width: 72%;
          border-radius: 8px;
          margin: 1.5rem 0;
        }
        .custom-tiptap-editor img.editor-image.editor-image--left {
          margin-left: 0;
          margin-right: auto;
        }
        .custom-tiptap-editor img.editor-image.editor-image--center {
          margin-left: auto;
          margin-right: auto;
        }
        .custom-tiptap-editor img.editor-image.editor-image--right {
          margin-left: auto;
          margin-right: 0;
        }
        .custom-tiptap-editor img.editor-image.editor-image--narrow {
          max-width: 42%;
        }
        .custom-tiptap-editor img.editor-image.editor-image--normal {
          max-width: 72%;
        }
        .custom-tiptap-editor img.editor-image.editor-image--full {
          max-width: 100%;
        }
        .custom-tiptap-editor blockquote {
          border-left: 3px solid #cbd5e1;
          padding-left: 1rem;
          margin-left: 0;
          font-style: italic;
          color: #475569;
        }
        .custom-tiptap-editor ul {
          list-style-type: disc;
          padding-left: 1.5rem;
        }
        .custom-tiptap-editor ol {
          list-style-type: decimal;
          padding-left: 1.5rem;
        }
        .custom-tiptap-editor h2 {
          font-size: 1.8rem;
          font-weight: 700;
          margin-top: 1.5rem;
          margin-bottom: 0.75rem;
        }
        .custom-tiptap-editor h3 {
          font-size: 1.4rem;
          font-weight: 600;
          margin-top: 1.2rem;
          margin-bottom: 0.5rem;
        }
        .cms-media-panel-shell {
          display: grid;
          grid-template-rows: 0fr;
          opacity: 0;
          transition: grid-template-rows 220ms ease, opacity 180ms ease;
        }
        .cms-media-panel-shell .cms-media-panel-content {
          overflow: hidden;
        }
        .cms-media-panel-shell.is-open {
          grid-template-rows: 1fr;
          opacity: 1;
        }
        .cms-media-panel-shell.is-open .cms-media-panel-content {
          margin-top: 0.7rem;
          border: 1px solid var(--border-soft);
          border-radius: 12px;
          padding: 0.8rem;
          display: grid;
          gap: 0.75rem;
          background: var(--color-surface);
        }
        .news-editor-root.news-editor-root--tab-focus {
          position: fixed !important;
          inset: 0;
          z-index: 140;
          background: var(--color-bg);
          padding: 1rem 1.25rem;
          overflow: auto;
        }
        .news-editor-root.news-editor-root--tab-focus .news-editor-toolbar {
          top: 0 !important;
        }
        .news-editor-root.news-editor-root--tab-focus .editor-content-wrapper {
          min-height: calc(100vh - 9.5rem) !important;
        }
        .news-editor-root.news-editor-root--tab-focus .custom-tiptap-editor {
          max-width: min(960px, 100%);
          margin: 0 auto;
        }
        @media (max-width: 900px) {
          .custom-tiptap-editor img.editor-image.editor-image--narrow,
          .custom-tiptap-editor img.editor-image.editor-image--normal,
          .custom-tiptap-editor img.editor-image.editor-image--full {
            max-width: 100%;
          }
        }
      `,
        }}
      />

      {isFocusMode && (
        <p className="meta-text" style={{ marginTop: "0.65rem", marginBottom: 0 }}>
          <Sparkles size={14} style={{ verticalAlign: "text-bottom", marginRight: "0.3rem" }} />
          Chế độ toàn khung trong tab đang bật: bạn vẫn có thể chuyển sang tab khác bình thường.
        </p>
      )}
    </div>
  );
}
