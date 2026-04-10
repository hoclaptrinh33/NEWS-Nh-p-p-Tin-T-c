"use client";

import type { ApiEnvelope, PaginationMeta } from "@/lib/contracts";

const DEFAULT_API_BASE_URL = "http://localhost:38789/v1";
const CMS_CSRF_STORAGE_KEY = "news_cms_csrf_token";
const CMS_USER_STORAGE_KEY = "news_cms_user";

function isPublicAuthPath(path: string): boolean {
  return [
    "/auth/login",
    "/auth/csrf",
    "/auth/refresh",
    "/auth/forgot-password",
    "/auth/reset-password",
  ].includes(path);
}

function redirectToCmsLogin(): void {
  if (typeof window === "undefined") {
    return;
  }

  if (window.location.pathname.startsWith("/cms/login")) {
    return;
  }

  const nextPath = `${window.location.pathname}${window.location.search}`;
  const nextParam = encodeURIComponent(nextPath);
  window.location.replace(`/cms/login?next=${nextParam}`);
}

export class CmsApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "CmsApiError";
    this.status = status;
    this.code = code;
  }
}

export type CmsAuthUser = {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
  permissions: string[];
};

export type CmsLoginResult = {
  user: Omit<CmsAuthUser, "permissions">;
  permissions: string[];
};

export type CmsCategoryItem = {
  id: string;
  name: string;
  slug: string;
  createdAt?: string;
  updatedAt?: string;
};

export type CmsTagItem = {
  id: string;
  name: string;
  slug: string;
  createdAt?: string;
  updatedAt?: string;
};

export type CmsArticleItem = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  workflowStatus: "DRAFT" | "PENDING_REVIEW" | "APPROVED" | "PUBLISHED" | "ARCHIVED";
  publishedAt: string | null;
  updatedAt: string;
  isHighlighted?: boolean;
  highlightScore?: CmsArticleHighlightScore | null;
  author: {
    id: string;
    email: string;
    fullName: string;
  };
  categoryIds: number[];
  tagIds: number[];
  mediaIds: number[];
};

export type CmsArticleHighlightScore = {
  id: string;
  finalScore: number;
  passedThreshold: boolean;
  isManualOverride: boolean;
  summary: string | null;
  scoredAt: string;
};

export type CmsArticleDetail = CmsArticleItem & {
  body: string;
  createdAt: string;
};

export type CmsArticleListPayload = {
  items: CmsArticleItem[];
  pagination: PaginationMeta;
};

export type CreateCmsArticleInput = {
  title: string;
  excerpt?: string;
  body: string;
  categoryIds: number[];
  tagIds?: number[];
  mediaIds?: number[];
};

export type UpdateCmsArticleInput = {
  title?: string;
  excerpt?: string;
  body?: string;
  categoryIds?: number[];
  tagIds?: number[];
  mediaIds?: number[];
};

export type CreateCmsTagInput = {
  name: string;
};

export type UpdateCmsTagInput = {
  name: string;
};

export type CreateCmsCategoryInput = {
  name: string;
};

export type UpdateCmsCategoryInput = {
  name: string;
};

export type CmsManagedUserRole = {
  code: string;
  name: string;
};

export type CmsManagedUserItem = {
  id: string;
  email: string;
  fullName: string;
  status: "ACTIVE" | "SUSPENDED" | "INACTIVE" | string;
  roleCodes: string[];
  roles: CmsManagedUserRole[];
  createdAt: string;
  updatedAt: string;
};

export type CmsUserStatus = "ACTIVE" | "SUSPENDED" | "INACTIVE";

export type CmsHighlightItem = {
  id: string;
  article: {
    id: string;
    slug: string;
    title: string;
    excerpt: string | null;
    workflowStatus: "DRAFT" | "PENDING_REVIEW" | "APPROVED" | "PUBLISHED" | "ARCHIVED";
    publishedAt: string | null;
    updatedAt: string;
  };
  ruleScore: number;
  aiScore: number;
  finalScore: number;
  passedThreshold: boolean;
  isManualOverride: boolean;
  latestSummary: string | null;
  scoredAt: string;
};

