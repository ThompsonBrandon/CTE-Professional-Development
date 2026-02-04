"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { Pathway, PathwayId } from "../../types";

const pathways: Pathway[] = [
  { id: "auto", name: "Auto Tech", description: "" },
  { id: "it", name: "IT", description: "" },
  { id: "health", name: "Health", description: "" },
  { id: "construction", name: "Construction", description: "" },
  { id: "culinary", name: "Culinary", description: "" }
];

export default function AIAgentPanel() {
  const [pathwayId, setPathwayId] = useState<PathwayId>("it");
  const [curriculum, setCurriculum] = useState("");
  const [goal, setGoal] = useState("Create a real-world learning scenario for next week.");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"full" | "prompts" | "toolkit" | "coplan">(
    "full"
  );
  const [coplanEnabled, setCoplanEnabled] = useState(false);
  const [coplanPathwayId, setCoplanPathwayId] = useState<PathwayId>("auto");
  const [coplanGoal, setCoplanGoal] = useState(
    "Design an interdisciplinary project that connects both pathways."
  );
  const [copyStatus, setCopyStatus] = useState("");
  const [difficulty, setDifficulty] = useState<"basic" | "intermediate" | "advanced">(
    "intermediate"
  );
  const [templateId, setTemplateId] = useState("custom");
  const [customTemplates, setCustomTemplates] = useState<
    Array<{ id: string; label: string; goal: string }>
  >([]);
  const [templateStatus, setTemplateStatus] = useState("");
  const [uploadStatus, setUploadStatus] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadHistory, setUploadHistory] = useState<
    Array<{
      source: string;
      pathway_id: string;
      chunk_count: number;
      last_uploaded: string | null;
      cew_tags: Array<{ code: string; label: string }> | null;
    }>
  >([]);
  const [historyStatus, setHistoryStatus] = useState("");
  const [toolkitTab, setToolkitTab] = useState<"assistant" | "library">("assistant");
  const [toolkits, setToolkits] = useState<
    Array<{ id: string; pathway_id: string; title: string; content: string; created_at: string }>
  >([]);
  const [toolkitStatus, setToolkitStatus] = useState("");

  const promptTemplates = [
    {
      id: "custom",
      label: "Custom (write your own)",
      goal: ""
    },
    {
      id: "lab",
      label: "45-minute lab with safety checks",
      goal: "Create a 45-60 minute lab activity with materials, steps, and safety checks."
    },
    {
      id: "bell",
      label: "5-10 minute bell ringer",
      goal: "Create a 5-10 minute bell ringer aligned to this pathway and current unit."
    },
    {
      id: "project",
      label: "1-2 week project brief",
      goal: "Create a project brief for a 1-2 week work-based learning project."
    },
    {
      id: "rubric",
      label: "Assessment rubric",
      goal: "Create an assessment rubric with 4-6 criteria and performance levels."
    }
  ];

  const allTemplates = [...promptTemplates, ...customTemplates];

  useEffect(() => {
    const loadTemplates = async () => {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) return;

      const { data, error } = await supabase
        .from("prompt_templates")
        .select("id, label, goal")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Failed to load templates", error);
        return;
      }

      setCustomTemplates((data ?? []) as Array<{ id: string; label: string; goal: string }>);
    };

    loadTemplates();
  }, []);

  const saveTemplate = async () => {
    if (!goal.trim()) return;
    const label = window.prompt("Name this template:");
    if (!label) return;
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData.user?.id;
    if (!userId) {
      setTemplateStatus("Please sign in to save templates.");
      return;
    }

    const { data, error } = await supabase
      .from("prompt_templates")
      .insert({ user_id: userId, label, goal })
      .select("id, label, goal")
      .single();

    if (error) {
      console.error("Failed to save template", error);
      setTemplateStatus("Save failed.");
      return;
    }

    setCustomTemplates((prev) => [data as { id: string; label: string; goal: string }, ...prev]);
    setTemplateId(data.id);
    setTemplateStatus("Saved.");
  };

  const loadUploadHistory = async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return;
    const response = await fetch("/api/curriculum/history", {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await response.json();
    if (!response.ok) {
      setHistoryStatus(data.error ?? "Failed to load upload history.");
      return;
    }
    setUploadHistory(data.uploads ?? []);
  };

  useEffect(() => {
    loadUploadHistory();
  }, []);

  const loadToolkits = async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return;
    const response = await fetch("/api/toolkits/list", {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await response.json();
    if (!response.ok) {
      setToolkitStatus(data.error ?? "Failed to load toolkits.");
      return;
    }
    setToolkits(data.toolkits ?? []);
  };

  useEffect(() => {
    if (toolkitTab === "library") {
      loadToolkits();
    }
  }, [toolkitTab]);

  const saveToolkit = async () => {
    if (!result.trim()) return;
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      setToolkitStatus("Please sign in to save toolkits.");
      return;
    }
    const title = window.prompt("Toolkit title:", "Workplace Toolkit");
    if (!title) return;
    const response = await fetch("/api/toolkits/create", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ pathway_id: pathwayId, title, content: result })
    });
    const data = await response.json();
    if (!response.ok) {
      setToolkitStatus(data.error ?? "Save failed.");
      return;
    }
    setToolkitStatus("Toolkit saved.");
    loadToolkits();
  };

  const uploadCurriculum = async (file: File) => {
    setUploadStatus("");
    setUploading(true);
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      setUploadStatus("Please sign in to upload curriculum.");
      setUploading(false);
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("pathway_id", pathwayId);

    const response = await fetch("/api/curriculum/upload", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    });

    const data = await response.json();
    if (!response.ok) {
      setUploadStatus(data.error ?? "Upload failed.");
    } else {
      setUploadStatus(`Uploaded ${data.chunks} chunk(s) for retrieval.`);
      loadUploadHistory();
    }
    setUploading(false);
  };

  const deleteUpload = async (source: string, pathway_id: string) => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return;
    const response = await fetch("/api/curriculum/history", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ source, pathway_id })
    });
    const data = await response.json();
    if (!response.ok) {
      setHistoryStatus(data.error ?? "Delete failed.");
      return;
    }
    setUploadHistory((prev) =>
      prev.filter(
        (item) => !(item.source === source && item.pathway_id === pathway_id)
      )
    );
  };

  const runAgent = async (
    nextMode: "full" | "prompts" | "toolkit" | "coplan",
    nextGoal?: string
  ) => {
    setLoading(true);
    setResult("");
    setMode(nextMode);

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      setResult("Please sign in to use the AI assistant.");
      setLoading(false);
      return;
    }

    const resolvedGoal = nextGoal ?? goal;
    const goalWithDifficulty = `${resolvedGoal}\nDifficulty level: ${difficulty}.`;
    const response = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        pathwayId,
        curriculum,
        goal: goalWithDifficulty,
        mode: nextMode,
        coplan: coplanEnabled
          ? { pathwayId: coplanPathwayId, goal: coplanGoal }
          : undefined
      })
    });

    const data = await response.json();
    setResult(data.output ?? "No response.");
    setLoading(false);
  };

  const formattedChecklist =
    mode === "prompts"
      ? result
          .split("\n")
          .map((line) => (line.trim().startsWith("- ") ? line.replace("- ", "- [ ] ") : line))
          .join("\n")
      : result;

  const copyPrompts = async () => {
    try {
      await navigator.clipboard.writeText(formattedChecklist);
      setCopyStatus("Copied!");
      setTimeout(() => setCopyStatus(""), 1500);
    } catch {
      setCopyStatus("Copy failed.");
    }
  };

    return (
    <div className="panel stack">
      <div className="actions">
        <button
          className={toolkitTab === "assistant" ? "button" : "button secondary"}
          onClick={() => setToolkitTab("assistant")}
        >
          Assistant
        </button>
        <button
          className={toolkitTab === "library" ? "button" : "button secondary"}
          onClick={() => setToolkitTab("library")}
        >
          Toolkits Library
        </button>
      </div>
      {toolkitTab === "library" ? (
        <div className="panel" style={{ background: "#f9f7f2" }}>
          <div className="note">Saved Toolkits</div>
          {toolkitStatus ? <div className="note">{toolkitStatus}</div> : null}
          {toolkits.length === 0 ? (
            <div className="note">No saved toolkits yet.</div>
          ) : (
            toolkits.map((toolkit) => (
              <div key={toolkit.id} className="feed-item">
                <div className="badge">{toolkit.pathway_id.toUpperCase()}</div>
                <div>{toolkit.title}</div>
                <pre style={{ whiteSpace: "pre-wrap", margin: 0 }}>{toolkit.content}</pre>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="stack">
          <div>
            <div className="tag">AI Agent</div>
            <h3>Pathway Assistant</h3>
            <p className="note">
              Upload curriculum notes or paste a unit outline and get lesson ideas,
              scenarios, and tool recommendations.
            </p>
          </div>
          <div className="panel" style={{ background: "#f9f7f2" }}>
            <div className="note">Scenario Packs</div>
            <div className="actions">
              <button
                className="button secondary"
                onClick={() =>
                  setGoal(
                    "Create a 5-10 minute bell ringer aligned to this pathway and current unit."
                  )
                }
                disabled={loading}
              >
                Bell Ringer
              </button>
              <button
                className="button secondary"
                onClick={() =>
                  setGoal(
                    "Create a 45-60 minute lab activity with materials, steps, and safety checks."
                  )
                }
                disabled={loading}
              >
                Lab Activity
              </button>
              <button
                className="button secondary"
                onClick={() =>
                  setGoal("Create a project brief for a 1-2 week work-based learning project.")
                }
                disabled={loading}
              >
                Project Brief
              </button>
              <button
                className="button secondary"
                onClick={() =>
                  setGoal(
                    "Create an assessment rubric with 4-6 criteria and performance levels."
                  )
                }
                disabled={loading}
              >
                Assessment Rubric
              </button>
            </div>
          </div>
          <label className="note">Pathway</label>
          <select
            className="select"
            value={pathwayId}
            onChange={(event) => setPathwayId(event.target.value as PathwayId)}
          >
            {pathways.map((pathway) => (
              <option key={pathway.id} value={pathway.id}>
                {pathway.name}
              </option>
            ))}
          </select>
          <label className="note">Curriculum copy</label>
          <textarea
            className="textarea"
            placeholder="Paste unit goals, standards, or weekly plan..."
            value={curriculum}
            onChange={(event) => setCurriculum(event.target.value)}
          />
          <div className="note">
            Or upload a curriculum file (PDF, DOCX, TXT). We will index it for retrieval.
          </div>
          <input
            className="input"
            type="file"
            accept=".pdf,.docx,.txt"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) uploadCurriculum(file);
            }}
            disabled={uploading}
          />
          {uploadStatus ? <div className="note">{uploadStatus}</div> : null}
          <div className="panel" style={{ background: "#f9f7f2" }}>
            <div className="note">Upload history</div>
            {historyStatus ? <div className="note">{historyStatus}</div> : null}
            {uploadHistory.length === 0 ? (
              <div className="note">No uploads yet.</div>
            ) : (
              uploadHistory.map((item) => (
                <div key={`${item.source}-${item.pathway_id}`} className="feed-item">
                  <div className="badge">
                    {item.pathway_id.toUpperCase()} · {item.chunk_count} chunks
                  </div>
                  <div>{item.source}</div>
                  <div className="note">
                    Last uploaded:{" "}
                    {item.last_uploaded
                      ? new Date(item.last_uploaded).toLocaleString()
                      : "Unknown"}
                  </div>
                  {item.cew_tags && item.cew_tags.length > 0 ? (
                    <div className="note">
                      CEW tags: {item.cew_tags.map((tag) => `${tag.code}`).join(", ")}
                    </div>
                  ) : null}
                  <div className="actions">
                    <button
                      className="button secondary"
                      onClick={() => deleteUpload(item.source, item.pathway_id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
          <label className="note">Goal</label>
          <label className="note">Prompt Template</label>
          <select
            className="select"
            value={templateId}
            onChange={(event) => {
              const nextId = event.target.value;
              setTemplateId(nextId);
              const template = allTemplates.find((item) => item.id === nextId);
              if (template && template.goal) {
                setGoal(template.goal);
              }
            }}
          >
            {allTemplates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.label}
              </option>
            ))}
          </select>
          <input
            className="input"
            value={goal}
            onChange={(event) => setGoal(event.target.value)}
          />
          <div className="note">
            Tip: Start with a time window and goal. Example: “Create a 30-minute lab on
            electrical diagnostics with a safety checklist and a 3-point rubric.”
          </div>
          <div className="actions">
            <button className="button secondary" onClick={saveTemplate} disabled={!goal.trim()}>
              Save as new template
            </button>
            {templateStatus ? <span className="note">{templateStatus}</span> : null}
          </div>
          <label className="note">Difficulty Level</label>
          <select
            className="select"
            value={difficulty}
            onChange={(event) =>
              setDifficulty(event.target.value as "basic" | "intermediate" | "advanced")
            }
          >
            <option value="basic">Basic</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <div className="actions">
            <button
              className="button"
              onClick={() => runAgent("full")}
              disabled={loading}
            >
              Generate full response
            </button>
            <button
              className="button secondary"
              onClick={() => runAgent("toolkit")}
              disabled={loading}
            >
              Workplace toolkit
            </button>
            <button
              className="button secondary"
              onClick={() => runAgent("prompts")}
              disabled={loading}
            >
              Generate teacher prompts
            </button>
            <button
              className="button secondary"
              onClick={() => runAgent("coplan")}
              disabled={loading}
            >
              Co-plan project
            </button>
            <button
              className="button secondary"
              onClick={async () => {
                const { data: sessionData } = await supabase.auth.getSession();
                const token = sessionData.session?.access_token;
                if (!token) return;
                await fetch("/api/posts/create", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                  },
                  body: JSON.stringify({
                    body: result,
                    pathway_id: pathwayId,
                    secondary_pathway_id: coplanEnabled ? coplanPathwayId : null,
                    category: "resource"
                  })
                });
              }}
              disabled={!result || mode !== "coplan"}
            >
              Post co-plan to feed
            </button>
            <button
              className="button secondary"
              onClick={saveToolkit}
              disabled={!result || mode !== "toolkit"}
            >
              Save toolkit
            </button>
            <button className="button secondary" onClick={copyPrompts} disabled={!result}>
              Copy prompts
            </button>
            {copyStatus ? <span className="note">{copyStatus}</span> : null}
          </div>
          <div className="panel" style={{ background: "#f9f7f2" }}>
            <div className="note">Co-planning Mode</div>
            <label className="note">
              <input
                type="checkbox"
                checked={coplanEnabled}
                onChange={(event) => setCoplanEnabled(event.target.checked)}
              />{" "}
              Enable interdisciplinary co-planning
            </label>
            {coplanEnabled ? (
              <div className="stack">
                <label className="note">Second pathway</label>
                <select
                  className="select"
                  value={coplanPathwayId}
                  onChange={(event) => setCoplanPathwayId(event.target.value as PathwayId)}
                >
                  {pathways.map((pathway) => (
                    <option key={pathway.id} value={pathway.id}>
                      {pathway.name}
                    </option>
                  ))}
                </select>
                <label className="note">Co-plan goal</label>
                <input
                  className="input"
                  value={coplanGoal}
                  onChange={(event) => setCoplanGoal(event.target.value)}
                />
              </div>
            ) : null}
          </div>
          <div className="panel" style={{ background: "#f9f7f2" }}>
            <div className="note">Agent Output</div>
            <pre style={{ whiteSpace: "pre-wrap", margin: 0 }}>{formattedChecklist}</pre>
          </div>
        </div>
      )}
    </div>
  );
}