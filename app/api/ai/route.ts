import { NextResponse } from "next/server";
import OpenAI from "openai";
import { scenarioPrompt } from "../../../lib/ai/prompts";
import { supabaseServer } from "../../../lib/supabaseServer";
import { requireUser } from "../../../lib/userAuth";
import { PathwayId } from "../../../types";

export const runtime = "nodejs";

const isDemoMode = process.env.DEMO_MODE === "true";

const createOpenAI = () => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  return new OpenAI({ apiKey });
};

const pathwayLabels: Record<PathwayId, string> = {
  auto: "Automotive Technology",
  it: "Information Technology",
  health: "Health Sciences",
  construction: "Construction Trades",
  culinary: "Culinary Arts"
};

const buildPromptPack = (pathway: string, goal: string) => {
  return [
    `Discussion: What does professional-quality work look like for ${pathway}?`,
    `Discussion: Which steps in ${goal} require human judgment?`,
    `Discussion: How can AI help organize evidence without replacing thinking?`,
    `Discussion: What safety or compliance checks are non-negotiable?`,
    `Discussion: Which tools would a supervisor expect you to use on day one?`,
    `Discussion: How would you explain your process to a client or manager?`,
    `Reflection: What part of the workflow felt most challenging?`,
    `Reflection: Where did AI support your planning or documentation?`,
    `Reflection: What did you verify manually?`,
    `Reflection: How would you improve your process next time?`,
    `Assignment: Draft a professional checklist for the task.`,
    `Assignment: Create a quality-control rubric with 4 criteria.`,
    `Assignment: Summarize risks and mitigation steps.`,
    `Assignment: Write a short reflection on AI use in the workflow.`
  ];
};

const buildDemoOutput = (mode: AgentRequest["mode"], pathwayId: PathwayId, goal: string) => {
  const pathway = pathwayLabels[pathwayId];
  const prompts = buildPromptPack(pathway, goal);

  if (mode === "prompts") {
    return `Teacher Prompt Pack\n- ${prompts.join("\n- ")}`;
  }

  if (mode === "toolkit") {
    return `1) Workplace Toolkit (Demo)
- Digital checklist builder
- Job-site photo documentation app
- Safety compliance log
- Troubleshooting decision tree
- Inventory tracker
- Client communication script
- AI summary assistant (draft only)
- Quality assurance rubric

2) Quick How-To Resources (Demo)
- “How to document evidence of work”
- “How to ask AI for draft notes”
- “How to verify AI output”
- “How to align to industry standards”
- “How to present findings”

3) Classroom Implementation Tips
- Model the workflow before students begin.
- Require a human verification step.
- End with a reflection on AI usage.`;
  }

  if (mode === "coplan") {
    return `1) Interdisciplinary Project Title
Dual-Pathway Service Plan

2) Shared Driving Question
How can students deliver a professional service experience using real industry workflows?

3) Role Split by Pathway
- ${pathway}: lead technical execution and documentation.
- Partner pathway: coordinate client-facing deliverables and safety checks.
- Joint team: review AI-generated drafts and confirm accuracy.

4) Milestones
- Define scope and success criteria.
- Collect evidence and produce drafts.
- Conduct peer review and revision.
- Present final deliverables.

5) Assessment Evidence
- Workflow checklist
- Draft + revision log
- Final presentation

6) Teacher Prompt Pack
- ${prompts.slice(0, 6).join("\n- ")}`;
  }

  return `1) Scenario Title
Professional Workflow Simulation for ${pathway}

2) Scenario Summary
Students take on the role of entry-level professionals completing a real workplace task.
They must use AI to draft planning notes, then verify accuracy and document decisions.
The activity emphasizes safety, quality checks, and client communication.

3) Student Tasks
- Build a step-by-step workflow aligned to the task.
- Use AI to draft documentation, then correct it using evidence.
- Produce a final deliverable that meets industry expectations.

4) Assessment Evidence
- Workflow checklist and verification notes.
- Final deliverable + reflection on AI use.

5) Safety/Appropriateness Notes
- Require teacher approval before tools or equipment use.
- Emphasize privacy and data handling rules.

6) Teacher Prompt Pack
- ${prompts.slice(0, 8).join("\n- ")}`;
};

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

  if (isDemoMode || !process.env.OPENAI_API_KEY) {
    const demoOutput = buildDemoOutput(body.mode ?? "full", body.pathwayId, body.goal);
    return NextResponse.json({ output: demoOutput, demo: true });
  }

  try {
    const openai = createOpenAI();
    if (!openai) {
      return NextResponse.json({ output: "Missing OPENAI_API_KEY." }, { status: 500 });
    }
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
