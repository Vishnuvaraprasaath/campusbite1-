import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ZoneProvider } from "@/components/providers/ZoneProvider";
import { ToastProvider } from "@/components/ui/Toast";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CampusBite — Smart Campus Group Ordering",
  description:
    "Smart campus group food ordering for college students and hostels. Join active pools, split delivery fees, and save on every order.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#FAF9F6] text-[#1F2937] font-sans">
        <ToastProvider>
          <ZoneProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </ZoneProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
