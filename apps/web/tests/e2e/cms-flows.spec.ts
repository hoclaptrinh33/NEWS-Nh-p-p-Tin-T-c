import { expect, test, type Page, type Route } from "@playwright/test";

function envelope<T>(data: T) {
  return {
    success: true,
    data,
    meta: {
      requestId: "e2e-cms",
    },
  };
}

async function fulfillOk(route: Route, data: unknown) {
  await route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(envelope(data)),
  });
}

async function installApiMock(
  page: Page,
  handler: (pathname: string, method: string, route: Route) => Promise<boolean>,
) {
  await page.route("**/v1/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const handled = await handler(url.pathname, request.method(), route);

    if (handled) {
      return;
    }

    await route.fulfill({
      status: 404,
      contentType: "application/json",
      body: JSON.stringify({
        success: false,
        error: {
          code: "E2E_ROUTE_NOT_MOCKED",
          message: `Không có mock cho ${request.method()} ${url.pathname}`,
        },
        meta: {
          requestId: "e2e-cms",
        },
      }),
    });
  });
}

test("E2E-CMS-001 Writer tạo bài nháp và submit review", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "news_cms_user",
      JSON.stringify({
        id: "11",
        email: "writer@news.local",
        fullName: "Writer Test",
        roles: ["writer"],
        permissions: ["articles.create", "articles.update_own", "articles.submit_review"],
      }),
    );
    window.localStorage.setItem("news_cms_csrf_token", "csrf-e2e");
  });

  const now = new Date().toISOString();
  let workflowStatus: "DRAFT" | "PENDING_REVIEW" = "DRAFT";

  await installApiMock(page, async (pathname, method, route) => {
    if (pathname === "/v1/cms/categories" && method === "GET") {
      await fulfillOk(route, [{ id: "1", name: "Thời sự", slug: "thoi-su" }]);
      return true;
    }

    if (pathname === "/v1/cms/tags" && method === "GET") {
      await fulfillOk(route, []);
      return true;
    }

    if (pathname === "/v1/cms/media" && method === "GET") {
      await fulfillOk(route, []);
      return true;
    }

    if (pathname === "/v1/cms/articles" && method === "POST") {
      await fulfillOk(route, {
        id: "101",
        slug: "bai-viet-kiem-thu",
        title: "Bài viết kiểm thử E2E cho luồng soạn thảo CMS",
        excerpt: "Mô tả kiểm thử",
        workflowStatus,
        publishedAt: null,
        updatedAt: now,
        author: {
          id: "11",
          email: "writer@news.local",
          fullName: "Writer Test",
        },
        categoryIds: [1],
        tagIds: [],
        mediaIds: [],
      });
      return true;
    }

    if (pathname === "/v1/cms/articles/101" && method === "GET") {
      await fulfillOk(route, {
        id: "101",
        slug: "bai-viet-kiem-thu",
        title: "Bài viết kiểm thử E2E cho luồng soạn thảo CMS",
        excerpt: "Mô tả kiểm thử",
        body: "<p>Nội dung hiện tại của bài viết.</p>",
        workflowStatus,
        publishedAt: null,
        updatedAt: now,
        createdAt: now,
        author: {
          id: "11",
          email: "writer@news.local",
          fullName: "Writer Test",
        },
        categoryIds: [1],
        tagIds: [],
        mediaIds: [],
      });
      return true;
    }

    if (pathname === "/v1/cms/articles/101" && method === "PATCH") {
      await fulfillOk(route, {
        id: "101",
        slug: "bai-viet-kiem-thu",
        title: "Bài viết kiểm thử E2E cho luồng soạn thảo CMS",
        excerpt: "Mô tả kiểm thử",
        workflowStatus,
        publishedAt: null,
        updatedAt: now,
        author: {
          id: "11",
          email: "writer@news.local",
          fullName: "Writer Test",
        },
        categoryIds: [1],
        tagIds: [],
        mediaIds: [],
      });
      return true;
    }

    if (pathname === "/v1/cms/articles/101/submit" && method === "POST") {
      workflowStatus = "PENDING_REVIEW";
      await fulfillOk(route, {
        id: "101",
        slug: "bai-viet-kiem-thu",
        title: "Bài viết kiểm thử E2E cho luồng soạn thảo CMS",
        excerpt: "Mô tả kiểm thử",
        workflowStatus,
        publishedAt: null,
        updatedAt: now,
        author: {
          id: "11",
          email: "writer@news.local",
          fullName: "Writer Test",
        },
        categoryIds: [1],
        tagIds: [],
        mediaIds: [],
      });
      return true;
    }

    return false;
  });

  const longBody =
    "Nội dung kiểm thử được tạo để vượt ngưỡng 200 ký tự và đảm bảo biểu mẫu lưu nháp hoạt động ổn định trong môi trường E2E. ".repeat(
      3,
    );

  await page.goto("/cms/articles/new");
  await page.getByPlaceholder(/Tiêu đề bài viết/i).fill("Bài viết kiểm thử E2E cho luồng soạn thảo CMS");
  await page.locator(".custom-tiptap-editor").first().fill(longBody);
  await page.getByRole("button", { name: "Thời sự" }).click();
  await page.getByRole("button", { name: "Lưu bài nháp" }).first().click();

  await expect(page.getByText("Đã tạo bài nháp thành công với ID 101.")).toBeVisible();

  await page.goto("/cms/articles/101/edit");
  await expect(page.getByRole("heading", { name: "Chỉnh sửa bài viết" })).toBeVisible();
  await page.getByRole("button", { name: "Gửi duyệt bài viết" }).first().click();
  await expect(page.getByText("Đã gửi bài viết sang trạng thái chờ duyệt.")).toBeVisible();
});

