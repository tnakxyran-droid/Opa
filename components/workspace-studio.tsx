"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Workspace = {
  id: string;
  name: string;
  level: string | null;
  subject: string | null;
  term: string | null;
  framework: string | null;
};
type DocumentRow = { id: string; title: string; kind: string; content: Record<string, unknown> };

export default function WorkspaceStudio({ initialWorkspaces }: { initialWorkspaces: Workspace[] }) {
  const [workspaces, setWorkspaces] = useState(initialWorkspaces);
  const [activeId, setActiveId] = useState(initialWorkspaces[0]?.id || "");
  const [prompt, setPrompt] = useState("");
  const [document, setDocument] = useState<DocumentRow | null>(null);
  const [status, setStatus] = useState("Ready");
  const [busy, setBusy] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [emailRecipient, setEmailRecipient] = useState("");
  const [emailConfirmed, setEmailConfirmed] = useState(false);

  const active = workspaces.find((workspace) => workspace.id === activeId);
  const supabase = createClient();

  useEffect(() => {
    if (!activeId) return;
    supabase.from("documents").select("id,title,kind,content")
      .eq("workspace_id", activeId).order("updated_at", { ascending: false }).limit(1).then(({ data }) => {
        setDocument(data?.[0] as DocumentRow | null || null);
      });
  }, [activeId]);

  async function createWorkspace(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    const response = await fetch("/api/workspaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: data.get("name"),
        level: data.get("level"),
        subject: data.get("subject"),
        term: data.get("term"),
        framework: data.get("framework"),
      }),
    });
    const result = await response.json();
    setBusy(false);
    if (!response.ok) return setStatus(result.error);
    setWorkspaces((items) => [result.workspace, ...items]);
    setActiveId(result.workspace.id);
    setShowCreate(false);
  }

  async function generate() {
    if (!activeId || !prompt.trim()) return;
    setBusy(true);
    setStatus("OPA is grounding and drafting...");
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId: activeId, prompt, kind: "lesson-plan" }),
    });
    const result = await response.json();
    setBusy(false);
    if (!response.ok) return setStatus(result.error);
    setDocument({ id: document?.id || "", title: result.document.title, kind: "lesson-plan", content: result.document });
    setStatus("Draft ready");
  }

  async function save(createVersion = false) {
    if (!document || !activeId) return;
    setBusy(true);
    setStatus("Saving...");
    const response = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspaceId: activeId,
        documentId: document.id || undefined,
        title: document.title,
        kind: document.kind,
        content: document.content,
        createVersion,
      }),
    });
    const result = await response.json();
    setBusy(false);
    if (!response.ok) return setStatus(result.error);
    setDocument(result.document);
    setStatus(createVersion ? "Version saved" : "All changes saved");
  }

  async function uploadFiles(files: FileList | null) {
    if (!files || !activeId) return;
    setBusy(true);
    for (const file of Array.from(files)) {
      const response = await fetch("/api/vault/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId: activeId, name: file.name, mimeType: file.type, sizeBytes: file.size }),
      });
      const result = await response.json();
      if (!response.ok) {
        setStatus(result.error);
        continue;
      }
      const upload = supabase.storage.from("vault-files").uploadToSignedUrl(
        result.upload.path,
        result.upload.token,
        file,
      );
      const { error } = await upload;
      if (error) setStatus(error.message);
    }
    setBusy(false);
    setStatus("Vault files uploaded");
  }

  async function signOut() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  async function sendEmail() {
    if (!document?.id || !emailConfirmed) return setStatus("Confirm the recipient before sending.");
    setBusy(true);
    setStatus("Sending...");
    const response = await fetch("/api/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentId: document.id, recipient: emailRecipient, confirmed: true }),
    });
    const result = await response.json();
    setBusy(false);
    setStatus(response.ok ? "Email sent" : result.error);
  }

  function printDocument() {
    window.print();
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/workspace"><span className="brand-mark">o</span><strong>opa</strong></a>
        <div className="side-heading"><span>WORKSPACES</span><button onClick={() => setShowCreate(true)} aria-label="Create workspace">＋</button></div>
        <nav className="workspace-list">
          {workspaces.map((workspace) => (
            <button key={workspace.id} className={workspace.id === activeId ? "workspace-item active" : "workspace-item"} onClick={() => setActiveId(workspace.id)}>
              <span className="workspace-symbol">◎</span><span><strong>{workspace.name}</strong><small>{workspace.subject || "General"} · {workspace.level || "Any level"}</small></span>
            </button>
          ))}
        </nav>
        {showCreate && (
          <form className="workspace-create" onSubmit={createWorkspace}>
            <input name="name" required placeholder="Workspace name" />
            <input name="level" placeholder="Level" />
            <input name="subject" placeholder="Subject" />
            <input name="term" placeholder="Term" />
            <input name="framework" placeholder="Curriculum / framework" />
            <button className="primary-button" disabled={busy}>Create workspace</button>
          </form>
        )}
        <button className="signout" onClick={signOut}>Sign out</button>
      </aside>

      <section className="studio">
        <header className="topbar">
          <div className="breadcrumbs"><span>{active?.level || "Workspace"}</span><b>/</b><strong>{active?.subject || active?.name || "New workspace"}</strong></div>
        </header>

        <div className="studio-layout">
          <section className="conversation">
            <div className="conversation-heading">
              <div className="opa-avatar">o</div>
              <div><h1>OPA</h1><p>{active ? `${active.subject || "General"} · ${active.term || "No term"}` : "Create a workspace"}</p></div>
            </div>
            <label className="vault-upload">
              <input type="file" multiple accept=".pdf,.txt,.md,.doc,.docx,.png,.jpg,.jpeg,.webp,.mp3,.m4a,.wav" onChange={(event) => uploadFiles(event.target.files)} />
              ＋ Add curriculum references
            </label>
            <div className="chat">
              <p className="chat-message">Tell OPA what to prepare. It will prioritize this workspace&apos;s syllabus, framework, and uploaded reference text.</p>
            </div>
            <div className="composer">
              <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Create a lesson plan, test, scheme, or revision notes..." />
              <button onClick={generate} disabled={busy || !activeId} aria-label="Generate document">↑</button>
            </div>
            <p className="status">{status}</p>
          </section>

          <section className="document-panel">
            <header className="document-toolbar">
              <input value={document?.title || "Untitled document"} onChange={(event) => setDocument((item) => item ? { ...item, title: event.target.value } : { id: "", title: event.target.value, kind: "lesson-plan", content: {} })} />
              <div>
                <button onClick={() => save(true)} disabled={busy || !document}>Save version</button>
                <button onClick={printDocument} disabled={!document}>Print / PDF</button>
              </div>
            </header>
            <div className="document-canvas" contentEditable suppressContentEditableWarning onBlur={(event) => setDocument((item) => item ? { ...item, content: { html: event.currentTarget.innerHTML } } : item)}>
              {document ? <DocumentPreview document={document} /> : <div className="empty-document"><span>o</span><h2>Ready when you are.</h2><p>Create a document from the conversation.</p></div>}
            </div>
            <footer className="email-bar">
              <input type="email" value={emailRecipient} onChange={(event) => setEmailRecipient(event.target.value)} placeholder="Recipient email" />
              <label><input type="checkbox" checked={emailConfirmed} onChange={(event) => setEmailConfirmed(event.target.checked)} /> I confirm this recipient</label>
              <button onClick={sendEmail} disabled={busy || !document?.id}>Send</button>
            </footer>
          </section>
        </div>
      </section>
    </main>
  );
}

