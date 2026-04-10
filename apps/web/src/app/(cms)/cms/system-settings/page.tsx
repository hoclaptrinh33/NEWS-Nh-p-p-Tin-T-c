"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CmsApiError,
  hasCmsPermission,
  listCmsSystemSettings,
  readStoredCmsUser,
  updateCmsSystemSettings,
  type CmsAuthUser,
  type CmsSystemSettingItem,
} from "@/lib/cms-api-client";

type SettingHint = {
  note: string;
  allowedValues?: string;
  impact?: string;
};

const SYSTEM_SETTING_HINTS: Record<string, SettingHint> = {
  APP_ENV: {
    note: "Xác định môi trường chạy của backend API.",
    allowedValues: "local, development, staging, production",
    impact: "Ảnh hưởng hành vi bảo mật như cookie secure và các luồng dành cho môi trường dev.",
  },
  APP_PORT: {
    note: "Cổng lắng nghe của service CMS API.",
    allowedValues: "Số nguyên trong khoảng 1..65535",
    impact: "Đổi giá trị này cần đồng bộ reverse proxy và cấu hình gọi API của frontend.",
  },
  ALLOWED_ORIGINS: {
    note: "Danh sách domain frontend được phép gọi API qua CORS.",
    allowedValues: "Danh sách URL http/https, phân tách bằng dấu phẩy",
    impact: "Sai cấu hình sẽ khiến trình duyệt chặn request từ frontend.",
  },
  HOME_LAYOUT_VERSION: {
    note: "Version dùng để làm mới cache dữ liệu layout homepage.",
    allowedValues: "Chuỗi 1..80 ký tự",
    impact: "Tăng version sau khi thay đổi bố cục trang chủ để tránh dùng cache cũ.",
  },
  CATEGORY_TREE_VERSION: {
    note: "Version dùng để làm mới cache cây chuyên mục.",
    allowedValues: "Chuỗi 1..80 ký tự",
    impact: "Tăng version sau khi đổi taxonomy/category tree để frontend lấy dữ liệu mới.",
  },
  HIGHLIGHT_SCORE_THRESHOLD: {
    note: "Ngưỡng điểm tối thiểu để bài viết vào danh sách highlight.",
    allowedValues: "Số thực trong khoảng 0..10",
    impact: "Ngưỡng cao làm giảm số bài nổi bật, ngưỡng thấp làm tăng số bài nổi bật.",
  },
  HIGHLIGHTS_LIMIT: {
    note: "Số lượng tối đa bài được trả về trong cụm highlight.",
    allowedValues: "Số nguyên trong khoảng 1..50",
    impact: "Ảnh hưởng trực tiếp số lượng thẻ bài ở khu vực tiêu điểm trang chủ.",
  },
  AI_PIPELINE_CONCURRENCY: {
    note: "Số job AI chạy song song trong worker pipeline.",
    allowedValues: "Số nguyên trong khoảng 1..20",
    impact: "Tăng concurrency giúp xử lý nhanh hơn nhưng tiêu tốn CPU/RAM nhiều hơn.",
  },
  OLLAMA_HOST: {
    note: "Địa chỉ endpoint của Ollama server.",
    allowedValues: "URL hợp lệ với giao thức http/https",
    impact: "Sai endpoint sẽ làm tác vụ chấm điểm và tóm tắt AI thất bại.",
  },
  OLLAMA_MODEL: {
    note: "Tên model được dùng cho scoring và summarization.",
    allowedValues: "Chuỗi 1..180 ký tự (ví dụ: gemma2:2b, gemma4:e4b)",
    impact: "Ảnh hưởng chất lượng kết quả AI và chi phí tài nguyên khi xử lý.",
  },
};

function resolveErrorMessage(error: unknown, fallbackMessage: string): string {
  if (error instanceof CmsApiError) {
    if (error.status === 401) {
      return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.";
    }

    if (error.status === 403) {
      return "Tài khoản hiện tại không có quyền quản lý cấu hình hệ thống.";
    }

    return error.message;
  }

  return fallbackMessage;
}

