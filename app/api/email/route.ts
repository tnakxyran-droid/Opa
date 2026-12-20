import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  documentId: z.string().uuid(),
  recipient: z.string().email().max(254),
  confirmed: z.literal(true),
});

function flattenDocument(value: unknown): string[] {
  if (!value || typeof value !== "object") return [];
  if (Array.isArray(value)) return value.flatMap(flattenDocument);
  if ("title" in value && typeof value.title === "string") {
    const lines = [value.title];
    if ("sections" in value) lines.push(...flattenDocument(value.sections));
    return lines;
  }
  if ("heading" in value && typeof value.heading === "string") return [value.heading];
  if ("paragraph" in value && typeof value.paragraph === "string") return [value.paragraph];
  if ("text" in value && typeof value.text === "string") return [value.text];
  if ("content" in value) return flattenDocument(value.content);
  return Object.values(value).flatMap(flattenDocument);
}

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  if (!process.env.RESEND_API_KEY || !process.env.OPA_EMAIL_FROM) {
    return NextResponse.json({ error: "Email delivery is not configured." }, { status: 503 });
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const { data: document } = await supabase
    .from("documents").select("id, title, content")
    .eq("id", parsed.data.documentId).eq("owner_id", user.id).maybeSingle();
  if (!document) return NextResponse.json({ error: "Document not found" }, { status: 404 });

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  let page = pdf.addPage();
  const { width, height } = page.getSize();
  let y = height - 60;
  const lines = [document.title, ...flattenDocument(document.content)];
  for (const text of lines) {
    if (y < 50) {
      page = pdf.addPage();
      y = height - 60;
    }
    page.drawText(String(text).slice(0, 500), { x: 50, y, size: 11, font, maxWidth: width - 100 });
    y -= 18;
  }
  const attachment = await pdf.save();
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { data, error } = await resend.emails.send({
    from: process.env.OPA_EMAIL_FROM,
    to: parsed.data.recipient,
    subject: document.title,
    text: `${document.title}\n\nSent by OPA.`,
    attachments: [{ filename: `${document.title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "document"}.pdf`, content: Buffer.from(attachment) }],
  });
  if (error) {
    await supabase.from("email_dispatches").insert({
      owner_id: user.id, document_id: document.id, recipient: parsed.data.recipient, status: "failed",
    });
    return NextResponse.json({ error: error.message }, { status: 502 });
  }
  await supabase.from("email_dispatches").insert({
    owner_id: user.id,
    document_id: document.id,
    recipient: parsed.data.recipient,
    status: "sent",
    provider_message_id: data?.id,
  });
  return NextResponse.json({ sent: true, messageId: data?.id });
}
