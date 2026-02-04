import { NextResponse } from "next/server";
import OpenAI from "openai";
import { scenarioPrompt } from "../../../lib/ai/prompts";
import { supabaseServer } from "../../../lib/supabaseServer";
import { requireUser } from "../../../lib/userAuth";
import { PathwayId } from "../../../types";

export const runtime = "nodejs";

const openai = new OpenAI();

type AgentRequest = {
  pathwayId: PathwayId;
  curriculum: string;
  goal: string;
  mode?: "full" | "prompts" | "toolkit" | "coplan";
  coplan?: {
    pathwayId: PathwayId;
    goal: string;
  };
};

type RetrievedDoc = {
  id: string;
  content: string;
  metadata: Record<string, unknown> | null;
  similarity: number;
};

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const body = (await request.json()) as AgentRequest;
  const systemPrompt = scenarioPrompt(body.pathwayId);

  if (!process.env.OPENAI_API_KEY) {
    const fallback = `${systemPrompt}\n\nTODO: Configure OPENAI_API_KEY to enable live AI responses.`;
    return NextResponse.json({ output: fallback });
  }

  try {
    const embeddingResponse = await openai.embeddings.create({
      model: process.env.OPENAI_EMBEDDING_MODEL ?? "text-embedding-3-small",
      input: `${body.goal}\n${body.curriculum}`.slice(0, 3000)
    });

    const queryEmbedding = embeddingResponse.data[0].embedding;

    const { data: curriculumDocsRaw, error: curriculumError } =
      await supabaseServer.rpc("match_documents", {
        query_embedding: queryEmbedding,
        match_count: 6,
        filter: {
          pathway_id: body.pathwayId,
          type: "curriculum",
          user_id: auth.user.id
        }
      });

    if (curriculumError) {
      console.error("Curriculum retrieval failed", curriculumError);
    }

    const { data: newsDocsRaw, error: newsError } = await supabaseServer.rpc(
      "match_documents",
      {
        query_embedding: queryEmbedding,
        match_count: 6,
        filter: { pathway_id: body.pathwayId, type: "news" }
      }
    );

    if (newsError) {
      console.error("News retrieval failed", newsError);
    }

    const curriculumDocs = ((curriculumDocsRaw ?? []) as RetrievedDoc[])
      .slice(0, 3)
      .map((doc) => doc.content);

    const newsDocs = ((newsDocsRaw ?? []) as RetrievedDoc[])
      .slice(0, 3)
      .map((doc) => doc.content);

    const cewTags = Array.from(
      new Set(
        ((curriculumDocsRaw ?? []) as RetrievedDoc[])
          .flatMap(
            (doc) =>
              (doc.metadata?.cew_tags as Array<{ code: string; label: string }> | undefined) ??
              []
          )
          .map((tag) => `${tag.code} ${tag.label}`)
      )
    );

    const toolSuggestions = [
      "GLPI (ticketing)",
      "Wireshark (network diagnostics)",
      "LibreNMS (monitoring)"
    ];

    const curriculumSnippet = body.curriculum
      ? body.curriculum.slice(0, 500)
      : "No curriculum provided.";

    const responseFormat =
      body.mode === "prompts"
        ? `Return format:
1) Teacher Prompt Pack
- 6 discussion prompts
- 4 reflection prompts
- 4 assignment prompts`
        : body.mode === "toolkit"
        ? `Return format:
1) Workplace Toolkit (8-12 tools)
2) Quick How-To Resources (5-8 items)
3) Classroom Implementation Tips (3-5 bullets)`
        : body.mode === "coplan"
        ? `Return format:
1) Interdisciplinary Project Title
2) Shared Driving Question
3) Role Split by Pathway (4-6 bullets total)
4) Milestones (4 bullets)
5) Assessment Evidence (3 bullets)
6) Teacher Prompt Pack (6 prompts)`
        : `Return format:
1) Scenario Title
2) Scenario Summary (3-5 sentences)
3) Student Tasks (3 bullets)
4) Assessment Evidence (2 bullets)
5) Safety/Appropriateness Notes (1-2 bullets)
6) Teacher Prompt Pack
- 6 discussion prompts
- 4 reflection prompts
- 4 assignment prompts`;

    const coplanBlock =
      body.mode === "coplan" && body.coplan
        ? `\nCo-Planning Goal (Pathway ${body.coplan.pathwayId.toUpperCase()}): ${body.coplan.goal}\n`
        : "";

    const userPrompt = `Goal: ${body.goal}
${coplanBlock}

Curriculum Excerpt (Teacher Input):
${curriculumSnippet}

Curriculum Context (Retrieved):
- ${curriculumDocs.length ? curriculumDocs.join("\n- ") : "No matches."}

Relevant Industry News (Retrieved):
- ${newsDocs.length ? newsDocs.join("\n- ") : "No matches."}

Open-Source Tools:
- ${toolSuggestions.join("\n- ")}

Pennsylvania CEW Tags (Detected):
- ${cewTags.length ? cewTags.join("\n- ") : "No CEW tags detected."}

${responseFormat}
`;

    const response = await openai.responses.create({
      model: process.env.OPENAI_MODEL ?? "gpt-5",
      input: `${systemPrompt}\n\n${userPrompt}`,
      max_output_tokens: 700
    });

    const outputText =
      // response.output_text is documented for Responses API.
      // Fallback to manual extraction for SDK differences.
      (response as { output_text?: string }).output_text ??
      (response as { output?: Array<{ content?: Array<{ type: string; text?: string }> }> })
        .output?.flatMap((item) => item.content ?? [])
        .filter((content) => content.type === "output_text")
        .map((content) => content.text ?? "")
        .join("\n")
        .trim();

    return NextResponse.json({
      output: outputText || "No output received from the AI model."
    });
  } catch (error) {
    console.error("AI request failed", error);
    return NextResponse.json(
      { output: "AI request failed. Check server logs for details." },
      { status: 500 }
    );
  }
}