function buildDraftValues(settings: CmsSystemSettingItem[]): Record<string, string> {
  return Object.fromEntries(settings.map((item) => [item.key, item.value ?? ""]));
}

function isValueChanged(
  settings: CmsSystemSettingItem[],
  draftValues: Record<string, string>,
): boolean {
  return settings.some((item) => {
    if (!item.writable) {
      return false;
    }

    const nextValue = draftValues[item.key] ?? "";
    return nextValue !== item.value;
  });
}

export default function CmsSystemSettingsPage() {
  const [currentUser, setCurrentUser] = useState<CmsAuthUser | null>(null);
  const [settings, setSettings] = useState<CmsSystemSettingItem[]>([]);
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  const [persistToEnvFile, setPersistToEnvFile] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const canManageSystemSettings = useMemo(
    () => hasCmsPermission(currentUser, "system.manage_env_settings"),
    [currentUser],
  );

  const hasUnsavedChanges = useMemo(
    () => isValueChanged(settings, draftValues),
    [draftValues, settings],
  );

  const loadSettings = useCallback(async () => {
    const storedUser = readStoredCmsUser();
    setCurrentUser(storedUser);
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!storedUser) {
      setSettings([]);
      setDraftValues({});
      setIsLoading(false);
      setErrorMessage("Bạn chưa đăng nhập CMS. Vui lòng đăng nhập để tiếp tục.");
      return;
    }

    if (!hasCmsPermission(storedUser, "system.manage_env_settings")) {
      setSettings([]);
      setDraftValues({});
      setIsLoading(false);
      setErrorMessage("Tài khoản hiện tại không có quyền quản trị cấu hình hệ thống.");
      return;
    }

    setIsLoading(true);

    try {
      const payload = await listCmsSystemSettings();
      setSettings(payload.items);
      setDraftValues(buildDraftValues(payload.items));
    } catch (error) {
      setSettings([]);
      setDraftValues({});
      setErrorMessage(resolveErrorMessage(error, "Không thể tải cấu hình hệ thống."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  function handleResetDraft() {
    setDraftValues(buildDraftValues(settings));
    setPersistToEnvFile(false);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function handleSaveSettings() {
    if (!canManageSystemSettings) {
      return;
    }

    const updates = settings
      .filter((item) => item.writable)
      .map((item) => ({
        key: item.key,
        value: draftValues[item.key] ?? "",
        originalValue: item.value,
      }))
      .filter((item) => item.value !== item.originalValue)
      .map(({ key, value }) => ({ key, value }));

    if (!updates.length) {
      setErrorMessage("Không có thay đổi nào để lưu.");
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const payload = await updateCmsSystemSettings({
        updates,
        persistToEnvFile,
      });

      setSettings(payload.settings.items);
      setDraftValues(buildDraftValues(payload.settings.items));
      setPersistToEnvFile(false);

      const persistedNotice = payload.persistedFile
        ? ` Đã ghi xuống file ${payload.persistedFile}.`
        : "";
      setSuccessMessage(`Đã cập nhật ${payload.updatedKeys.join(", ")}.${persistedNotice}`);
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error, "Không thể cập nhật cấu hình hệ thống."));
    } finally {
      setIsSaving(false);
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
          <p className="kicker">CMS Admin</p>
          <h1 className="section-title" style={{ marginTop: "0.35rem" }}>
            Quản lý cấu hình hệ thống
          </h1>
          <p className="meta-text" style={{ marginTop: "0.65rem" }}>
            Cập nhật các biến môi trường đã được whitelist mà không cần chỉnh tay file cấu hình.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
          <Link className="pill" href="/cms/dashboard">
            Về bảng điều khiển
          </Link>
          <button
            type="button"
            className="pill"
            onClick={() => {
              void loadSettings();
            }}
            style={{
              cursor: "pointer",
              border: "1px solid var(--border-soft)",
              background: "transparent",
            }}
          >
            Làm mới dữ liệu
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

      {currentUser && !canManageSystemSettings && (
        <div className="surface" style={{ marginTop: "1rem", padding: "0.9rem" }}>
          <p className="meta-text" style={{ margin: 0 }}>
            Tài khoản của bạn hiện không có quyền quản trị cấu hình hệ thống.
          </p>
        </div>
      )}

      {currentUser && canManageSystemSettings && (
        <div style={{ marginTop: "1rem", display: "grid", gap: "0.8rem" }}>
          <div className="surface" style={{ padding: "0.85rem", border: "1px solid var(--border-soft)" }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
              <input
                type="checkbox"
                checked={persistToEnvFile}
                onChange={(event) => {
                  setPersistToEnvFile(event.target.checked);
                }}
              />
              <span>Ghi thay đổi xuống file env (dùng cho môi trường tự host)</span>
            </label>
          </div>

          {isLoading ? (
            <p className="meta-text" style={{ margin: 0 }}>
              Đang tải cấu hình hệ thống...
            </p>
          ) : !settings.length ? (
            <p className="meta-text" style={{ margin: 0 }}>
              Không có key cấu hình nào khả dụng.
            </p>
          ) : (
            settings.map((setting) => {
              const value = draftValues[setting.key] ?? "";
              const settingHint = SYSTEM_SETTING_HINTS[setting.key];

              return (
                <article
                  key={setting.key}
                  className="surface"
                  style={{
                    padding: "0.9rem",
                    border: "1px solid var(--border-soft)",
                    display: "grid",
                    gap: "0.55rem",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "0.65rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <strong>{setting.key}</strong>
                    <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                      <span className="pill">{setting.configured ? "Đã cấu hình" : "Chưa cấu hình"}</span>
                      {!setting.writable && <span className="pill">Chỉ đọc</span>}
                      {setting.isSecret && <span className="pill">Giá trị nhạy cảm</span>}
                    </div>
                  </div>

                  <p className="meta-text" style={{ margin: 0 }}>
                    {setting.description}
                  </p>

                  {settingHint && (
                    <div
                      style={{
                        border: "1px dashed var(--border-soft)",
                        borderRadius: 10,
                        padding: "0.55rem 0.65rem",
                        background: "color-mix(in srgb, var(--surface-muted), transparent 35%)",
                        display: "grid",
                        gap: "0.25rem",
                      }}
                    >
                      <p className="meta-text" style={{ margin: 0 }}>
                        <strong>Chú thích:</strong> {settingHint.note}
                      </p>
                      {settingHint.allowedValues && (
                        <p className="meta-text" style={{ margin: 0 }}>
                          <strong>Giá trị hợp lệ:</strong> {settingHint.allowedValues}
                        </p>
                      )}
                      {settingHint.impact && (
                        <p className="meta-text" style={{ margin: 0 }}>
                          <strong>Ảnh hưởng:</strong> {settingHint.impact}
                        </p>
                      )}
                    </div>
                  )}

                  <input
                    type="text"
                    value={value}
                    disabled={!setting.writable || isSaving}
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      setDraftValues((previousState) => ({
                        ...previousState,
                        [setting.key]: nextValue,
                      }));
                    }}
                    style={{
                      border: "1px solid var(--border-soft)",
                      borderRadius: 10,
                      padding: "0.55rem 0.65rem",
                      background: "var(--surface-muted)",
                    }}
                  />
                </article>
              );
            })
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="pill"
              disabled={isSaving || !hasUnsavedChanges}
              onClick={handleResetDraft}
              style={{
                border: "1px solid var(--border-soft)",
                background: "transparent",
                cursor: isSaving || !hasUnsavedChanges ? "not-allowed" : "pointer",
                opacity: isSaving || !hasUnsavedChanges ? 0.65 : 1,
              }}
            >
              Khôi phục thay đổi
            </button>

            <button
              type="button"
              className="pill"
              disabled={isSaving || !hasUnsavedChanges}
              onClick={() => {
                void handleSaveSettings();
              }}
              style={{
                border: "none",
                background: "var(--color-primary)",
                color: "white",
                cursor: isSaving || !hasUnsavedChanges ? "not-allowed" : "pointer",
                opacity: isSaving || !hasUnsavedChanges ? 0.65 : 1,
              }}
            >
              {isSaving ? "Đang lưu cấu hình..." : "Lưu cấu hình"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
