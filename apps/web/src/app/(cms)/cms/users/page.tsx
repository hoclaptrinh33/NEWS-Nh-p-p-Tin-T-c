"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CmsApiError,
  listCmsUsers,
  readStoredCmsUser,
  updateCmsUserRoles,
  updateCmsUserStatus,
  type CmsAuthUser,
  type CmsManagedUserItem,
  type CmsUserStatus,
} from "@/lib/cms-api-client";

const ROLE_OPTIONS = [
  { code: "writer", label: "Writer" },
  { code: "editor", label: "Editor" },
  { code: "admin", label: "Admin" },
] as const;

type RoleCode = (typeof ROLE_OPTIONS)[number]["code"];

const ROLE_ORDER: RoleCode[] = ["writer", "editor", "admin"];

const USER_STATUS_OPTIONS: Array<{ value: CmsUserStatus; label: string }> = [
  { value: "ACTIVE", label: "Kích hoạt" },
  { value: "SUSPENDED", label: "Tạm khóa" },
  { value: "INACTIVE", label: "Ngừng hoạt động" },
];

function resolveErrorMessage(error: unknown, fallbackMessage: string): string {
  if (error instanceof CmsApiError) {
    if (error.status === 401) {
      return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.";
    }

    if (error.status === 403) {
      return "Tài khoản hiện tại chưa có quyền quản trị người dùng.";
    }

    return error.message;
  }

  return fallbackMessage;
}

function normalizeRoleCodes(roleCodes: string[]): RoleCode[] {
  const normalized = Array.from(
    new Set(roleCodes.map((roleCode) => roleCode.trim().toLowerCase())),
  ).filter((roleCode): roleCode is RoleCode =>
    ROLE_OPTIONS.some((option) => option.code === roleCode),
  );

  return ROLE_ORDER.filter((roleCode) => normalized.includes(roleCode));
}

function isSameRoleSet(left: RoleCode[], right: RoleCode[]): boolean {
  if (left.length !== right.length) {
    return false;
  }

  return left.every((roleCode, index) => roleCode === right[index]);
}

function resolveStatusLabel(status: string): string {
  if (status === "ACTIVE") {
    return "Đang hoạt động";
  }

  if (status === "SUSPENDED") {
    return "Tạm khóa";
  }

  if (status === "INACTIVE") {
    return "Ngừng hoạt động";
  }

  return status;
}

