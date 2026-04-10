type ArticleBodyProps = {
  html: string;
};

export function ArticleBody({ html }: ArticleBodyProps) {
  return (
    <section
      className="surface"
      style={{
        padding: "1.2rem",
      }}
    >
      <div
        className="article-content"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </section>
  );
}