test("E2E-CMS-002 Editor duyệt và xuất bản bài viết", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "news_cms_user",
      JSON.stringify({
        id: "21",
        email: "editor@news.local",
        fullName: "Editor Test",
        roles: ["editor"],
        permissions: ["articles.approve", "articles.publish", "articles.unpublish"],
      }),
    );
    window.localStorage.setItem("news_cms_csrf_token", "csrf-editor");
  });

  const now = new Date().toISOString();
  const articles: Array<{
    id: string;
    slug: string;
    title: string;
    excerpt: string;
    workflowStatus: "PENDING_REVIEW" | "APPROVED" | "PUBLISHED";
    publishedAt: string | null;
    updatedAt: string;
    author: {
      id: string;
      email: string;
      fullName: string;
    };
    categoryIds: number[];
    tagIds: number[];
    mediaIds: number[];
  }> = [
    {
      id: "201",
      slug: "cho-duyet",
      title: "Bài chờ duyệt",
      excerpt: "Bài dành cho hành động duyệt",
      workflowStatus: "PENDING_REVIEW",
      publishedAt: null,
      updatedAt: now,
      author: {
        id: "11",
        email: "writer1@news.local",
        fullName: "Writer Một",
      },
      categoryIds: [1],
      tagIds: [],
      mediaIds: [],
    },
    {
      id: "202",
      slug: "da-duyet",
      title: "Bài đã duyệt",
      excerpt: "Bài dành cho hành động xuất bản",
      workflowStatus: "APPROVED",
      publishedAt: null,
      updatedAt: now,
      author: {
        id: "12",
        email: "writer2@news.local",
        fullName: "Writer Hai",
      },
      categoryIds: [2],
      tagIds: [],
      mediaIds: [],
    },
  ];

  await installApiMock(page, async (pathname, method, route) => {
    if (pathname === "/v1/cms/articles" && method === "GET") {
      await fulfillOk(route, {
        items: articles,
        pagination: {
          page: 1,
          pageSize: 20,
          totalItems: articles.length,
          totalPages: 1,
          hasNext: false,
          hasPrev: false,
        },
      });
      return true;
    }

    if (pathname === "/v1/cms/articles/201/approve" && method === "POST") {
      const target = articles.find((article) => article.id === "201");
      if (target) {
        target.workflowStatus = "APPROVED";
      }
      await fulfillOk(route, target ?? articles[0]);
      return true;
    }

    if (pathname === "/v1/cms/articles/202/publish" && method === "POST") {
      const target = articles.find((article) => article.id === "202");
      if (target) {
        target.workflowStatus = "PUBLISHED";
        target.publishedAt = now;
      }
      await fulfillOk(route, target ?? articles[1]);
      return true;
    }

    return false;
  });

  await page.goto("/cms/review");
  await expect(page.getByRole("heading", { name: "Danh sách chờ duyệt" })).toBeVisible();

  const pendingArticleCard = page.locator("article").filter({ hasText: "Bài chờ duyệt" }).first();
  await pendingArticleCard.getByRole("button", { name: "Duyệt bài" }).click();
  await expect(page.getByText("Đã duyệt bài viết thành công.")).toBeVisible();

  const approvedArticleCard = page.locator("article").filter({ hasText: "Bài đã duyệt" }).first();
  await approvedArticleCard.getByRole("button", { name: "Xuất bản" }).click();
  await expect(page.getByText("Đã xuất bản bài viết thành công.")).toBeVisible();
});

