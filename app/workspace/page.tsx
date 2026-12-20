import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import WorkspaceStudio from "@/components/workspace-studio";

export default async function WorkspacePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: workspaces } = await supabase
    .from("workspaces").select("id,name,level,subject,term,framework")
    .eq("owner_id", user.id).order("created_at", { ascending: false });
  return <WorkspaceStudio initialWorkspaces={workspaces || []} />;
}