export default function CmsUsersManagementPage() {
  const [currentUser, setCurrentUser] = useState<CmsAuthUser | null>(null);
  const [users, setUsers] = useState<CmsManagedUserItem[]>([]);
  const [editedRoleCodesByUserId, setEditedRoleCodesByUserId] = useState<
    Record<string, RoleCode[]>
  >({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingUserId, setIsSavingUserId] = useState<string | null>(null);
  const [isUpdatingStatusUserId, setIsUpdatingStatusUserId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isCurrentUserAdmin = useMemo(() => {
    return currentUser?.roles.includes("admin") ?? false;
  }, [currentUser]);

  const loadUsers = useCallback(async () => {
    const storedUser = readStoredCmsUser();
    setCurrentUser(storedUser);
    setSuccessMessage(null);
    setErrorMessage(null);

    if (!storedUser) {
      setUsers([]);
      setEditedRoleCodesByUserId({});
      setIsLoading(false);
      setErrorMessage("Bạn chưa đăng nhập CMS. Vui lòng đăng nhập để tiếp tục.");
      return;
    }

    if (!storedUser.roles.includes("admin")) {
      setUsers([]);
      setEditedRoleCodesByUserId({});
      setIsLoading(false);
      setErrorMessage("Tài khoản hiện tại không có quyền quản trị người dùng.");
      return;
    }

    setIsLoading(true);

    try {
      const payload = await listCmsUsers();
      setUsers(payload);
      setEditedRoleCodesByUserId(
        Object.fromEntries(
          payload.map((user) => [user.id, normalizeRoleCodes(user.roleCodes)]),
        ),
      );
    } catch (error) {
      setUsers([]);
      setEditedRoleCodesByUserId({});
      setErrorMessage(resolveErrorMessage(error, "Không thể tải danh sách người dùng CMS."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  function handleToggleRole(userId: string, roleCode: RoleCode) {
    setEditedRoleCodesByUserId((previousState) => {
      const currentRoleCodes = previousState[userId] ?? [];
      const hasRole = currentRoleCodes.includes(roleCode);

      if (hasRole) {
        if (currentRoleCodes.length <= 1) {
          return previousState;
        }

        return {
          ...previousState,
          [userId]: ROLE_ORDER.filter(
            (currentRoleCode) =>
              currentRoleCode !== roleCode && currentRoleCodes.includes(currentRoleCode),
          ),
        };
      }

      const mergedRoleCodes = ROLE_ORDER.filter(
        (currentRoleCode) =>
          currentRoleCodes.includes(currentRoleCode) || currentRoleCode === roleCode,
      );

      return {
        ...previousState,
        [userId]: mergedRoleCodes,
      };
    });
  }

  function hasRoleChange(user: CmsManagedUserItem): boolean {
    const persistedRoleCodes = normalizeRoleCodes(user.roleCodes);
    const editedRoleCodes = editedRoleCodesByUserId[user.id] ?? persistedRoleCodes;

    return !isSameRoleSet(persistedRoleCodes, editedRoleCodes);
  }

  async function handleSaveRoles(user: CmsManagedUserItem) {
    if (!currentUser) {
      return;
    }

    if (currentUser.id === user.id) {
      setErrorMessage("Bạn không thể tự thay đổi vai trò của chính mình.");
      return;
    }

    const editedRoleCodes = editedRoleCodesByUserId[user.id] ?? normalizeRoleCodes(user.roleCodes);

    if (!editedRoleCodes.length) {
      setErrorMessage("Mỗi tài khoản cần có ít nhất một vai trò.");
      return;
    }

    setIsSavingUserId(user.id);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const updatedUser = await updateCmsUserRoles(user.id, editedRoleCodes);
      setUsers((previousState) =>
        previousState.map((item) => {
          if (item.id !== updatedUser.id) {
            return item;
          }

          return updatedUser;
        }),
      );
      setEditedRoleCodesByUserId((previousState) => ({
        ...previousState,
        [updatedUser.id]: normalizeRoleCodes(updatedUser.roleCodes),
      }));
      setSuccessMessage(`Đã cập nhật vai trò cho ${updatedUser.fullName}.`);
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error, "Không thể cập nhật vai trò người dùng."));
    } finally {
      setIsSavingUserId(null);
    }
  }

  async function handleUpdateStatus(user: CmsManagedUserItem, nextStatus: CmsUserStatus) {
    if (!currentUser) {
      return;
    }

    if (currentUser.id === user.id) {
      setErrorMessage("Bạn không thể tự thay đổi trạng thái tài khoản của chính mình.");
      return;
    }

    if (user.status === nextStatus) {
      return;
    }

    const note =
      typeof window !== "undefined"
        ? (window.prompt("Ghi chú thay đổi trạng thái (không bắt buộc):", "") ?? "").trim()
        : "";

    setIsUpdatingStatusUserId(user.id);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const updatedUser = await updateCmsUserStatus(user.id, nextStatus, note || undefined);
      setUsers((previousState) =>
        previousState.map((item) => {
          if (item.id !== updatedUser.id) {
            return item;
          }

          return updatedUser;
        }),
      );
      setSuccessMessage(
        `Đã cập nhật trạng thái ${updatedUser.fullName} thành ${resolveStatusLabel(updatedUser.status)}.`,
      );
    } catch (error) {
      setErrorMessage(resolveErrorMessage(error, "Không thể cập nhật trạng thái người dùng."));
    } finally {
      setIsUpdatingStatusUserId(null);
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
            Quản lý người dùng và vai trò
          </h1>
          <p className="meta-text" style={{ marginTop: "0.65rem" }}>
            Chỉ tài khoản admin mới có thể gán hoặc thu hồi vai trò của người dùng CMS.
          </p>
        </div>

        <button
          type="button"
          className="pill"
          onClick={() => {
            void loadUsers();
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

      {currentUser && !isCurrentUserAdmin && (
        <div className="surface" style={{ marginTop: "1rem", padding: "0.9rem" }}>
          <p className="meta-text" style={{ margin: 0 }}>
            Tài khoản của bạn hiện không có quyền truy cập trang này.
          </p>
        </div>
      )}

      {currentUser && isCurrentUserAdmin && (
        <div style={{ marginTop: "1rem", display: "grid", gap: "0.7rem" }}>
          {isLoading ? (
            <p className="meta-text" style={{ margin: 0 }}>
              Đang tải danh sách người dùng...
            </p>
          ) : !users.length ? (
            <p className="meta-text" style={{ margin: 0 }}>
              Chưa có người dùng nào trong hệ thống CMS.
            </p>
          ) : (
            users.map((user) => {
              const editedRoleCodes =
                editedRoleCodesByUserId[user.id] ?? normalizeRoleCodes(user.roleCodes);
              const isSavingCurrentUser = isSavingUserId === user.id;
              const isUpdatingCurrentUserStatus = isUpdatingStatusUserId === user.id;
              const isSelf = currentUser.id === user.id;

              return (
                <article key={user.id} className="surface" style={{ padding: "0.9rem" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "0.65rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <h2 style={{ margin: 0, fontSize: "1.08rem" }}>{user.fullName}</h2>
                      <p className="meta-text" style={{ margin: "0.35rem 0 0" }}>
                        {user.email} · ID: {user.id}
                      </p>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                      <span className="pill">Trạng thái: {resolveStatusLabel(user.status)}</span>
                    </div>
                  </div>

                  <p className="meta-text" style={{ marginTop: "0.6rem", marginBottom: 0 }}>
                    Vai trò hiện tại: {user.roles.map((role) => role.name).join(", ") || "Chưa có vai trò"}
                  </p>

                  <fieldset
                    style={{
                      border: "1px solid var(--border-soft)",
                      borderRadius: 12,
                      marginTop: "0.7rem",
                      padding: "0.65rem",
                    }}
                    disabled={isSavingCurrentUser || isUpdatingCurrentUserStatus || isSelf}
                  >
                    <legend className="meta-text" style={{ padding: "0 0.25rem" }}>
                      Chọn vai trò muốn gán
                    </legend>

                    <div style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap" }}>
                      {ROLE_OPTIONS.map((roleOption) => (
                        <label
                          key={roleOption.code}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.4rem",
                            cursor: isSavingCurrentUser || isSelf ? "not-allowed" : "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={editedRoleCodes.includes(roleOption.code)}
                            onChange={() => handleToggleRole(user.id, roleOption.code)}
                          />
                          <span>{roleOption.label}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {isSelf && (
                    <p className="meta-text" style={{ margin: "0.6rem 0 0" }}>
                      Đây là tài khoản của bạn, hệ thống không cho phép tự chỉnh vai trò để tránh khóa quyền ngoài ý muốn.
                    </p>
                  )}

                  <div
                    style={{
                      marginTop: "0.8rem",
                      display: "grid",
                      gap: "0.45rem",
                    }}
                  >
                    <p className="meta-text" style={{ margin: 0 }}>
                      Cập nhật trạng thái tài khoản
                    </p>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                      {USER_STATUS_OPTIONS.map((statusOption) => {
                        const isSelected = user.status === statusOption.value;
                        const disabled = isSelf || isUpdatingCurrentUserStatus || isSelected;

                        return (
                          <button
                            key={statusOption.value}
                            type="button"
                            className="pill"
                            disabled={disabled}
                            onClick={() => {
                              void handleUpdateStatus(user, statusOption.value);
                            }}
                            style={{
                              border: "1px solid var(--border-soft)",
                              background: isSelected
                                ? "color-mix(in srgb, var(--color-primary), white 78%)"
                                : "transparent",
                              fontWeight: isSelected ? 700 : 600,
                              cursor: disabled ? "not-allowed" : "pointer",
                              opacity: disabled ? 0.65 : 1,
                            }}
                          >
                            {statusOption.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ marginTop: "0.8rem", display: "flex", justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      className="pill"
                      disabled={
                        isSelf ||
                        isSavingCurrentUser ||
                        isUpdatingCurrentUserStatus ||
                        !hasRoleChange(user)
                      }
                      onClick={() => {
                        void handleSaveRoles(user);
                      }}
                      style={{
                        border: "1px solid var(--border-soft)",
                        background: "transparent",
                        cursor:
                          isSelf || isSavingCurrentUser || isUpdatingCurrentUserStatus || !hasRoleChange(user)
                            ? "not-allowed"
                            : "pointer",
                        opacity:
                          isSelf || isSavingCurrentUser || isUpdatingCurrentUserStatus || !hasRoleChange(user)
                            ? 0.6
                            : 1,
                      }}
                    >
                      {isSavingCurrentUser ? "Đang cập nhật..." : "Cập nhật vai trò"}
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
