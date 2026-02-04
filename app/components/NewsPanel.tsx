const placeholderNews = [
  {
    title: "Automation trends in the auto service industry",
    source: "Industry Today",
    tag: "Auto Tech"
  },
  {
    title: "Top cybersecurity skills for entry-level IT roles",
    source: "Tech Workforce Report",
    tag: "IT"
  },
  {
    title: "Construction safety updates for apprentices",
    source: "BuildSafe Weekly",
    tag: "Construction"
  }
];

export default function NewsPanel() {
  return (
    <div className="panel stack">
      <div>
        <div className="tag">Daily Brief</div>
        <h3>Industry News Feed</h3>
        <p className="note">
          TODO: Replace placeholders with automated daily industry news ingestion.
        </p>
      </div>
      <div>
        {placeholderNews.map((item) => (
          <div className="news-item" key={item.title}>
            <strong>{item.title}</strong>
            <span className="note">
              {item.source} · {item.tag}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
