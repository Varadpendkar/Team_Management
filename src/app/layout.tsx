// src/app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BrandPulse Tracker — Team Productivity & OKRs",
  description: "Multi-user team productivity, Kanban tasks, knowledge base and focus analytics for high-output teams.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" style={{ backgroundColor: "#0C0D0E", color: "#F4F4F5" }}>
      <body
        className="bg-[#0C0D0E] text-[#F4F4F5] antialiased min-h-screen"
        style={{ backgroundColor: "#0C0D0E", color: "#F4F4F5" }}
      >
        {children}
      </body>
    </html>
  );
}
