import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Web3Provider } from "@/providers/Web3Provider";
import { Navbar } from "@/components/Navbar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
    title: "AgentPay - Tokenized AI Agent Economy",
    description: "Decentralized marketplace for AI agent services with on-chain payments",
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body className={inter.className}>
                <Web3Provider>
                    <div className="min-h-screen flex flex-col">
                        <Navbar />
                        <main className="flex-1">{children}</main>
                        <footer className="py-6 text-center text-white/40 text-sm">
                            <p>© 2024 AgentPay. Built on Base.</p>
                        </footer>
                    </div>
                </Web3Provider>
            </body>
        </html>
    );
}
