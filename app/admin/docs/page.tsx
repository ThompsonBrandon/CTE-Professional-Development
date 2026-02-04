"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabaseClient";

type DocRow = {
  id: string;
  content: string;
  metadata: Record<string, unknown> | null;
};

export default function AdminDocsPage() {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [status, setStatus] = useState("");

  const load = async () => {
    if (!accessToken) return;
    const response = await fetch("/api/admin/documents", {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    const data = await response.json();
    if (!response.ok) {
      setStatus(data.error ?? "Failed to load documents");
      return;
    }
    setDocs(data.documents ?? []);
  };

  useEffect(() => {
    const loadSession = async () => {
      const { data } = await supabase.auth.getSession();
      setAccessToken(data.session?.access_token ?? null);
    };
    loadSession();
  }, []);

  useEffect(() => {
    load();
  }, [accessToken]);

  const removeDoc = async (id: string) => {
    if (!accessToken) return;
    const response = await fetch("/api/admin/documents", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`
      },
      body: JSON.stringify({ id })
    });
    const data = await response.json();
    if (!response.ok) {
      setStatus(data.error ?? "Delete failed");
      return;
    }
    setDocs((prev) => prev.filter((doc) => doc.id !== id));
  };

  return (
    <main className="container">
      <header className="header">
        <div className="brand">
          <h1>Admin Documents</h1>
          <p>Review or delete embedded curriculum/news items.</p>
        </div>
      </header>

      <div className="panel stack">
        <div className="actions">
          <button className="button secondary" onClick={load}>
            Refresh
          </button>
        </div>
        {status ? <div className="note">{status}</div> : null}
        {docs.length === 0 ? (
          <div className="note">No documents found.</div>
        ) : (
          docs.map((doc) => (
            <div key={doc.id} className="feed-item">
              <div className="badge">
                {(doc.metadata?.type as string) ?? "doc"} ·{" "}
                {(doc.metadata?.pathway_id as string) ?? "unknown"}
              </div>
              <p>{doc.content.slice(0, 280)}...</p>
              <div className="actions">
                <button className="button secondary" onClick={() => removeDoc(doc.id)}>
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </main>
  );
}
