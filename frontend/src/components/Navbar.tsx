"use client";

import Link from "next/link";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";

export function Navbar() {
    const { isConnected } = useAccount();

    return (
        <header className="sticky top-0 z-50 backdrop-blur-xl bg-dark-900/80 border-b border-white/10">
            <nav className="container mx-auto px-6 py-4">
                <div className="flex items-center justify-between">
                    {/* Logo */}
                    <Link href="/" className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-accent-500 rounded-xl flex items-center justify-center">
                            <span className="text-white font-bold text-xl">A</span>
                        </div>
                        <span className="text-xl font-bold gradient-text">AgentPay</span>
                    </Link>

                    {/* Navigation Links */}
                    <div className="hidden md:flex items-center gap-8">
                        <Link
                            href="/marketplace"
                            className="text-white/70 hover:text-white transition-colors"
                        >
                            Marketplace
                        </Link>
                        {isConnected && (
                            <>
                                <Link
                                    href="/orders"
                                    className="text-white/70 hover:text-white transition-colors"
                                >
                                    My Orders
                                </Link>
                                <Link
                                    href="/agent/register"
                                    className="text-white/70 hover:text-white transition-colors"
                                >
                                    Become Agent
                                </Link>
                                <Link
                                    href="/governance"
                                    className="text-white/70 hover:text-white transition-colors"
                                >
                                    Governance
                                </Link>
                            </>
                        )}
                    </div>

                    {/* Wallet Connect */}
                    <div className="flex items-center gap-4">
                        <ConnectButton
                            showBalance={false}
                            chainStatus="icon"
                            accountStatus={{
                                smallScreen: "avatar",
                                largeScreen: "full",
                            }}
                        />
                    </div>
                </div>
            </nav>
        </header>
    );
}