export type CmsHighlightListPayload = {
  items: CmsHighlightItem[];
  pagination: PaginationMeta;
};

export type UpdateCmsHighlightOverrideInput = {
  ruleScore?: number;
  aiScore?: number;
  finalScore?: number;
  passedThreshold?: boolean;
  note?: string;
};

export type CmsHighlightOverrideResult = {
  id: string;
  article: {
    id: string;
    slug: string;
    title: string;
  };
  ruleScore: number;
  aiScore: number;
  finalScore: number;
  passedThreshold: boolean;
  isManualOverride: boolean;
  scoredAt: string;
};

export type CmsSystemSettingItem = {
  key: string;
  description: string;
  writable: boolean;
  isSecret: boolean;
  configured: boolean;
  value: string;
};

export type CmsSystemSettingsPayload = {
  items: CmsSystemSettingItem[];
  totalItems: number;
  updatedAt: string;
};

export type UpdateCmsSystemSettingsInput = {
  updates: Array<{
    key: string;
    value: string;
  }>;
  persistToEnvFile?: boolean;
};

export type CmsMediaItem = {
  id: string;
  fileUrl: string;
  storage: string;
  mediaType: string;
  mimeType: string;
  sizeBytes: number;
  folder: string | null;
  altText: string | null;
  caption: string | null;
  createdAt: string;
};

export type UploadCmsMediaInput = {
  file: File;
  folder?: string;
  altText?: string;
  caption?: string;
};

function resolveApiBaseUrl(): string {
  const configuredBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (configuredBaseUrl && configuredBaseUrl.trim().length > 0) {
    return configuredBaseUrl;
  }

  return DEFAULT_API_BASE_URL;
}

function buildUrl(path: string, query?: Record<string, string | number | boolean | undefined>): string {
  const baseUrl = resolveApiBaseUrl();
  const safePath = path.startsWith("/") ? path : `/${path}`;

  if (!query) {
    return `${baseUrl}${safePath}`;
  }

  const searchParams = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === "") {
      return;
    }
    searchParams.set(key, String(value));
  });

  const queryString = searchParams.toString();
  if (!queryString) {
    return `${baseUrl}${safePath}`;
  }

  return `${baseUrl}${safePath}?${queryString}`;
}

async function requestCms<T>(
  path: string,
  options?: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    query?: Record<string, string | number | boolean | undefined>;
    csrfToken?: string;
  },
): Promise<T> {
  const method = options?.method ?? "GET";
  const isFormDataBody =
    typeof FormData !== "undefined" && options?.body instanceof FormData;

  const headers = new Headers({
    Accept: "application/json",
  });

  if (options?.csrfToken) {
    headers.set("X-CSRF-Token", options.csrfToken);
  }

  if (options?.body !== undefined && !isFormDataBody) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(buildUrl(path, options?.query), {
    method,
    headers,
    credentials: "include",
    body:
      options?.body !== undefined
        ? isFormDataBody
          ? (options.body as FormData)
          : JSON.stringify(options.body)
        : undefined,
  });

  let envelope: ApiEnvelope<T> | null = null;
  try {
    envelope = (await response.json()) as ApiEnvelope<T>;
  } catch {
    envelope = null;
  }

  if (!response.ok || !envelope?.success || envelope.data === null) {
    if (response.status === 401 && !isPublicAuthPath(path)) {
      clearCmsSessionState();
      redirectToCmsLogin();
    }

    const fallbackMessage = `Yêu cầu thất bại (${response.status})`;
    throw new CmsApiError(
      envelope?.error?.message ?? fallbackMessage,
      response.status,
      envelope?.error?.code,
    );
  }

  return envelope.data;
}

