export default function PublicLoading() {
  return (
    <div className="page-shell" style={{ padding: "1.5rem 0 2.5rem" }}>
      <section className="surface" style={{ padding: "1.25rem" }}>
        <p className="kicker">Đang tải</p>
        <h2 className="section-title" style={{ marginTop: "0.4rem" }}>
          Hệ thống đang chuẩn bị dữ liệu mới nhất
        </h2>
        <p className="meta-text" style={{ marginTop: "0.7rem" }}>
          Nội dung sẽ xuất hiện sau giây lát.
        </p>
      </section>
    </div>
  );
}
