import { expect, test } from "@playwright/test";

test("E2E-PUB-001 Trang chủ render block và highlights", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", {
      name: /Tin tức theo nhịp sống Việt Nam/i,
    }),
  ).toBeVisible();

  await expect(page.getByText("Tiêu điểm trong ngày")).toBeVisible();
  await expect(page.getByText("Khối nội dung").first()).toBeVisible();

  await expect(page.getByRole("heading", { name: /USD\/VND/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Vàng SJC/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /HNX-Index/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /ETH\/USD/i })).toBeVisible();
});

test("E2E-PUB-002 Tìm kiếm theo từ khóa và bộ lọc", async ({ page }) => {
  await page.goto("/tim-kiem?q=chuyển%20đổi%20số&category=thoi-su");

  await expect(
    page.getByRole("heading", {
      name: "Tìm theo từ khóa, thời gian và chuyên mục",
    }),
  ).toBeVisible();

  await expect(page).toHaveURL(/category=thoi-su/i);
  await expect(page.locator('a[href^="/tin-tuc/"]').first()).toBeVisible();
});

test("E2E-PUB-003 Đọc bài chi tiết theo slug", async ({ page }) => {
  await page.goto("/tin-tuc/chinh-phu-day-manh-chuyen-doi-so");

  await expect(
    page.getByRole("heading", {
      name: /chuyển đổi số quốc gia/i,
    }),
  ).toBeVisible();

  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
  await expect(page.getByText("Có thể bạn muốn đọc tiếp")).toBeVisible();
});

test("E2E-PUB-004 Ghi telemetry impression và click cho highlight", async ({ page }) => {
  const impressionPayloads: Array<Record<string, unknown>> = [];
  const clickPayloads: Array<Record<string, unknown>> = [];

  await page.route("**/v1/telemetry/impression", async (route) => {
    const payload = route.request().postDataJSON() as Record<string, unknown>;
    impressionPayloads.push(payload);

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        data: {
          accepted: true,
        },
        meta: {
          requestId: "e2e-pub-004-impression",
        },
      }),
    });
  });

  await page.route("**/v1/telemetry/click", async (route) => {
    const payload = route.request().postDataJSON() as Record<string, unknown>;
    clickPayloads.push(payload);

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        data: {
          accepted: true,
        },
        meta: {
          requestId: "e2e-pub-004-click",
        },
      }),
    });
  });

  await page.goto("/");

  const firstArticleLink = page.locator('a[href^="/tin-tuc/"]').first();
  await expect(firstArticleLink).toBeVisible();
  await firstArticleLink.click();

  await expect.poll(() => impressionPayloads.length).toBeGreaterThan(0);
  await expect.poll(() => clickPayloads.length).toBeGreaterThan(0);

  expect(impressionPayloads.some((payload) => payload.surface === "home_highlight")).toBeTruthy();
  expect(clickPayloads.some((payload) => payload.surface === "home_highlight")).toBeTruthy();
});
