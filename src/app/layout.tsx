import type { Metadata } from "next";
import "./globals.css";
import { PostHogProvider } from "@/app/providers/PostHogProvider";

export const metadata: Metadata = {
  title: "AXIMIND | CRM, Voice Assistant & Pipeline Workspace",
  description:
    "Manage contacts, inbound leads, Kanban deal stages, tasks, automations, and a voice-enabled CRM assistant in one workspace.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <PostHogProvider>
          {children}
        </PostHogProvider>
      </body>
    </html>
  );
}