export function readStoredCmsUser(): CmsAuthUser | null {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(CMS_USER_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<CmsAuthUser>;
    if (!parsed?.id || !parsed?.email || !Array.isArray(parsed.roles)) {
      return null;
    }

    return {
      id: parsed.id,
      email: parsed.email,
      fullName: parsed.fullName ?? parsed.email,
      roles: parsed.roles,
      permissions: Array.isArray(parsed.permissions)
        ? parsed.permissions.filter((permission): permission is string => typeof permission === "string")
        : [],
    };
  } catch {
    return null;
  }
}

export function storeCmsUser(user: CmsAuthUser): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(CMS_USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearCmsSessionState(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(CMS_CSRF_STORAGE_KEY);
  window.localStorage.removeItem(CMS_USER_STORAGE_KEY);
}

export function readStoredCsrfToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  const token = window.localStorage.getItem(CMS_CSRF_STORAGE_KEY);
  return token && token.trim().length > 0 ? token : null;
}

function storeCsrfToken(token: string): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(CMS_CSRF_STORAGE_KEY, token);
}

export async function fetchCsrfToken(): Promise<string> {
  const data = await requestCms<{ csrfToken: string }>("/auth/csrf");
  storeCsrfToken(data.csrfToken);
  return data.csrfToken;
}

export async function ensureCsrfToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh) {
    const currentToken = readStoredCsrfToken();
    if (currentToken) {
      return currentToken;
    }
  }

  return fetchCsrfToken();
}

async function withCsrfRetry<T>(operation: (csrfToken: string) => Promise<T>): Promise<T> {
  const firstToken = await ensureCsrfToken();

  try {
    return await operation(firstToken);
  } catch (error) {
    if (error instanceof CmsApiError && error.status === 403) {
      const refreshedToken = await ensureCsrfToken(true);
      return operation(refreshedToken);
    }

    throw error;
  }
}

export async function loginCms(email: string, password: string): Promise<CmsLoginResult> {
  const loginResult = await requestCms<CmsLoginResult>("/auth/login", {
    method: "POST",
    body: {
      email,
      password,
    },
  });

  storeCmsUser({
    ...loginResult.user,
    permissions: loginResult.permissions,
  });
  await fetchCsrfToken();

  return loginResult;
}

export function hasCmsPermission(user: CmsAuthUser | null, permission: string): boolean {
  if (!user) {
    return false;
  }

  if (user.roles.includes("admin")) {
    return true;
  }

  return user.permissions.includes(permission);
}

export async function logoutCms(): Promise<void> {
  await withCsrfRetry((csrfToken) =>
    requestCms<{ message: string }>("/auth/logout", {
      method: "POST",
      csrfToken,
    }),
  );

  clearCmsSessionState();
}

export async function listCmsArticles(query?: {
  page?: number;
  pageSize?: number;
  search?: string;
  workflowStatus?: "DRAFT" | "PENDING_REVIEW" | "APPROVED" | "PUBLISHED" | "ARCHIVED";
  authorId?: number;
}): Promise<CmsArticleListPayload> {
  return requestCms<CmsArticleListPayload>("/cms/articles", {
    query,
  });
}

export async function listCmsCategories(): Promise<CmsCategoryItem[]> {
  return requestCms<CmsCategoryItem[]>("/cms/categories");
}

export async function createCmsCategory(input: CreateCmsCategoryInput): Promise<CmsCategoryItem> {
  return withCsrfRetry((csrfToken) =>
    requestCms<CmsCategoryItem>("/cms/categories", {
      method: "POST",
      csrfToken,
      body: input,
    }),
  );
}

export async function updateCmsCategory(
  categoryId: string,
  input: UpdateCmsCategoryInput,
): Promise<CmsCategoryItem> {
  return withCsrfRetry((csrfToken) =>
    requestCms<CmsCategoryItem>(`/cms/categories/${categoryId}`, {
      method: "PATCH",
      csrfToken,
      body: input,
    }),
  );
}

