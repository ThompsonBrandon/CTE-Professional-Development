import AuthPanel from "./components/AuthPanel";
import Feed from "./components/Feed";
import AIAgentPanel from "./components/AIAgentPanel";
import NewsPanel from "./components/NewsPanel";
import StoriesStrip from "./components/StoriesStrip";

export default function HomePage() {
  return (
    <>
      <div className="topbar">
        <span>Milton Hershey School</span> · Career & Technical Education
      </div>
      <main className="container">
        <header className="header">
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div className="logo">MHS</div>
            <div className="brand">
              <h1>CTE Network</h1>
              <p>Teacher Knowledge Exchange</p>
            </div>
          </div>
        </header>

        <div className="grid">
          <div className="stack">
            <StoriesStrip />
            <Feed />
          </div>
          <div className="stack">
            <AuthPanel />
            <NewsPanel />
            <AIAgentPanel />
          </div>
        </div>
      </main>
    </>
  );
}
