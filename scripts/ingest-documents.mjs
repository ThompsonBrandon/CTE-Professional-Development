import fs from "fs";
import path from "path";
import process from "process";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_EMBEDDING_MODEL =
  process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small";

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !OPENAI_API_KEY) {
  console.error(
    "Missing env vars. Set SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL), SUPABASE_SERVICE_ROLE_KEY, and OPENAI_API_KEY."
  );
  process.exit(1);
}

const usage = `\nUsage:\n  node scripts/ingest-documents.mjs data/documents.jsonl\n\nJSONL format (one JSON per line):\n  {"content":"...","metadata":{"type":"curriculum","pathway_id":"it","source":"Course Guide"}}\n`;

const inputPath = process.argv[2];
if (!inputPath) {
  console.error(usage);
  process.exit(1);
}

const resolvedPath = path.resolve(process.cwd(), inputPath);
if (!fs.existsSync(resolvedPath)) {
  console.error(`File not found: ${resolvedPath}`);
  process.exit(1);
}

const openai = new OpenAI({ apiKey: OPENAI_API_KEY });
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});

const lines = fs
  .readFileSync(resolvedPath, "utf8")
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter(Boolean);

const docs = lines.map((line, index) => {
  try {
    const parsed = JSON.parse(line);
    if (!parsed.content || !parsed.metadata) {
      throw new Error("Missing content or metadata");
    }
    return parsed;
  } catch (error) {
    console.error(`Invalid JSON on line ${index + 1}`);
    console.error(error);
    process.exit(1);
  }
});

const batchSize = 10;
let inserted = 0;

for (let i = 0; i < docs.length; i += batchSize) {
  const batch = docs.slice(i, i + batchSize);
  const inputs = batch.map((doc) => doc.content.slice(0, 3000));

  const embeddingResponse = await openai.embeddings.create({
    model: OPENAI_EMBEDDING_MODEL,
    input: inputs
  });

  const rows = batch.map((doc, idx) => ({
    content: doc.content,
    metadata: doc.metadata,
    embedding: embeddingResponse.data[idx].embedding
  }));

  const { error } = await supabase.from("documents").insert(rows);
  if (error) {
    console.error("Insert failed", error);
    process.exit(1);
  }

  inserted += rows.length;
  console.log(`Inserted ${inserted}/${docs.length} documents...`);
}

console.log("Done.");
