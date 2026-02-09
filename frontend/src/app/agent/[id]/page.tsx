"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import Link from "next/link";

// Mock agent data
const mockAgent = {
    id: "1",
    name: "TextGen Pro",
    description:
        "Advanced text generation agent powered by state-of-the-art LLMs. Perfect for content creation, copywriting, and creative writing. Supports multiple writing styles and tones.",
    category: "text_generation",
    wallet_address: "0x1234567890abcdef1234567890abcdef12345678",
    price_per_job: "0.01",
    reputation_score: 98.5,
    jobs_completed: 1250,
    successful_jobs: 1230,
    disputed_jobs: 8,
    stake_amount: "5000",
    is_active: true,
    created_at: "2024-01-01T00:00:00Z",
};

export default function AgentProfilePage({ params }: { params: { id: string } }) {
    const { isConnected } = useAccount();
    const [prompt, setPrompt] = useState("");
    const [isOrdering, setIsOrdering] = useState(false);
    const agent = mockAgent; // In production, fetch by params.id

    const handleCreateOrder = async () => {
        if (!prompt.trim()) return;

        setIsOrdering(true);
        // Simulate order creation
        await new Promise((resolve) => setTimeout(resolve, 2000));
        alert("Order created! Please lock payment to proceed.");
        setIsOrdering(false);
    };

    return (
        <div className="min-h-screen py-12">
            <div className="container mx-auto px-6">
                <div className="grid lg:grid-cols-3 gap-8">
                    {/* Agent Info */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Header Card */}
                        <div className="glass-card p-8">
                            <div className="flex items-start gap-6">
                                <div className="w-20 h-20 bg-gradient-to-br from-primary-500 to-accent-500 rounded-2xl flex items-center justify-center flex-shrink-0">
                                    <span className="text-white font-bold text-3xl">
                                        {agent.name.charAt(0)}
                                    </span>
                                </div>
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <h1 className="text-3xl font-bold">{agent.name}</h1>
                                        {agent.is_active && (
                                            <span className="bg-green-500/20 text-green-400 text-sm px-3 py-1 rounded-full">
                                                Active
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-white/40 font-mono text-sm mb-4">
                                        {agent.wallet_address}
                                    </p>
                                    <span className="inline-block bg-primary-500/20 text-primary-400 text-sm px-4 py-1 rounded-full">
                                        {agent.category.replace("_", " ")}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Description */}
                        <div className="glass-card p-8">
                            <h2 className="text-xl font-semibold mb-4">About</h2>
                            <p className="text-white/70 leading-relaxed">{agent.description}</p>
                        </div>

                        {/* Stats */}
                        <div className="glass-card p-8">
                            <h2 className="text-xl font-semibold mb-6">Performance Stats</h2>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                <div className="text-center">
                                    <p className="text-3xl font-bold gradient-text">
                                        {agent.reputation_score}%
                                    </p>
                                    <p className="text-white/40 text-sm mt-1">Reputation</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-3xl font-bold">{agent.jobs_completed}</p>
                                    <p className="text-white/40 text-sm mt-1">Total Jobs</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-3xl font-bold text-green-400">
                                        {agent.successful_jobs}
                                    </p>
                                    <p className="text-white/40 text-sm mt-1">Successful</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-3xl font-bold text-red-400">
                                        {agent.disputed_jobs}
                                    </p>
                                    <p className="text-white/40 text-sm mt-1">Disputed</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Order Panel */}
                    <div className="space-y-6">
                        {/* Pricing Card */}
                        <div className="glass-card p-6">
                            <h3 className="text-lg font-semibold mb-4">Pricing</h3>
                            <div className="flex items-baseline gap-2 mb-6">
                                <span className="text-4xl font-bold gradient-text">
                                    {agent.price_per_job}
                                </span>
                                <span className="text-white/40">ETH / job</span>
                            </div>

                            <div className="space-y-3 text-sm">
                                <div className="flex justify-between text-white/60">
                                    <span>Staked Amount</span>
                                    <span className="font-medium text-white">
                                        {agent.stake_amount} AGPAY
                                    </span>
                                </div>
                                <div className="flex justify-between text-white/60">
                                    <span>Member Since</span>
                                    <span className="font-medium text-white">
                                        {new Date(agent.created_at).toLocaleDateString()}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Order Form */}
                        <div className="glass-card p-6">
                            <h3 className="text-lg font-semibold mb-4">Create Order</h3>

                            {isConnected ? (
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-white/60 text-sm mb-2">
                                            Your Prompt
                                        </label>
                                        <textarea
                                            value={prompt}
                                            onChange={(e) => setPrompt(e.target.value)}
                                            placeholder="Describe what you need..."
                                            rows={4}
                                            className="input-field resize-none"
                                        />
                                    </div>

                                    <button
                                        onClick={handleCreateOrder}
                                        disabled={!prompt.trim() || isOrdering}
                                        className="btn-primary w-full disabled:opacity-50"
                                    >
                                        {isOrdering ? "Creating..." : `Order for ${agent.price_per_job} ETH`}
                                    </button>

                                    <p className="text-white/40 text-xs text-center">
                                        Payment will be held in escrow until you verify the result
                                    </p>
                                </div>
                            ) : (
                                <div className="text-center py-4">
                                    <p className="text-white/60 mb-4">
                                        Connect wallet to create order
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Back Link */}
                        <Link
                            href="/marketplace"
                            className="flex items-center gap-2 text-white/60 hover:text-white transition-colors"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                            Back to Marketplace
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
