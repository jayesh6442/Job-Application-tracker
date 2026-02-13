import "./globals.css";
import type { Metadata } from "next";
import { AuthProvider } from "@/contexts/auth-context";

export const metadata: Metadata = {
  title: "Colengi - Job Application Tracker",
  description: "Track and manage your job applications with ease",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