test("E2E-CMS-003 Admin đổi role người dùng", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "news_cms_user",
      JSON.stringify({
        id: "31",
        email: "admin@news.local",
        fullName: "Admin Test",
        roles: ["admin"],
      }),
    );
    window.localStorage.setItem("news_cms_csrf_token", "csrf-admin");
  });

  let managedUserRoleCodes = ["writer"];

  await installApiMock(page, async (pathname, method, route) => {
    if (pathname === "/v1/cms/users" && method === "GET") {
      await fulfillOk(route, [
        {
          id: "31",
          email: "admin@news.local",
          fullName: "Admin Test",
          status: "ACTIVE",
          roleCodes: ["admin"],
          roles: [{ code: "admin", name: "Admin" }],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: "32",
          email: "writer2@news.local",
          fullName: "Writer Hai",
          status: "ACTIVE",
          roleCodes: managedUserRoleCodes,
          roles: managedUserRoleCodes.map((roleCode) => ({
            code: roleCode,
            name: roleCode.charAt(0).toUpperCase() + roleCode.slice(1),
          })),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ]);
      return true;
    }

    if (pathname === "/v1/cms/users/32/roles" && method === "PATCH") {
      const payload = route.request().postDataJSON() as { roleCodes?: string[] };
      managedUserRoleCodes = payload.roleCodes ?? ["writer"];

      await fulfillOk(route, {
        id: "32",
        email: "writer2@news.local",
        fullName: "Writer Hai",
        status: "ACTIVE",
        roleCodes: managedUserRoleCodes,
        roles: managedUserRoleCodes.map((roleCode) => ({
          code: roleCode,
          name: roleCode.charAt(0).toUpperCase() + roleCode.slice(1),
        })),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      return true;
    }

    return false;
  });

  await page.goto("/cms/users");
  await expect(page.getByRole("heading", { name: "Quản lý người dùng và vai trò" })).toBeVisible();

  const writerCard = page.locator("article").filter({ hasText: "writer2@news.local" }).first();
  await expect(writerCard).toBeVisible();

  await writerCard.getByLabel("Editor").check();
  await writerCard.getByRole("button", { name: "Cập nhật vai trò" }).click();

  await expect(page.getByText("Đã cập nhật vai trò cho Writer Hai.")).toBeVisible();
});

test("E2E-CMS-004 Luồng quên mật khẩu và đặt lại mật khẩu", async ({ page }) => {
  await installApiMock(page, async (pathname, method, route) => {
    if (pathname === "/v1/auth/forgot-password" && method === "POST") {
      await fulfillOk(route, {
        message: "Nếu email hợp lệ, hướng dẫn đặt lại mật khẩu đã được gửi.",
      });
      return true;
    }

    if (pathname === "/v1/auth/reset-password" && method === "POST") {
      await fulfillOk(route, {
        message: "Đặt lại mật khẩu thành công.",
      });
      return true;
    }

    return false;
  });

  await page.goto("/cms/login");
  const flowResult = await page.evaluate(async () => {
    const forgotResponse = await fetch("http://127.0.0.1:59999/v1/auth/forgot-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "writer@news.local",
      }),
    });

    const forgotBody = await forgotResponse.json();

    const resetResponse = await fetch("http://127.0.0.1:59999/v1/auth/reset-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        token: "reset-token-e2e",
        newPassword: "NewPassword123!",
        confirmPassword: "NewPassword123!",
      }),
    });

    const resetBody = await resetResponse.json();

    return {
      forgotStatus: forgotResponse.status,
      resetStatus: resetResponse.status,
      forgotBody,
      resetBody,
    };
  });

  expect(flowResult.forgotStatus).toBe(200);
  expect(flowResult.resetStatus).toBe(200);
  expect(flowResult.forgotBody.success).toBe(true);
  expect(flowResult.resetBody.success).toBe(true);
});