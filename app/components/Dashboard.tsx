"use client";

import { useMemo, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import type { Pathway, PathwayId } from "../../types";
import AuthPanel from "./AuthPanel";

type FeedItem = {
  title: string;
  source: string;
  pathwayId: PathwayId | "all";
  summary: string;
};

const pathways: Pathway[] = [
  { id: "auto", name: "Automotive Technology", description: "Diagnostics, repair, systems." },
  { id: "it", name: "Information Technology", description: "Networking, cybersecurity, support." },
  { id: "health", name: "Health Sciences", description: "Patient care, clinical skills, safety." },
  { id: "construction", name: "Construction Trades", description: "Build, safety, project workflow." },
  { id: "culinary", name: "Culinary Arts", description: "Food safety, kitchen operations." }
];

const industryFeed: FeedItem[] = [
  {
    title: "Entry-level technicians need AI-enabled diagnostic workflows",
    source: "Regional Employer Roundtable",
    pathwayId: "auto",
    summary:
      "Employers highlight scan tools + AI summaries to interpret fault codes and recommend next steps."
  },
  {
    title: "IT help desk teams standardize AI-assisted ticket triage",
    source: "CTE Workforce Brief",
    pathwayId: "it",
    summary:
      "Organizations use AI to draft resolutions, document root causes, and escalate appropriately."
  },
  {
    title: "Clinical partners emphasize documentation accuracy",
    source: "Healthcare Advisory",
    pathwayId: "health",
    summary:
      "Focus on AI-supported chart review with strict compliance guardrails."
  },
  {
    title: "Prefabrication is reshaping construction scheduling",
    source: "Trades Outlook",
    pathwayId: "construction",
    summary:
      "Projects depend on sequencing tools, digital takeoffs, and AI-driven material estimates."
  },
  {
    title: "Kitchens adopt AI for inventory forecasting",
    source: "Hospitality Trends",
    pathwayId: "culinary",
    summary:
      "AI helps forecast demand, reduce waste, and plan prep schedules."
  }
];

const researchFeed: FeedItem[] = [
  {
    title: "Project-based learning improves student agency in CTE",
    source: "Journal of Career Education",
    pathwayId: "all",
    summary:
      "Findings emphasize authentic tasks, reflection cycles, and employer feedback loops."
  },
  {
    title: "AI coaching increases quality of student work products",
    source: "EdTech Research Review",
    pathwayId: "all",
    summary:
      "Students who use AI for planning and critique show stronger revision practices."
  },
  {
    title: "Safety-first scaffolds reduce errors in labs",
    source: "Work-Based Learning Quarterly",
    pathwayId: "construction",
    summary:
      "Explicit safety checkpoints before tool use improve outcomes in trades pathways."
  }
];

const promptCategories = [
  "Workplace Scenario",
  "Project Brief",
  "Performance Task",
  "Assessment + Rubric",
  "AI Workflow Modeling",
  "Differentiation Support"
];

const outcomeOptions = [
  "Lesson plan",
  "Project-based unit",
  "Performance task",
  "Assessment rubric",
  "AI workflow demo"
];

export default function Dashboard() {
  const [pathwayId, setPathwayId] = useState<PathwayId>("it");
  const [curriculumText, setCurriculumText] = useState("");
  const [docLink, setDocLink] = useState("");
  const [contentGoal, setContentGoal] = useState(outcomeOptions[1]);
  const [customGoal, setCustomGoal] = useState("");
  const [difficulty, setDifficulty] = useState("Intermediate");
  const [analysisStatus, setAnalysisStatus] = useState("");
  const [uploadStatus, setUploadStatus] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [promptStatus, setPromptStatus] = useState("");
  const [prompts, setPrompts] = useState<string[]>([]);
  const [promptCategory, setPromptCategory] = useState(promptCategories[0]);
  const [feedFilter, setFeedFilter] = useState<PathwayId | "all">("all");

  const filteredIndustryFeed = useMemo(
    () =>
      industryFeed.filter(
        (item) => feedFilter === "all" || item.pathwayId === feedFilter
      ),
    [feedFilter]
  );

  const filteredResearchFeed = useMemo(
    () =>
      researchFeed.filter(
        (item) => item.pathwayId === "all" || feedFilter === "all" || item.pathwayId === feedFilter
      ),
    [feedFilter]
  );

  const effectiveGoal = customGoal.trim()
    ? customGoal
    : `${contentGoal} aligned to the uploaded curriculum.`;

  const getAuthToken = async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    return sessionData.session?.access_token ?? null;
  };

  const uploadCurriculum = async (file: File) => {
    setUploadStatus("");
    setAnalysisStatus("");
    const token = await getAuthToken();
    if (!token) {
      setUploadStatus("Connect a teacher account to upload curriculum files.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("pathway_id", pathwayId);

    const response = await fetch("/api/curriculum/upload", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    });

    const data = await response.json();
    if (!response.ok) {
      setUploadStatus(data.error ?? "Upload failed.");
      return;
    }

    setUploadStatus(`Upload complete: ${data.chunks} curriculum chunks indexed.`);
    setAnalysisStatus("Analysis agent ready. Generate content to see aligned outputs.");
  };

  const runGeneration = async () => {
    setLoading(true);
    setOutput("");
    setPromptStatus("");

    const token = await getAuthToken();
    if (!token) {
      setOutput("Connect a teacher account to generate AI content.");
      setLoading(false);
      return;
    }

    const response = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        pathwayId,
        curriculum: `${curriculumText}\n${docLink ? `Google Doc link: ${docLink}` : ""}`,
        goal: `${effectiveGoal}\nDifficulty level: ${difficulty}.`,
        mode: "full"
      })
    });

    const data = await response.json();
    setOutput(data.output ?? "No response.");
    setLoading(false);
  };

  const runPromptRecommendations = async () => {
    setLoading(true);
    setPromptStatus("");
    const token = await getAuthToken();
    if (!token) {
      setPromptStatus("Connect a teacher account to generate prompt recommendations.");
      setLoading(false);
      return;
    }

    const response = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        pathwayId,
        curriculum: `${curriculumText}\n${docLink ? `Google Doc link: ${docLink}` : ""}`,
        goal: `Generate ${promptCategory} prompts for: ${effectiveGoal}`,
        mode: "prompts"
      })
    });

    const data = await response.json();
    const raw = (data.output ?? "") as string;
    const parsed = raw
      .split("\n")
      .map((line) => line.replace(/^(\d+\.|-)\s*/, "").trim())
      .filter((line) => line.length > 0);
    setPrompts(parsed.slice(0, 8));
    setLoading(false);
  };

  return (
    <>
      <div className="topbar">
        <span>Milton Hershey School</span> · Career & Technical Education
      </div>
      <main className="dashboard">
        <section className="workspace">
          <header className="hero">
            <div className="hero-brand">
              <div className="logo">MHS</div>
              <div>
                <p className="eyebrow">CTE AI Agent Dashboard</p>
                <h1>Design authentic, industry-aligned learning with confidence.</h1>
                <p className="subhead">
                  Upload curriculum, choose a teaching goal, and generate workplace-ready
                  content that models professional AI use.
                </p>
              </div>
            </div>
          </header>

          <div className="workflow">
            <div className="step-card">
              <div className="step-header">
                <span className="step-count">1</span>
                <div>
                  <h3>Upload Curriculum</h3>
                  <p className="note">
                    PDF, DOCX, or exported Google Doc. Your uploads power aligned outputs.
                  </p>
                </div>
              </div>
              <label className="label">CTE pathway</label>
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
              <label className="label">Paste curriculum notes (optional)</label>
              <textarea
                className="textarea"
                placeholder="Unit goals, standards, or weekly plan."
                value={curriculumText}
                onChange={(event) => setCurriculumText(event.target.value)}
              />
              <label className="label">Google Doc link (optional)</label>
              <input
                className="input"
                placeholder="Paste a Google Doc link for reference."
                value={docLink}
                onChange={(event) => setDocLink(event.target.value)}
              />
              <input
                className="input"
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) uploadCurriculum(file);
                }}
              />
              {uploadStatus ? <div className="note">{uploadStatus}</div> : null}
            </div>

            <div className="step-card">
              <div className="step-header">
                <span className="step-count">2</span>
                <div>
                  <h3>Select Content Goal</h3>
                  <p className="note">Keep outputs tightly aligned to your curriculum.</p>
                </div>
              </div>
              <label className="label">Instructional outcome</label>
              <select
                className="select"
                value={contentGoal}
                onChange={(event) => setContentGoal(event.target.value)}
              >
                {outcomeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              <label className="label">Custom goal (optional)</label>
              <input
                className="input"
                placeholder="Example: Build a 2-week automotive diagnostics project."
                value={customGoal}
                onChange={(event) => setCustomGoal(event.target.value)}
              />
              <label className="label">Difficulty level</label>
              <select
                className="select"
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value)}
              >
                <option value="Basic">Basic</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <div className="analysis-card">
                <div className="badge">Curriculum Analysis</div>
                <p className="note">
                  The analysis agent identifies skills, competencies, learning objectives,
                  and existing assessments.
                </p>
                <div className="note">{analysisStatus || "Awaiting upload."}</div>
              </div>
            </div>

            <div className="step-card">
              <div className="step-header">
                <span className="step-count">3</span>
                <div>
                  <h3>Generate & Refine</h3>
                  <p className="note">
                    Outputs include workplace scenarios, performance tasks, and scaffolds.
                  </p>
                </div>
              </div>
              <div className="actions">
                <button className="button" onClick={runGeneration} disabled={loading}>
                  Generate content
                </button>
                <button
                  className="button secondary"
                  onClick={() => setOutput("")}
                  disabled={loading}
                >
                  Clear output
                </button>
              </div>
              <div className="output">
                <div className="badge">AI Output</div>
                <pre>{loading ? "Generating..." : output || "No output yet."}</pre>
              </div>
            </div>
          </div>

          <section className="grid-two">
            <div className="panel stack">
              <div>
                <div className="tag">Prompt Library</div>
                <h3>Prompt Recommendation Panel</h3>
                <p className="note">
                  Editable prompts model professional AI use. Teachers can adjust and reuse.
                </p>
              </div>
              <label className="label">Prompt category</label>
              <select
                className="select"
                value={promptCategory}
                onChange={(event) => setPromptCategory(event.target.value)}
              >
                {promptCategories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              <div className="actions">
                <button
                  className="button secondary"
                  onClick={runPromptRecommendations}
                  disabled={loading}
                >
                  Generate prompts
                </button>
              </div>
              {promptStatus ? <div className="note">{promptStatus}</div> : null}
              <div className="stack">
                {prompts.length === 0 ? (
                  <div className="note">No prompt recommendations yet.</div>
                ) : (
                  prompts.map((prompt, index) => (
                    <textarea
                      key={`${prompt}-${index}`}
                      className="textarea"
                      value={prompt}
                      onChange={(event) => {
                        const next = [...prompts];
                        next[index] = event.target.value;
                        setPrompts(next);
                      }}
                    />
                  ))
                )}
              </div>
            </div>

            <div className="panel stack">
              <div>
                <div className="tag">Workforce Readiness</div>
                <h3>AI Use as a Professional Tool</h3>
                <p className="note">
                  Use these guardrails to teach students how AI supports real work, not
                  shortcuts.
                </p>
              </div>
              <div className="guardrails">
                <div>
                  <h4>Model Professional Prompts</h4>
                  <p className="note">
                    Ask AI to draft, critique, or summarize — then require students to make
                    final decisions.
                  </p>
                </div>
                <div>
                  <h4>Ethical Guardrails</h4>
                  <p className="note">
                    Require source checks, data privacy reminders, and bias-aware review
                    steps.
                  </p>
                </div>
                <div>
                  <h4>Explain the Why</h4>
                  <p className="note">
                    Share how professionals use AI to speed research, improve documentation,
                    and validate work.
                  </p>
                </div>
              </div>
              <div className="panel inset">
                <div className="badge">Example Student Prompt</div>
                <p className="note">
                  “Summarize the troubleshooting steps from our lab notes and suggest two
                  safety checks I should verify before testing the system.”
                </p>
              </div>
            </div>
          </section>

          <section className="panel stack">
            <div className="tag">Teacher Access</div>
            <h3>Connect a Teacher Account (Optional)</h3>
            <p className="note">
              If you want uploads, saved toolkits, or AI generation, connect a teacher
              account via Supabase.
            </p>
            <AuthPanel />
          </section>
        </section>

        <aside className="sidebar">
          <div className="panel stack">
            <div>
              <div className="tag">Feed Filters</div>
              <h3>CTE Domain</h3>
            </div>
            <select
              className="select"
              value={feedFilter}
              onChange={(event) => setFeedFilter(event.target.value as PathwayId | "all")}
            >
              <option value="all">All pathways</option>
              {pathways.map((pathway) => (
                <option key={pathway.id} value={pathway.id}>
                  {pathway.name}
                </option>
              ))}
            </select>
          </div>

          <div className="panel stack">
            <div>
              <div className="tag">Industry Feed</div>
              <h3>Workforce Trends</h3>
            </div>
            {filteredIndustryFeed.map((item) => (
              <div key={item.title} className="feed-item">
                <div className="badge">{item.source}</div>
                <div className="feed-title">{item.title}</div>
                <p className="note">{item.summary}</p>
              </div>
            ))}
          </div>

          <div className="panel stack">
            <div>
              <div className="tag">Research Feed</div>
              <h3>Scholarship & Evidence</h3>
            </div>
            {filteredResearchFeed.map((item) => (
              <div key={item.title} className="feed-item">
                <div className="badge">{item.source}</div>
                <div className="feed-title">{item.title}</div>
                <p className="note">{item.summary}</p>
              </div>
            ))}
          </div>
        </aside>
      </main>
    </>
  );
}
