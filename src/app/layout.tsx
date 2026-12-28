
import type { Metadata, Viewport } from "next";
import "./globals.css";
import ChatbotWidget from "@/components/chatbot/chatbot-widget";

export const metadata: Metadata = {
  title: "ROKTO-SETU | Every Drop Connects a Life",
  description:
    "Give blood. Connect lives. Join ROKTO-SETU and help people find blood donors when they need them most.",
  applicationName: "ROKTO-SETU",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#16080d",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
        <ChatbotWidget />
      </body>
    </html>
  );
}
