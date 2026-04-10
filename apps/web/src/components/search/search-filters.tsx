"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { SearchFilterState } from "@/lib/contracts";

type SearchFiltersProps = {
  filters: SearchFilterState;
};

export function SearchFilters({ filters }: SearchFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [keyword, setKeyword] = useState(filters.q);
  const [category, setCategory] = useState(filters.category);
  const [fromDate, setFromDate] = useState(filters.from);
  const [toDate, setToDate] = useState(filters.to);

  useEffect(() => {
    setKeyword(filters.q);
    setCategory(filters.category);
    setFromDate(filters.from);
    setToDate(filters.to);
  }, [filters.q, filters.category, filters.from, filters.to]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      const next = new URLSearchParams(searchParams.toString());

      if (keyword) next.set("q", keyword);
      else next.delete("q");

      if (category) next.set("category", category);
      else next.delete("category");

      if (fromDate) next.set("from", fromDate);
      else next.delete("from");

      if (toDate) next.set("to", toDate);
      else next.delete("to");

      next.set("page", "1");
      next.set("pageSize", String(filters.pageSize));

      const nextQuery = next.toString();
      if (nextQuery !== searchParams.toString()) {
        router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname);
      }
    }, 350);

    return () => clearTimeout(timeout);
  }, [keyword, category, fromDate, toDate, filters.pageSize, pathname, router, searchParams]);

  return (
    <section className="surface" style={{ padding: "1rem", marginTop: "0.9rem" }}>
      <p className="kicker">Bộ lọc tìm kiếm</p>

      <div
        style={{
          marginTop: "0.65rem",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "0.7rem",
        }}
      >
        <label style={{ display: "grid", gap: "0.35rem" }}>
          <span className="meta-text">Từ khóa</span>
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Nhập từ khóa bài viết"
            style={{
              border: "1px solid var(--border-soft)",
              borderRadius: "10px",
              padding: "0.55rem 0.65rem",
              background: "var(--color-surface)",
              color: "var(--color-text-primary)",
            }}
          />
        </label>

        <label style={{ display: "grid", gap: "0.35rem" }}>
          <span className="meta-text">Chuyên mục</span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            style={{
              border: "1px solid var(--border-soft)",
              borderRadius: "10px",
              padding: "0.55rem 0.65rem",
              background: "var(--color-surface)",
              color: "var(--color-text-primary)",
            }}
          >
            <option value="">Tất cả chuyên mục</option>
            <option value="thoi-su">Thời sự</option>
            <option value="kinh-te">Kinh tế</option>
            <option value="do-thi">Đô thị</option>
            <option value="the-thao">Thể thao</option>
            <option value="du-lich">Du lịch</option>
          </select>
        </label>

        <label style={{ display: "grid", gap: "0.35rem" }}>
          <span className="meta-text">Từ ngày</span>
          <input
            type="date"
            value={fromDate}
            onChange={(event) => setFromDate(event.target.value)}
            style={{
              border: "1px solid var(--border-soft)",
              borderRadius: "10px",
              padding: "0.55rem 0.65rem",
              background: "var(--color-surface)",
              color: "var(--color-text-primary)",
            }}
          />
        </label>

        <label style={{ display: "grid", gap: "0.35rem" }}>
          <span className="meta-text">Đến ngày</span>
          <input
            type="date"
            value={toDate}
            onChange={(event) => setToDate(event.target.value)}
            style={{
              border: "1px solid var(--border-soft)",
              borderRadius: "10px",
              padding: "0.55rem 0.65rem",
              background: "var(--color-surface)",
              color: "var(--color-text-primary)",
            }}
          />
        </label>
      </div>
    </section>
  );
}
