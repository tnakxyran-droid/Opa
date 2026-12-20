import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  workspaceId: z.string().uuid(),
  prompt: z.string().trim().min(3).max(4000),
  kind: z.enum(["lesson-plan", "scheme-of-work", "test", "marking-scheme", "revision-notes"]).default("lesson-plan"),
});

export async function POST(request: NextRequest) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "AI generation is not configured." }, { status: 503 });
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });

  const { workspaceId, prompt, kind } = parsed.data;
  const { data: workspace } = await supabase
    .from("workspaces").select("name, level, subject, term, framework")
    .eq("id", workspaceId).eq("owner_id", user.id).maybeSingle();
  if (!workspace) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  const { data: files } = await supabase
    .from("vault_files").select("name, extracted_text")
    .eq("workspace_id", workspaceId).eq("owner_id", user.id).order("created_at", { ascending: false }).limit(30);

  const sources = (files || [])
    .map((file) => `${file.name}\n${file.extracted_text || ""}`)
    .join("\n\n---\n\n")
    .slice(0, 60000);
  const system = `You are OPA, a curriculum-grounded teaching-materials assistant.
Use only the supplied workspace scope and uploaded reference text as the primary source.
If the reference text is insufficient, state clearly that additional curriculum evidence is needed rather than inventing it.
Return valid JSON with keys title, kind, sections.
Each section has title and blocks, where blocks are objects with type ("heading","paragraph","list","table") and content.
For tables, content is an array of objects: headers and rows. Keep output practical and print-ready.`;
  const userPrompt = `Workspace: ${JSON.stringify(workspace)}
Requested document: ${kind}
Teacher request: ${prompt}
Primary uploaded references:
${sources || "No text extracted yet."}`;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      response_format: { type: "json_object" },
      temperature: 0.2,
      messages: [
        { role: "system", content: system },
        { role: "user", content: userPrompt },
      ],
    }),
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error("AI generation failed:", detail);
    return NextResponse.json({ error: "Document generation failed." }, { status: 502 });
  }
  const completion = await response.json();
  const raw = completion.choices?.[0]?.message?.content;
  try {
    return NextResponse.json({ document: JSON.parse(raw) });
  } catch {
    return NextResponse.json({ error: "The AI returned an invalid document." }, { status: 502 });
  }
}