export async function deleteCmsCategory(
  categoryId: string,
): Promise<{ id: string; deleted: boolean }> {
  return withCsrfRetry((csrfToken) =>
    requestCms<{ id: string; deleted: boolean }>(`/cms/categories/${categoryId}`, {
      method: "DELETE",
      csrfToken,
    }),
  );
}

export async function listCmsTags(): Promise<CmsTagItem[]> {
  return requestCms<CmsTagItem[]>("/cms/tags");
}

export async function createCmsTag(input: CreateCmsTagInput): Promise<CmsTagItem> {
  return withCsrfRetry((csrfToken) =>
    requestCms<CmsTagItem>("/cms/tags", {
      method: "POST",
      csrfToken,
      body: input,
    }),
  );
}

export async function updateCmsTag(tagId: string, input: UpdateCmsTagInput): Promise<CmsTagItem> {
  return withCsrfRetry((csrfToken) =>
    requestCms<CmsTagItem>(`/cms/tags/${tagId}`, {
      method: "PATCH",
      csrfToken,
      body: input,
    }),
  );
}

export async function deleteCmsTag(tagId: string): Promise<{ id: string; deleted: boolean }> {
  return withCsrfRetry((csrfToken) =>
    requestCms<{ id: string; deleted: boolean }>(`/cms/tags/${tagId}`, {
      method: "DELETE",
      csrfToken,
    }),
  );
}

export async function createCmsArticle(input: CreateCmsArticleInput): Promise<CmsArticleItem> {
  return withCsrfRetry((csrfToken) =>
    requestCms<CmsArticleItem>("/cms/articles", {
      method: "POST",
      csrfToken,
      body: input,
    }),
  );
}

export async function getCmsArticleDetail(articleId: string): Promise<CmsArticleDetail> {
  return requestCms<CmsArticleDetail>(`/cms/articles/${articleId}`);
}

export async function updateCmsArticle(
  articleId: string,
  input: UpdateCmsArticleInput,
): Promise<CmsArticleItem> {
  return withCsrfRetry((csrfToken) =>
    requestCms<CmsArticleItem>(`/cms/articles/${articleId}`, {
      method: "PATCH",
      csrfToken,
      body: input,
    }),
  );
}

export async function listCmsMedia(): Promise<CmsMediaItem[]> {
  return requestCms<CmsMediaItem[]>("/cms/media");
}

export async function uploadCmsMedia(input: UploadCmsMediaInput): Promise<CmsMediaItem> {
  const formData = new FormData();
  formData.append("file", input.file);

  if (input.folder) {
    formData.append("folder", input.folder);
  }

  if (input.altText) {
    formData.append("altText", input.altText);
  }

  if (input.caption) {
    formData.append("caption", input.caption);
  }

  return withCsrfRetry((csrfToken) =>
    requestCms<CmsMediaItem>("/cms/media", {
      method: "POST",
      csrfToken,
      body: formData,
    }),
  );
}

export async function deleteCmsMedia(mediaId: string): Promise<{ id: string; deleted: boolean }> {
  return withCsrfRetry((csrfToken) =>
    requestCms<{ id: string; deleted: boolean }>(`/cms/media/${mediaId}`, {
      method: "DELETE",
      csrfToken,
    }),
  );
}

export async function listCmsUsers(): Promise<CmsManagedUserItem[]> {
  return requestCms<CmsManagedUserItem[]>("/cms/users");
}

export async function updateCmsUserRoles(
  userId: string,
  roleCodes: string[],
): Promise<CmsManagedUserItem> {
  return withCsrfRetry((csrfToken) =>
    requestCms<CmsManagedUserItem>(`/cms/users/${userId}/roles`, {
      method: "PATCH",
      csrfToken,
      body: {
        roleCodes,
      },
    }),
  );
}