function DocumentPreview({ document }: { document: DocumentRow }) {
  if (document.content.html) return <div dangerouslySetInnerHTML={{ __html: String(document.content.html) }} />;
  const sections = Array.isArray(document.content.sections) ? document.content.sections as Array<{ title?: string; blocks?: Array<Record<string, unknown>> }> : [];
  return (
    <article>
      <h2>{document.title}</h2>
      {sections.map((section, sectionIndex) => (
        <section key={sectionIndex}>
          {section.title && <h3>{section.title}</h3>}
          {(section.blocks || []).map((block, blockIndex) => {
            if (block.type === "list") return <ul key={blockIndex}>{(block.content as unknown[] || []).map((item, index) => <li key={index}>{String(item)}</li>)}</ul>;
            if (block.type === "table") {
              const table = block.content as { headers?: string[]; rows?: string[][] } | undefined;
              return <table key={blockIndex}><thead><tr>{(table?.headers || []).map((header, index) => <th key={index}>{header}</th>)}</tr></thead><tbody>{(table?.rows || []).map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}</tbody></table>;
            }
            if (block.type === "heading") return <h3 key={blockIndex}>{String(block.content)}</h3>;
            return <p key={blockIndex}>{String(block.content || "")}</p>;
          })}
        </section>
      ))}
    </article>
  );
}
