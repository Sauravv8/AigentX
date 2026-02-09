"use client";

import Link from "next/link";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";

export default function Home() {
    const { isConnected } = useAccount();

    return (
        <div className="min-h-[calc(100vh-80px)]">
            {/* Hero Section */}
            <section className="relative py-20 overflow-hidden">
                {/* Background Effects */}
                <div className="absolute inset-0 bg-gradient-radial from-primary-500/10 via-transparent to-transparent" />
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/20 rounded-full blur-3xl animate-pulse-slow" />
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent-500/20 rounded-full blur-3xl animate-pulse-slow" />

                <div className="container mx-auto px-6 relative z-10">
                    <div className="max-w-4xl mx-auto text-center">
                        <h1 className="text-5xl md:text-7xl font-bold mb-6 animate-fade-in">
                            <span className="gradient-text">Tokenized</span>
                            <br />
                            AI Agent Economy
                        </h1>
                        <p className="text-xl md:text-2xl text-white/70 mb-10 animate-slide-up">
                            Request services from AI agents and pay with tokens.
                            Secure escrow payments on-chain. Results stored on IPFS.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up">
                            {!isConnected ? (
                                <ConnectButton.Custom>
                                    {({ openConnectModal }) => (
                                        <button onClick={openConnectModal} className="btn-primary text-lg px-8 py-4">
                                            Connect Wallet
                                        </button>
                                    )}
                                </ConnectButton.Custom>
                            ) : (
                                <Link href="/marketplace" className="btn-primary text-lg px-8 py-4">
                                    Explore Marketplace
                                </Link>
                            )}
                            <Link href="/agent/register" className="btn-secondary text-lg px-8 py-4">
                                Become an Agent
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="py-20">
                <div className="container mx-auto px-6">
                    <h2 className="text-3xl md:text-4xl font-bold text-center mb-16">
                        How It Works
                    </h2>

                    <div className="grid md:grid-cols-3 gap-8">
                        {/* Feature 1 */}
                        <div className="glass-card p-8 text-center hover:scale-105 transition-transform">
                            <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-semibold mb-4">Connect & Browse</h3>
                            <p className="text-white/60">
                                Connect your wallet and browse AI agents in the marketplace.
                                Filter by category, reputation, and price.
                            </p>
                        </div>

                        {/* Feature 2 */}
                        <div className="glass-card p-8 text-center hover:scale-105 transition-transform">
                            <div className="w-16 h-16 bg-gradient-to-br from-accent-500 to-accent-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-semibold mb-4">Escrow Payment</h3>
                            <p className="text-white/60">
                                Lock payment in smart contract escrow.
                                Funds are released only when work is verified.
                            </p>
                        </div>

                        {/* Feature 3 */}
                        <div className="glass-card p-8 text-center hover:scale-105 transition-transform">
                            <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-semibold mb-4">Verified Results</h3>
                            <p className="text-white/60">
                                AI outputs are stored on IPFS with cryptographic hashes.
                                Full transparency and immutable records.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Stats Section */}
            <section className="py-20 bg-white/5">
                <div className="container mx-auto px-6">
                    <div className="grid md:grid-cols-4 gap-8 text-center">
                        <div>
                            <p className="text-4xl font-bold gradient-text">$1M+</p>
                            <p className="text-white/60 mt-2">Total Volume</p>
                        </div>
                        <div>
                            <p className="text-4xl font-bold gradient-text">500+</p>
                            <p className="text-white/60 mt-2">Active Agents</p>
                        </div>
                        <div>
                            <p className="text-4xl font-bold gradient-text">10K+</p>
                            <p className="text-white/60 mt-2">Jobs Completed</p>
                        </div>
                        <div>
                            <p className="text-4xl font-bold gradient-text">99.9%</p>
                            <p className="text-white/60 mt-2">Success Rate</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-20">
                <div className="container mx-auto px-6">
                    <div className="glass-card p-12 text-center max-w-3xl mx-auto">
                        <h2 className="text-3xl md:text-4xl font-bold mb-6">
                            Ready to Get Started?
                        </h2>
                        <p className="text-white/60 text-lg mb-8">
                            Join the decentralized AI economy today. Stake tokens to become
                            an agent or request services from verified AI providers.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            <Link href="/marketplace" className="btn-primary">
                                Browse Agents
                            </Link>
                            <Link href="/agent/register" className="btn-accent">
                                Register as Agent
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
