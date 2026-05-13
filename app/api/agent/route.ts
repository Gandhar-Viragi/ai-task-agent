import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export async function POST(req: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "GROQ_API_KEY is not set in .env.local" },
      { status: 500 }
    );
  }

  const client = new OpenAI({
    apiKey,
    baseURL: "https://api.groq.com/openai/v1",
  });

  const { input } = await req.json();

  if (!input || typeof input !== "string" || input.trim().length === 0) {
    return NextResponse.json({ error: "Input is required" }, { status: 400 });
  }

  if (input.trim().length > 1000) {
    return NextResponse.json(
      { error: "Input too long. Please keep it under 1000 characters." },
      { status: 400 }
    );
  }

  try {
    const completion = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: `You are a productivity AI agent. Given a user's task or meeting description, respond ONLY with valid JSON in this exact format (no markdown, no extra text):

{
  "actionItems": [
    { "task": "string", "priority": "High" | "Medium" | "Low" }
  ],
  "nextSteps": ["string", "string", "string"],
  "summary": "One sentence summary of the overall goal"
}

Rules:
- actionItems: 3 to 5 items, each with a task and priority
- nextSteps: 3 to 4 concrete next steps
- summary: one short sentence
- Respond with raw JSON only, no backticks, no markdown`,
        },
        {
          role: "user",
          content: input.trim(),
        },
      ],
      temperature: 0.3,
      max_tokens: 800,
    });

    const raw = completion.choices[0]?.message?.content ?? "";
    const cleaned = raw.replace(/```json\s*/gi, "").replace(/```\s*/gi, "").trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      const match = cleaned.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          parsed = JSON.parse(match[0]);
        } catch {
          throw new Error("AI returned malformed JSON");
        }
      } else {
        throw new Error("No JSON found in AI response");
      }
    }

    if (!parsed.actionItems || !parsed.nextSteps || !parsed.summary) {
      throw new Error("AI response missing required fields");
    }

    // ── RENDER WORKFLOW TRIGGER ──────────────────────────────────────────
    // After getting the AI response, we fire a Render Workflow hook.
    // This is the async pipeline entry point for background processing.
    // In Issue 2 this worker will handle: scheduled jobs, report generation,
    // embedding indexing, cron pipelines, and long-running AI tasks.
    const renderWorkflowUrl = process.env.RENDER_WORKFLOW_URL;

    if (renderWorkflowUrl) {
      try {
        await fetch(renderWorkflowUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(process.env.RENDER_WORKFLOW_SECRET
              ? { "X-Workflow-Secret": process.env.RENDER_WORKFLOW_SECRET }
              : {}),
          },
          body: JSON.stringify({
            event: "agent.task.completed",
            timestamp: new Date().toISOString(),
            payload: {
              input: input.trim(),
              output: parsed,
            },
          }),
        });
      } catch (workflowErr) {
        // We log but do not fail the request if the workflow trigger fails.
        // The user still gets their result. The background job retries separately.
        console.error("Render Workflow trigger failed:", workflowErr);
      }
    }
    // ────────────────────────────────────────────────────────────────────

    return NextResponse.json({ output: parsed });

  } catch (err) {
    console.error("Agent error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
