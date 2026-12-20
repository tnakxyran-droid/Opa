import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  workspaceId: z.string().uuid(),
  name: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().max(255).optional(),
  sizeBytes: z.number().int().nonnegative().max(25 * 1024 * 1024),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  const { data: workspace } = await supabase.from("workspaces").select("id")
    .eq("id", parsed.data.workspaceId).eq("owner_id", user.id).maybeSingle();
  if (!workspace) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });

  const safeName = parsed.data.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const path = `${user.id}/${workspace.id}/${crypto.randomUUID()}-${safeName}`;
  const { data, error } = await supabase.storage.from("vault-files").createSignedUploadUrl(path);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const { error: insertError } = await supabase.from("vault_files").insert({
    workspace_id: workspace.id,
    owner_id: user.id,
    name: parsed.data.name,
    storage_path: path,
    mime_type: parsed.data.mimeType,
    size_bytes: parsed.data.sizeBytes,
  });
  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 400 });
  return NextResponse.json({ upload: data });
}
