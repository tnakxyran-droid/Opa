import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OPA — Teaching Workspace",
  description: "Curriculum-grounded teaching materials, ready to edit and share.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
