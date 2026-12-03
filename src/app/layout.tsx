// src/app/layout.tsx
import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "BrandPulse Tracker — Team Productivity & OKRs",
  description: "Multi-user team productivity, Kanban tasks, knowledge base and focus analytics for high-output teams.",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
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
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#141518",
              color: "#F4F4F5",
              border: "1px solid #23252A",
              fontSize: "12px",
            },
            classNames: {
              success: "!border-[#14B8A6]/40",
              error: "!border-red-800/60",
            },
          }}
        />
      </body>
    </html>
  );
}
