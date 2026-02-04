"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../lib/supabaseClient";

type DocInput = {
  content: string;
  metadata: {
    type: "curriculum" | "news" | "resource";
    pathway_id: string;
    source?: string;
  };
};

export default function AdminIngestPage() {
  const [email, setEmail] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [pathwayId, setPathwayId] = useState("it");
  const [docType, setDocType] = useState<DocInput["metadata"]["type"]>("curriculum");
  const [source, setSource] = useState("");
  const [content, setContent] = useState("");
  const [bulkJsonl, setBulkJsonl] = useState("");
  const [status, setStatus] = useState("");
  const [failures, setFailures] = useState<Array<{ line: number; error: string }>>([]);
  const [lastDocs, setLastDocs] = useState<DocInput[]>([]);
  const [lastLineNumbers, setLastLineNumbers] = useState<number[]>([]);
  const [progress, setProgress] = useState("");
  const [progressPercent, setProgressPercent] = useState(0);
  const [loading, setLoading] = useState(false);
  const MAX_DOCS = 200;
  const MAX_CONTENT_CHARS = 8000;
  const CLIENT_BATCH_SIZE = 25;
  const [diffSummary, setDiffSummary] = useState<{
    added: number;
    removed: number;
  } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mirrorRef = useRef<HTMLPreElement | null>(null);
  const [showMirror, setShowMirror] = useState(true);
  const [cursorLine, setCursorLine] = useState(1);
  const [showMinimap, setShowMinimap] = useState(true);
  const [selection, setSelection] = useState<{ start: number; end: number } | null>(
    null
  );

  useEffect(() => {
    const loadUser = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      setEmail(sessionData.session?.user.email ?? null);
      setAccessToken(sessionData.session?.access_token ?? null);
    };
    loadUser();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "l") {
        event.preventDefault();
        setShowMirror((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const parseJsonl = (text: string) => {
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim());

    const nonEmpty = lines.filter(Boolean);
    if (nonEmpty.length > MAX_DOCS) {
      throw new Error(`Too many documents. Max ${MAX_DOCS} lines.`);
    }

    const docs: DocInput[] = [];
    const lineNumbers: number[] = [];
    for (const [index, line] of lines.entries()) {
      if (!line) continue;
      try {
        const parsed = JSON.parse(line) as DocInput;
        if (!parsed.content || !parsed.metadata?.pathway_id || !parsed.metadata?.type) {
          throw new Error("Missing content/metadata");
        }
        if (parsed.content.length > MAX_CONTENT_CHARS) {
          throw new Error(`Content too long on line ${index + 1}`);
        }
        docs.push(parsed);
        lineNumbers.push(index + 1);
      } catch (error) {
        throw new Error(`Invalid JSONL on line ${index + 1}`);
      }
    }
    return { docs, lineNumbers };
  };

  const csvToJsonl = (text: string) => {
    const parseCsvRow = (row: string) => {
      const result: string[] = [];
      let current = "";
      let inQuotes = false;
      for (let i = 0; i < row.length; i += 1) {
        const char = row[i];
        if (char === "\"" && row[i + 1] === "\"") {
          current += "\"";
          i += 1;
          continue;
        }
        if (char === "\"") {
          inQuotes = !inQuotes;
          continue;
        }
        if (char === "," && !inQuotes) {
          result.push(current);
          current = "";
          continue;
        }
        current += char;
      }
      result.push(current);
      return result.map((value) => value.trim());
    };

    const rows = text
      .split(/\r?\n/)
      .map((row) => row.trim())
      .filter(Boolean);

    if (rows.length < 2) {
      throw new Error("CSV must include a header row and at least one data row.");
    }

    const headers = parseCsvRow(rows[0]).map((header) => header.toLowerCase());
    const contentIndex = headers.indexOf("content");
    const typeIndex = headers.indexOf("type");
    const pathwayIndex = headers.indexOf("pathway_id");
    const sourceIndex = headers.indexOf("source");

    if (contentIndex === -1 || typeIndex === -1 || pathwayIndex === -1) {
      throw new Error("CSV must include headers: content,type,pathway_id[,source]");
    }

    const jsonlLines: string[] = [];
    for (let i = 1; i < rows.length; i += 1) {
      const columns = parseCsvRow(rows[i]);
      const contentValue = columns[contentIndex] ?? "";
      const typeValue = columns[typeIndex] ?? "";
      const pathwayValue = columns[pathwayIndex] ?? "";
      const sourceValue = sourceIndex >= 0 ? columns[sourceIndex] ?? "" : "";

      if (!contentValue || !typeValue || !pathwayValue) {
        throw new Error(`Missing required fields on CSV row ${i + 1}`);
      }

      const json = {
        content: contentValue,
        metadata: {
          type: typeValue,
          pathway_id: pathwayValue,
          source: sourceValue || undefined
        }
      };
      jsonlLines.push(JSON.stringify(json));
    }

    return jsonlLines.join("\n");
  };

  const makeCsvTemplate = () => {
    return [
      "content,type,pathway_id,source",
      "\"Install a helpdesk ticket intake form\",curriculum,it,IT Unit 1",
      "\"Industry brief on construction safety\",news,construction,Trade Report"
    ].join("\n");
  };

  const computeDiff = (previous: DocInput[], current: DocInput[]) => {
    const normalize = (doc: DocInput) =>
      JSON.stringify({
        content: doc.content.trim(),
        metadata: {
          type: doc.metadata.type,
          pathway_id: doc.metadata.pathway_id,
          source: doc.metadata.source ?? null
        }
      });

    const prevSet = new Set(previous.map(normalize));
    const currSet = new Set(current.map(normalize));

    let added = 0;
    let removed = 0;

    currSet.forEach((item) => {
      if (!prevSet.has(item)) added += 1;
    });
    prevSet.forEach((item) => {
      if (!currSet.has(item)) removed += 1;
    });

    return { added, removed };
  };

  const mirrorLines = useMemo(() => {
    const lines = bulkJsonl.split(/\r?\n/);
    if (lines.length === 1 && lines[0] === "") return [" "];
    return lines.map((line, index) => {
      const lineNumber = index + 1;
      const isFailed = failures.some((failure) => failure.line === lineNumber);
      const isCursor = cursorLine === lineNumber;
      const isSelected =
        selection &&
        lineNumber >= selection.start &&
        lineNumber <= selection.end;
      return (
        <div
          key={`mirror-${lineNumber}`}
          style={{
            background: isFailed
              ? "#ffe3e3"
              : isSelected
              ? "#e6f3ff"
              : isCursor
              ? "#fff6d8"
              : "transparent",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word"
          }}
        >
          {line || " "}
        </div>
      );
    });
  }, [bulkJsonl, failures, cursorLine, selection]);

  const totalLines = useMemo(() => bulkJsonl.split(/\r?\n/).length, [bulkJsonl]);

  const singleDoc = useMemo<DocInput>(
    () => ({
      content,
      metadata: {
        type: docType,
        pathway_id: pathwayId,
        source: source || undefined
      }
    }),
    [content, docType, pathwayId, source]
  );

  const submit = async (docs: DocInput[], lineNumbers?: number[], dryRun = false) => {
    if (!accessToken) {
      setStatus("Please sign in before ingesting.");
      return;
    }

    setLoading(true);
    setStatus("");
    setFailures([]);
    setProgressPercent(0);
    setProgress(dryRun ? "Validating documents..." : `Embedding ${docs.length} document(s)...`);
    setDiffSummary(null);

    let inserted = 0;
    let failed = 0;
    const allFailures: Array<{ line: number; error: string }> = [];
    let processed = 0;

    for (let i = 0; i < docs.length; i += CLIENT_BATCH_SIZE) {
      const batch = docs.slice(i, i + CLIENT_BATCH_SIZE);
      const batchLines = lineNumbers?.slice(i, i + CLIENT_BATCH_SIZE);

      const response = await fetch("/api/admin/ingest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({ docs: batch, lineNumbers: batchLines, dryRun })
      });

      const data = await response.json();

      if (!response.ok) {
        setStatus(data.error ?? "Ingest failed.");
        setProgress("");
        setLoading(false);
        return;
      }

      if (dryRun) {
        processed += batch.length;
      } else {
        inserted += data.inserted ?? 0;
        failed += data.failed ?? 0;
        if (Array.isArray(data.failures)) {
          allFailures.push(...data.failures);
        }
        processed += batch.length;
      }

      const percent = Math.min(100, Math.round((processed / docs.length) * 100));
      setProgressPercent(percent);
    }

    setContent("");
    setBulkJsonl("");
    setLastDocs(docs);
    setLastLineNumbers(lineNumbers ?? []);
    if (dryRun) {
      setStatus(`Validated ${docs.length} document(s).`);
    } else if (failed > 0) {
      setStatus(`Inserted ${inserted} document(s). Failed ${failed}.`);
      setFailures(allFailures);
    } else {
      setStatus(`Inserted ${inserted} document(s).`);
    }
    setProgress("");
    setLoading(false);
  };

  return (
    <main className="container">
      <header className="header">
        <div className="brand">
          <h1>Admin Ingest</h1>
          <p>Paste curriculum or news to embed into the vector store.</p>
        </div>
      </header>

      <div className="panel stack">
        <div className="note">
          Signed in as: {email ?? "Not signed in"} (must be in `ADMIN_EMAILS`)
        </div>
        <label className="note">Type</label>
        <select
          className="select"
          value={docType}
          onChange={(event) =>
            setDocType(event.target.value as DocInput["metadata"]["type"])
          }
        >
          <option value="curriculum">Curriculum</option>
          <option value="news">Industry News</option>
          <option value="resource">Resource</option>
        </select>

        <label className="note">Pathway</label>
        <select
          className="select"
          value={pathwayId}
          onChange={(event) => setPathwayId(event.target.value)}
        >
          <option value="auto">Auto Tech</option>
          <option value="it">IT</option>
          <option value="health">Health</option>
          <option value="construction">Construction</option>
          <option value="culinary">Culinary</option>
        </select>

        <label className="note">Source (optional)</label>
        <input
          className="input"
          value={source}
          onChange={(event) => setSource(event.target.value)}
          placeholder="Course Guide, Industry Report, etc."
        />

        <label className="note">Content</label>
        <textarea
          className="textarea"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Paste text to embed..."
        />

        <div className="actions">
          <button
            className="button"
            onClick={() => submit([singleDoc], [1])}
            disabled={loading}
          >
            {loading ? "Ingesting..." : "Ingest single document"}
          </button>
          <button
            className="button secondary"
            onClick={() => submit([singleDoc], [1], true)}
            disabled={loading}
          >
            Dry run
          </button>
        </div>

        <div className="panel" style={{ background: "#f9f7f2" }}>
          <div className="note">Bulk JSONL Paste</div>
          <div style={{ position: "relative" }}>
            <div
              style={{
                position: "absolute",
                top: 8,
                left: 8,
                bottom: 8,
                width: 42,
                overflow: "hidden",
                borderRight: "1px solid #e5dfd6",
                paddingRight: 6,
                fontFamily: "monospace",
                fontSize: 12,
                color: "#8a8177",
                pointerEvents: "auto"
              }}
              onWheel={(event) => {
                if (!mirrorRef.current || !textareaRef.current) return;
                mirrorRef.current.scrollTop += event.deltaY;
                mirrorRef.current.scrollLeft += event.deltaX;
                textareaRef.current.scrollTop = mirrorRef.current.scrollTop;
                textareaRef.current.scrollLeft = mirrorRef.current.scrollLeft;
              }}
            >
              {bulkJsonl.split(/\r?\n/).map((_, index) => {
                const lineNumber = index + 1;
                const isFailed = failures.some((failure) => failure.line === lineNumber);
                const isCursor = cursorLine === lineNumber;
                return (
                  <div
                    key={`gutter-${lineNumber}`}
                    style={{
                      color: isFailed ? "#b00020" : "#8a8177",
                      background: isCursor ? "#fff6d8" : "transparent"
                    }}
                  >
                    {lineNumber}
                  </div>
                );
              })}
            </div>
            {showMirror ? (
              <pre
                ref={mirrorRef}
                aria-hidden="true"
                onWheel={(event) => {
                  if (!mirrorRef.current || !textareaRef.current) return;
                  mirrorRef.current.scrollTop += event.deltaY;
                  mirrorRef.current.scrollLeft += event.deltaX;
                  textareaRef.current.scrollTop = mirrorRef.current.scrollTop;
                  textareaRef.current.scrollLeft = mirrorRef.current.scrollLeft;
                }}
                style={{
                  margin: 0,
                  padding: "10px 12px 10px 60px",
                  minHeight: 110,
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  background: "#fff",
                  fontFamily: "monospace",
                  fontSize: 12,
                  lineHeight: "1.4",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  color: "transparent",
                  textShadow: "0 0 0 #1b1b1b",
                  overflow: "auto"
                }}
              >
                {mirrorLines}
              </pre>
            ) : (
              <div
                style={{
                  minHeight: 110,
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  background: "#fff",
                  padding: "10px 12px 10px 60px"
                }}
              />
            )}
            <textarea
              ref={textareaRef}
              className="textarea"
              value={bulkJsonl}
              onChange={(event) => setBulkJsonl(event.target.value)}
              onClick={(event) => {
                const position = event.currentTarget.selectionStart ?? 0;
                const line = event.currentTarget.value.slice(0, position).split("\n").length;
                setCursorLine(line);
                const endPos = event.currentTarget.selectionEnd ?? position;
                const startLine = event.currentTarget.value.slice(0, position).split("\n")
                  .length;
                const endLine = event.currentTarget.value.slice(0, endPos).split("\n")
                  .length;
                setSelection({ start: Math.min(startLine, endLine), end: Math.max(startLine, endLine) });
              }}
              onKeyUp={(event) => {
                const position = event.currentTarget.selectionStart ?? 0;
                const line = event.currentTarget.value.slice(0, position).split("\n").length;
                setCursorLine(line);
                const endPos = event.currentTarget.selectionEnd ?? position;
                const startLine = event.currentTarget.value.slice(0, position).split("\n")
                  .length;
                const endLine = event.currentTarget.value.slice(0, endPos).split("\n")
                  .length;
                setSelection({ start: Math.min(startLine, endLine), end: Math.max(startLine, endLine) });
              }}
              onSelect={(event) => {
                const position = event.currentTarget.selectionStart ?? 0;
                const line = event.currentTarget.value.slice(0, position).split("\n").length;
                setCursorLine(line);
                const endPos = event.currentTarget.selectionEnd ?? position;
                const startLine = event.currentTarget.value.slice(0, position).split("\n")
                  .length;
                const endLine = event.currentTarget.value.slice(0, endPos).split("\n")
                  .length;
                setSelection({ start: Math.min(startLine, endLine), end: Math.max(startLine, endLine) });
              }}
              onMouseUp={(event) => {
                const position = event.currentTarget.selectionStart ?? 0;
                const line = event.currentTarget.value.slice(0, position).split("\n").length;
                setCursorLine(line);
                const endPos = event.currentTarget.selectionEnd ?? position;
                const startLine = event.currentTarget.value.slice(0, position).split("\n")
                  .length;
                const endLine = event.currentTarget.value.slice(0, endPos).split("\n")
                  .length;
                setSelection({ start: Math.min(startLine, endLine), end: Math.max(startLine, endLine) });
              }}
              onScroll={(event) => {
                if (mirrorRef.current) {
                  mirrorRef.current.scrollTop = event.currentTarget.scrollTop;
                  mirrorRef.current.scrollLeft = event.currentTarget.scrollLeft;
                }
              }}
              placeholder='{"content":"...","metadata":{"type":"curriculum","pathway_id":"it"}}'
              style={{
                position: "absolute",
                inset: 0,
                paddingLeft: 60,
                fontFamily: "monospace",
                fontSize: 12,
                lineHeight: "1.4",
                background: "transparent",
                color: showMirror ? "transparent" : "#1b1b1b",
                caretColor: "#1b1b1b",
                border: "none",
                resize: "vertical"
              }}
            />
          </div>
          <div className="actions">
            <button
              className="button secondary"
              onClick={() => setShowMirror((prev) => !prev)}
              title="Toggle highlighting (Ctrl/Cmd + L)"
            >
              {showMirror ? "Hide highlighting" : "Show highlighting"}
            </button>
            <button
              className="button secondary"
              onClick={() => setShowMinimap((prev) => !prev)}
            >
              {showMinimap ? "Hide minimap" : "Show minimap"}
            </button>
          </div>
          {showMinimap && totalLines > 20 ? (
            <div
              className="panel"
              style={{
                background: "#f9f7f2",
                maxHeight: 120,
                overflow: "auto"
              }}
            >
              <div className="note">Minimap</div>
              <div
                style={{
                  fontFamily: "monospace",
                  fontSize: 10,
                  lineHeight: "1.2"
                }}
              >
                {bulkJsonl.split(/\r?\n/).map((line, index) => {
                  const lineNumber = index + 1;
                  const isFailed = failures.some((failure) => failure.line === lineNumber);
                  const isCursor = cursorLine === lineNumber;
                  const isSelected =
                    selection &&
                    lineNumber >= selection.start &&
                    lineNumber <= selection.end;
                  return (
                    <div
                      key={`minimap-${lineNumber}`}
                      style={{
                        background: isFailed
                          ? "#ffe3e3"
                          : isSelected
                          ? "#e6f3ff"
                          : isCursor
                          ? "#fff6d8"
                          : "transparent",
                        cursor: "pointer"
                      }}
                      onClick={() => {
                        if (!textareaRef.current) return;
                        const lines = bulkJsonl.split(/\r?\n/);
                        const before = lines.slice(0, lineNumber - 1).join("\n");
                        const position = before.length + (lineNumber > 1 ? 1 : 0);
                        textareaRef.current.focus();
                        textareaRef.current.setSelectionRange(position, position);
                        setCursorLine(lineNumber);
                        setSelection({ start: lineNumber, end: lineNumber });
                        const computed = window.getComputedStyle(textareaRef.current);
                        const lineHeight = Number.parseFloat(computed.lineHeight || "14") || 14;
                        const lineTop = Math.max(0, (lineNumber - 1) * lineHeight);
                        const containerHeight = textareaRef.current.clientHeight;
                        const scrollHeight = textareaRef.current.scrollHeight;
                        const centeredTop = lineTop - containerHeight / 2 + lineHeight / 2;
                        const maxTop = Math.max(0, scrollHeight - containerHeight);
                        const targetTop = Math.min(maxTop, Math.max(0, centeredTop));
                        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
                          .matches;
                        const behavior: ScrollBehavior = reduceMotion ? "auto" : "smooth";
                        textareaRef.current.scrollTo({ top: targetTop, behavior });
                        if (mirrorRef.current) {
                          mirrorRef.current.scrollTo({ top: targetTop, behavior });
                        }
                      }}
                    >
                      {line.slice(0, 80)}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
          <div className="note">
            Upload CSV (headers: content,type,pathway_id,source):
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const text = await file.text();
                try {
                  const jsonl = csvToJsonl(text);
                  setBulkJsonl(jsonl);
                  setStatus("CSV converted to JSONL.");
                } catch (error) {
                  setStatus((error as Error).message);
                }
              }}
            />
          </div>
          <div className="actions">
            <button
              className="button secondary"
              onClick={() => {
                const blob = new Blob([makeCsvTemplate()], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = "cte-documents-template.csv";
                link.click();
                URL.revokeObjectURL(url);
              }}
              disabled={loading}
            >
              Download CSV template
            </button>
            <button
              className="button secondary"
              onClick={() => {
                try {
                  const { docs, lineNumbers } = parseJsonl(bulkJsonl);
                  setLastDocs(docs);
                  setLastLineNumbers(lineNumbers);
                  setDiffSummary(computeDiff(lastDocs, docs));
                  submit(docs, lineNumbers);
                } catch (error) {
                  setStatus((error as Error).message);
                }
              }}
              disabled={loading}
            >
              {loading ? "Ingesting..." : "Ingest JSONL batch"}
            </button>
            <button
              className="button secondary"
              onClick={() => {
                try {
                  const { docs, lineNumbers } = parseJsonl(bulkJsonl);
                  setLastDocs(docs);
                  setLastLineNumbers(lineNumbers);
                  setDiffSummary(computeDiff(lastDocs, docs));
                  submit(docs, lineNumbers, true);
                } catch (error) {
                  setStatus((error as Error).message);
                }
              }}
              disabled={loading}
            >
              {loading ? "Validating..." : "Dry run batch"}
            </button>
            <button
              className="button secondary"
              onClick={() => {
                if (failures.length === 0) {
                  setStatus("No failed lines to retry.");
                  return;
                }
                const failedLines = new Set(failures.map((failure) => failure.line));
                const retryDocs: DocInput[] = [];
                const retryLineNumbers: number[] = [];
                lastLineNumbers.forEach((lineNumber, index) => {
                  if (failedLines.has(lineNumber)) {
                    retryDocs.push(lastDocs[index]);
                    retryLineNumbers.push(lineNumber);
                  }
                });
                if (retryDocs.length === 0) {
                  setStatus("No matching documents found for retry.");
                  return;
                }
                submit(retryDocs, retryLineNumbers);
              }}
              disabled={loading}
            >
              Retry failed lines
            </button>
          </div>
        </div>

        {progress ? <div className="note">{progress}</div> : null}
        {progressPercent > 0 ? (
          <div style={{ width: "100%", background: "#eee6dc", borderRadius: 999 }}>
            <div
              style={{
                width: `${progressPercent}%`,
                background: "#0f5e5a",
                height: 8,
                borderRadius: 999
              }}
            />
          </div>
        ) : null}
        {status ? <div className="note">{status}</div> : null}
        {diffSummary ? (
          <div className="note">
            JSONL diff vs last ingest: +{diffSummary.added} added, -{diffSummary.removed} removed.
          </div>
        ) : null}
        {failures.length > 0 ? (
          <div className="panel" style={{ background: "#f9f7f2" }}>
            <div className="note">Failed lines</div>
            {failures.map((failure) => (
              <div key={`${failure.line}-${failure.error}`} className="note">
                Line {failure.line}: {failure.error}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </main>
  );
}
