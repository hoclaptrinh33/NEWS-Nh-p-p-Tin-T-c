"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CmsApiError,
  createCmsCategory,
  deleteCmsCategory,
  hasCmsPermission,
  listCmsCategories,
  readStoredCmsUser,
  updateCmsCategory,
  type CmsAuthUser,
  type CmsCategoryItem,
} from "@/lib/cms-api-client";

function resolveErrorMessage(error: unknown, fallbackMessage: string): string {
  if (error instanceof CmsApiError) {
    if (error.status === 401) {
      return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.";
    }

    if (error.status === 403) {
      return "Tài khoản hiện tại không có quyền thao tác chuyên mục.";
    }

    return error.message;
  }

  return fallbackMessage;
}

function formatTimestamp(isoTime?: string): string {
  if (!isoTime) {
    return "-";
  }

  const parsedDate = new Date(isoTime);
  if (Number.isNaN(parsedDate.getTime())) {
    return "-";
  }

  return parsedDate.toLocaleString("vi-VN");
}

export default function CmsCategoriesPage() {
  const [currentUser, setCurrentUser] = useState<CmsAuthUser | null>(null);
  const [categories, setCategories] = useState<CmsCategoryItem[]>([]);
  const [draftNames, setDraftNames] = useState<Record<string, string>>({});
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const canReadCategories = useMemo(
    () => hasCmsPermission(currentUser, "categories.read"),
    [currentUser],
  );

  const canManageCategories = useMemo(
    () => hasCmsPermission(currentUser, "categories.manage"),
    [currentUser],
  );

  const loadCategories = useCallback(async () => {
    const storedUser = readStoredCmsUser();
    setCurrentUser(storedUser);
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!storedUser) {
      setCategories([]);
      setDraftNames({});
      setIsLoading(false);
      setErrorMessage("Bạn chưa đăng nhập CMS. Vui lòng đăng nhập để tiếp tục.");
      return;
    }

    if (!hasCmsPermission(storedUser, "categories.read")) {
      setCategories([]);
      setDraftNames({});
      setIsLoading(false);
      setErrorMessage("Tài khoản hiện tại không có quyền xem danh sách chuyên mục.");
      return;
    }

    setIsLoading(true);

    try {
      const payload = await listCmsCategories();
      setCategories(payload);
      setDraftNames(
        Object.fromEntries(payload.map((category) => [category.id, category.name])),
      );
    } catch (error) {
      setCategories([]);
      setDraftNames({});
      setErrorMessage(resolveErrorMessage(error, "Không thể tải danh sách chuyên mục."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  async function handleCreateCategory() {
    if (!canManageCategories) {
      return;
    }

    const normalizedName = newCategoryName.trim();
    if (normalizedName.length < 2) {
      setErrorMessage("Tên chuyên mục cần tối thiểu 2 ký tự.");
      return;
    }

    setProcessingId("create");
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const createdCategory = await createCmsCategory({ name: normalizedName });
      setCategories((previousState) =>
        [...previousState, createdCategory].sort((left, right) =>
          left.name.localeCompare(right.name, "vi"),
        ),
      );
      setDraftNames((previousState) => ({
        ...previousState,
        [createdCategory.id]: createdCategory.name,
      }));
      setNewCategoryName("");
      setSuccessMessage(`Đã tạo chuyên mục ${createdCategory.name}.`);
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error, "Không thể tạo chuyên mục mới."));
    } finally {
      setProcessingId(null);
    }
  }

  async function handleUpdateCategory(category: CmsCategoryItem) {
    if (!canManageCategories) {
      return;
    }

    const nextName = (draftNames[category.id] ?? category.name).trim();
    if (nextName.length < 2) {
      setErrorMessage("Tên chuyên mục cần tối thiểu 2 ký tự.");
      return;
    }

    if (nextName === category.name) {
      return;
    }

    setProcessingId(`update-${category.id}`);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const updatedCategory = await updateCmsCategory(category.id, { name: nextName });
      setCategories((previousState) =>
        previousState
          .map((item) => (item.id === updatedCategory.id ? updatedCategory : item))
          .sort((left, right) => left.name.localeCompare(right.name, "vi")),
      );
      setDraftNames((previousState) => ({
        ...previousState,
        [updatedCategory.id]: updatedCategory.name,
      }));
      setSuccessMessage(`Đã cập nhật chuyên mục ${updatedCategory.name}.`);
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error, "Không thể cập nhật chuyên mục."));
    } finally {
      setProcessingId(null);
    }
  }

  async function handleDeleteCategory(category: CmsCategoryItem) {
    if (!canManageCategories) {
      return;
    }

    if (typeof window !== "undefined") {
      const accepted = window.confirm(
        `Bạn có chắc chắn muốn xóa chuyên mục "${category.name}" không?`,
      );
      if (!accepted) {
        return;
      }
    }

    setProcessingId(`delete-${category.id}`);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await deleteCmsCategory(category.id);
      setCategories((previousState) =>
        previousState.filter((item) => item.id !== category.id),
      );
      setDraftNames((previousState) => {
        const nextState = { ...previousState };
        delete nextState[category.id];
        return nextState;
      });
      setSuccessMessage(`Đã xóa chuyên mục ${category.name}.`);
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error, "Không thể xóa chuyên mục."));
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
          <p className="kicker">CMS Content</p>
          <h1 className="section-title" style={{ marginTop: "0.35rem" }}>
            Quản lý chuyên mục
          </h1>
          <p className="meta-text" style={{ marginTop: "0.65rem" }}>
            Quản trị danh mục hiển thị trên trang độc giả và trong luồng biên tập.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
          <Link className="pill" href="/cms/tags">
            Đi đến quản lý tag
          </Link>
          <button
            type="button"
            className="pill"
            onClick={() => {
              void loadCategories();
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

      {currentUser && !canReadCategories && (
        <div className="surface" style={{ marginTop: "1rem", padding: "0.9rem" }}>
          <p className="meta-text" style={{ margin: 0 }}>
            Tài khoản của bạn hiện không có quyền xem chuyên mục.
          </p>
        </div>
      )}

      {currentUser && canReadCategories && (
        <div style={{ marginTop: "1rem", display: "grid", gap: "0.8rem" }}>
          {canManageCategories && (
            <div className="surface" style={{ padding: "0.9rem", border: "1px solid var(--border-soft)" }}>
              <p className="meta-text" style={{ marginTop: 0 }}>
                Tạo chuyên mục mới
              </p>

              <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(event) => {
                    setNewCategoryName(event.target.value);
                  }}
                  placeholder="Ví dụ: Công nghệ"
                  style={{
                    flex: "1 1 280px",
                    border: "1px solid var(--border-soft)",
                    borderRadius: 10,
                    padding: "0.55rem 0.65rem",
                    background: "var(--surface-muted)",
                  }}
                />

                <button
                  type="button"
                  className="pill"
                  disabled={processingId === "create"}
                  onClick={() => {
                    void handleCreateCategory();
                  }}
                  style={{
                    border: "none",
                    background: "var(--color-primary)",
                    color: "white",
                    cursor: processingId === "create" ? "not-allowed" : "pointer",
                    opacity: processingId === "create" ? 0.7 : 1,
                  }}
                >
                  {processingId === "create" ? "Đang tạo..." : "Tạo chuyên mục"}
                </button>
              </div>
            </div>
          )}

          {isLoading ? (
            <p className="meta-text" style={{ margin: 0 }}>
              Đang tải danh sách chuyên mục...
            </p>
          ) : !categories.length ? (
            <p className="meta-text" style={{ margin: 0 }}>
              Chưa có chuyên mục nào trong hệ thống.
            </p>
          ) : (
            categories.map((category) => {
              const isUpdating = processingId === `update-${category.id}`;
              const isDeleting = processingId === `delete-${category.id}`;
              const draftName = draftNames[category.id] ?? category.name;
              const canSave = canManageCategories && draftName.trim() !== category.name;

              return (
                <article
                  key={category.id}
                  className="surface"
                  style={{
                    padding: "0.9rem",
                    border: "1px solid var(--border-soft)",
                    display: "grid",
                    gap: "0.65rem",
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
                    <div>
                      <h2 style={{ margin: 0, fontSize: "1.08rem" }}>{category.name}</h2>
                      <p className="meta-text" style={{ margin: "0.35rem 0 0" }}>
                        Slug: {category.slug} · Cập nhật: {formatTimestamp(category.updatedAt)}
                      </p>
                    </div>

                    <span className="pill">ID: {category.id}</span>
                  </div>

                  <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                    <input
                      type="text"
                      value={draftName}
                      onChange={(event) => {
                        const nextName = event.target.value;
                        setDraftNames((previousState) => ({
                          ...previousState,
                          [category.id]: nextName,
                        }));
                      }}
                      disabled={!canManageCategories || isUpdating || isDeleting}
                      style={{
                        flex: "1 1 280px",
                        border: "1px solid var(--border-soft)",
                        borderRadius: 10,
                        padding: "0.55rem 0.65rem",
                        background: "var(--surface-muted)",
                      }}
                    />

                    {canManageCategories && (
                      <>
                        <button
                          type="button"
                          className="pill"
                          disabled={!canSave || isUpdating || isDeleting}
                          onClick={() => {
                            void handleUpdateCategory(category);
                          }}
                          style={{
                            border: "1px solid var(--border-soft)",
                            background: "transparent",
                            cursor: !canSave || isUpdating || isDeleting ? "not-allowed" : "pointer",
                            opacity: !canSave || isUpdating || isDeleting ? 0.65 : 1,
                          }}
                        >
                          {isUpdating ? "Đang lưu..." : "Lưu tên mới"}
                        </button>

                        <button
                          type="button"
                          className="pill"
                          disabled={isUpdating || isDeleting}
                          onClick={() => {
                            void handleDeleteCategory(category);
                          }}
                          style={{
                            border: "1px solid color-mix(in srgb, var(--color-danger), transparent 45%)",
                            background: "color-mix(in srgb, var(--color-danger), transparent 92%)",
                            color: "var(--color-danger)",
                            cursor: isUpdating || isDeleting ? "not-allowed" : "pointer",
                            opacity: isUpdating || isDeleting ? 0.65 : 1,
                          }}
                        >
                          {isDeleting ? "Đang xóa..." : "Xóa chuyên mục"}
                        </button>
                      </>
                    )}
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
