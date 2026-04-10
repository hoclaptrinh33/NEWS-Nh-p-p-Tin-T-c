"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { readStoredCmsUser } from "@/lib/cms-api-client";

type CmsShellProps = {
  children: React.ReactNode;
};

type CmsNavItem = {
  href: string;
  label: string;
};

type CmsNavGroup = {
  title: string;
  items: CmsNavItem[];
};

const CMS_NAV_GROUPS: CmsNavGroup[] = [
  {
    title: "Biên tập",
    items: [
      { href: "/cms/dashboard", label: "Bảng điều khiển" },
      { href: "/cms/articles", label: "Danh sách bài viết" },
      { href: "/cms/articles/new", label: "Soạn bài mới" },
      { href: "/cms/categories", label: "Quản lý chuyên mục" },
      { href: "/cms/tags", label: "Quản lý tag" },
    ],
  },
  {
    title: "Xuất bản",
    items: [
      { href: "/cms/review", label: "Hàng chờ duyệt" },
      { href: "/cms/highlights", label: "Điểm highlight AI" },
    ],
  },
  {
    title: "Tài nguyên",
    items: [{ href: "/cms/media", label: "Thư viện media" }],
  },
  {
    title: "Quản trị",
    items: [
      { href: "/cms/users", label: "Quản lý người dùng" },
      { href: "/cms/system-settings", label: "Cấu hình hệ thống" },
    ],
  },
];

function isPathActive(pathname: string, href: string): boolean {
  if (pathname === href) {
    return true;
  }

  if (href === "/cms/dashboard") {
    return pathname === "/cms";
  }

  return pathname.startsWith(`${href}/`);
}

function resolveSafeNextPath(pathname: string, search: string): string {
  const nextPath = `${pathname}${search}`;
  if (!nextPath.startsWith("/cms/") && nextPath !== "/cms") {
    return "/cms/dashboard";
  }

  return nextPath;
}

export function CmsShell({ children }: CmsShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isGateReady, setIsGateReady] = useState(false);

  const isLoginRoute = useMemo(
    () => pathname === "/cms/login" || pathname.startsWith("/cms/login/"),
    [pathname],
  );

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    setIsGateReady(false);

    const currentUser = readStoredCmsUser();
    const hasSession = Boolean(currentUser);

    if (!isLoginRoute && !hasSession) {
      const nextPath = resolveSafeNextPath(pathname, window.location.search);
      router.replace(`/cms/login?next=${encodeURIComponent(nextPath)}`);
      return;
    }

    if (isLoginRoute && hasSession) {
      const params = new URLSearchParams(window.location.search);
      const rawNext = params.get("next")?.trim() || "/cms/dashboard";
      const redirectTarget = rawNext.startsWith("/cms/") ? rawNext : "/cms/dashboard";
      router.replace(redirectTarget);
      return;
    }

    setIsGateReady(true);
  }, [isLoginRoute, pathname, router]);

  if (!isGateReady) {
    return (
      <main className="page-shell" style={{ padding: "1.5rem 0 2rem" }}>
        <section className="surface" style={{ padding: "1rem" }}>
          <p className="meta-text" style={{ margin: 0 }}>
            Đang kiểm tra phiên CMS...
          </p>
        </section>
      </main>
    );
  }

  if (isLoginRoute) {
    return <main className="page-shell" style={{ padding: "1.5rem 0 2rem" }}>{children}</main>;
  }

  return (
    <div className="cms-shell-layout">
      <aside className="cms-shell-sidebar surface">
        <div>
          <p className="kicker" style={{ marginBottom: "0.35rem" }}>
            CMS Workspace
          </p>
          <h2 style={{ margin: 0, fontSize: "1.08rem" }}>Nhịp Đập Tin Tức</h2>
          <p className="meta-text" style={{ marginTop: "0.5rem", marginBottom: 0 }}>
            Điều hướng theo vai trò biên tập để xử lý nhanh từng luồng công việc.
          </p>
        </div>

        <nav aria-label="Điều hướng CMS" className="cms-shell-nav-groups">
          {CMS_NAV_GROUPS.map((group) => (
            <section key={group.title} className="cms-shell-nav-group">
              <p className="cms-shell-nav-title">{group.title}</p>
              <ul>
                {group.items.map((item) => {
                  const active = isPathActive(pathname, item.href);

                  return (
                    <li key={item.href}>
                      <Link className={`cms-shell-nav-link${active ? " is-active" : ""}`} href={item.href}>
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </nav>

        <div className="cms-shell-sidebar-footer">
          <Link className="pill" href="/">
            Về trang độc giả
          </Link>
        </div>
      </aside>

      <main className="cms-shell-main">{children}</main>
    </div>
  );
}