export async function updateCmsUserStatus(
  userId: string,
  status: CmsUserStatus,
  note?: string,
): Promise<CmsManagedUserItem> {
  return withCsrfRetry((csrfToken) =>
    requestCms<CmsManagedUserItem>(`/cms/users/${userId}/status`, {
      method: "PATCH",
      csrfToken,
      body: {
        status,
        note,
      },
    }),
  );
}

export async function submitCmsArticle(articleId: string): Promise<CmsArticleItem> {
  return withCsrfRetry((csrfToken) =>
    requestCms<CmsArticleItem>(`/cms/articles/${articleId}/submit`, {
      method: "POST",
      csrfToken,
      body: {},
    }),
  );
}

export async function approveCmsArticle(articleId: string): Promise<CmsArticleItem> {
  return withCsrfRetry((csrfToken) =>
    requestCms<CmsArticleItem>(`/cms/articles/${articleId}/approve`, {
      method: "POST",
      csrfToken,
      body: {},
    }),
  );
}

export async function rejectCmsArticle(articleId: string, note?: string): Promise<CmsArticleItem> {
  return withCsrfRetry((csrfToken) =>
    requestCms<CmsArticleItem>(`/cms/articles/${articleId}/reject`, {
      method: "POST",
      csrfToken,
      body: {
        note,
      },
    }),
  );
}

export async function publishCmsArticle(articleId: string): Promise<CmsArticleItem> {
  return withCsrfRetry((csrfToken) =>
    requestCms<CmsArticleItem>(`/cms/articles/${articleId}/publish`, {
      method: "POST",
      csrfToken,
      body: {},
    }),
  );
}

export async function unpublishCmsArticle(articleId: string): Promise<CmsArticleItem> {
  return withCsrfRetry((csrfToken) =>
    requestCms<CmsArticleItem>(`/cms/articles/${articleId}/unpublish`, {
      method: "POST",
      csrfToken,
      body: {},
    }),
  );
}

export async function toggleArticleHighlight(articleId: string): Promise<{
  highlightScoreId: string;
  articleId: string;
  articleTitle: string;
  isHighlighted: boolean;
  passedThreshold: boolean;
  isManualOverride: boolean;
  finalScore: number;
  latestSummary: string | null;
}> {
  return withCsrfRetry((csrfToken) =>
    requestCms<{
      highlightScoreId: string;
      articleId: string;
      articleTitle: string;
      isHighlighted: boolean;
      passedThreshold: boolean;
      isManualOverride: boolean;
      finalScore: number;
      latestSummary: string | null;
    }>(`/cms/highlights/articles/${articleId}/toggle`, {
      method: "POST",
      csrfToken,
      body: {},
    }),
  );
}

export async function listCmsHighlights(query?: {
  page?: number;
  pageSize?: number;
  passedThreshold?: boolean;
}): Promise<CmsHighlightListPayload> {
  return requestCms<CmsHighlightListPayload>("/cms/highlights", {
    query,
  });
}

export async function overrideCmsHighlight(
  highlightId: string,
  input: UpdateCmsHighlightOverrideInput,
): Promise<CmsHighlightOverrideResult> {
  return withCsrfRetry((csrfToken) =>
    requestCms<CmsHighlightOverrideResult>(`/cms/highlights/${highlightId}/override`, {
      method: "PATCH",
      csrfToken,
      body: input,
    }),
  );
}

export async function listCmsSystemSettings(): Promise<CmsSystemSettingsPayload> {
  return requestCms<CmsSystemSettingsPayload>("/cms/system-settings");
}

export async function updateCmsSystemSettings(
  input: UpdateCmsSystemSettingsInput,
): Promise<{
  updatedKeys: string[];
  persistedFile: string | null;
  settings: CmsSystemSettingsPayload;
}> {
  return withCsrfRetry((csrfToken) =>
    requestCms<{
      updatedKeys: string[];
      persistedFile: string | null;
      settings: CmsSystemSettingsPayload;
    }>("/cms/system-settings", {
      method: "PATCH",
      csrfToken,
      body: input,
    }),
  );
}
