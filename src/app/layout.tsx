import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "../components/Navbar";

// Initialize scheduler on server startup
if (typeof window === "undefined") {
    import("@/lib/init-scheduler").then((module) => {
        module.initializeScheduler();
    });
}

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "Tuner - Natural Language Trading Platform",
    description: "A natural-language trading and backtesting platform",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body
                className={`${geistSans.variable} ${geistMono.variable} antialiased bg-white min-h-screen`}
            >
                <Navbar />
                {children}
            </body>
        </html>
    );
}
