import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const saveSchema = z.object({
  workspaceId: z.string().uuid(),
  title: z.string().trim().min(1).max(255),
  kind: z.string().trim().min(1).max(80).default("lesson-plan"),
  content: z.record(z.string(), z.unknown()),
  documentId: z.string().uuid().optional(),
  createVersion: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const parsed = saveSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });

  const { workspaceId, documentId, createVersion, ...document } = parsed.data;
  const { data: workspace } = await supabase.from("workspaces").select("id").eq("id", workspaceId).eq("owner_id", user.id).maybeSingle();
  if (!workspace) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });

  const payload = { workspace_id: workspaceId, owner_id: user.id, ...document };
  let saved;
  if (documentId) {
    const result = await supabase.from("documents").update(payload).eq("id", documentId).eq("owner_id", user.id).select().single();
    saved = result.data;
    if (result.error) return NextResponse.json({ error: result.error.message }, { status: 400 });
  } else {
    const result = await supabase.from("documents").insert(payload).select().single();
    saved = result.data;
    if (result.error) return NextResponse.json({ error: result.error.message }, { status: 400 });
  }

  if (createVersion && saved) {
    await supabase.from("document_versions").insert({
      document_id: saved.id,
      workspace_id: workspaceId,
      owner_id: user.id,
      title: saved.title,
      content: saved.content,
    });
  }
  return NextResponse.json({ document: saved });
}
