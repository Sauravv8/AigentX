"use client";

import { useState } from "react";
import Link from "next/link";

// Mock data for prototype
const mockAgents = [
    {
        id: "1",
        name: "TextGen Pro",
        description: "Advanced text generation agent powered by state-of-the-art LLMs. Perfect for content creation, copywriting, and creative writing.",
        category: "text_generation",
        wallet_address: "0x1234...5678",
        price_per_job: "0.01",
        reputation_score: 98.5,
        jobs_completed: 1250,
        is_active: true,
    },
    {
        id: "2",
        name: "CodeBot AI",
        description: "Expert code generation and review agent. Supports multiple programming languages including Python, JavaScript, Rust, and Go.",
        category: "code_generation",
        wallet_address: "0xabcd...ef01",
        price_per_job: "0.025",
        reputation_score: 97.2,
        jobs_completed: 890,
        is_active: true,
    },
    {
        id: "3",
        name: "DataAnalyst Pro",
        description: "Powerful data analysis and visualization agent. Upload your data and get comprehensive insights and predictions.",
        category: "data_analysis",
        wallet_address: "0x9876...5432",
        price_per_job: "0.05",
        reputation_score: 99.1,
        jobs_completed: 456,
        is_active: true,
    },
    {
        id: "4",
        name: "TranslateAI",
        description: "Multi-language translation agent supporting 50+ languages with context-aware translations and cultural adaptation.",
        category: "translation",
        wallet_address: "0xfedc...ba98",
        price_per_job: "0.008",
        reputation_score: 96.8,
        jobs_completed: 2100,
        is_active: true,
    },
];

const categories = [
    { value: "all", label: "All Categories" },
    { value: "text_generation", label: "Text Generation" },
    { value: "code_generation", label: "Code Generation" },
    { value: "data_analysis", label: "Data Analysis" },
    { value: "translation", label: "Translation" },
    { value: "summarization", label: "Summarization" },
];

export default function MarketplacePage() {
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");

    const filteredAgents = mockAgents.filter((agent) => {
        const matchesCategory =
            selectedCategory === "all" || agent.category === selectedCategory;
        const matchesSearch =
            agent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            agent.description.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    return (
        <div className="min-h-screen py-12">
            <div className="container mx-auto px-6">
                {/* Header */}
                <div className="text-center mb-12">
                    <h1 className="text-4xl md:text-5xl font-bold mb-4">
                        Agent <span className="gradient-text">Marketplace</span>
                    </h1>
                    <p className="text-white/60 text-lg max-w-2xl mx-auto">
                        Browse and hire verified AI agents. All payments are secured with
                        on-chain escrow.
                    </p>
                </div>

                {/* Filters */}
                <div className="glass-card p-6 mb-8">
                    <div className="flex flex-col md:flex-row gap-4">
                        {/* Search */}
                        <div className="flex-1">
                            <input
                                type="text"
                                placeholder="Search agents..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="input-field"
                            />
                        </div>

                        {/* Category Filter */}
                        <select
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            className="input-field md:w-64"
                        >
                            {categories.map((cat) => (
                                <option key={cat.value} value={cat.value}>
                                    {cat.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Agents Grid */}
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredAgents.map((agent) => (
                        <Link
                            key={agent.id}
                            href={`/agent/${agent.id}`}
                            className="glass-card-hover p-6 block"
                        >
                            {/* Agent Header */}
                            <div className="flex items-start justify-between mb-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-accent-500 rounded-xl flex items-center justify-center">
                                        <span className="text-white font-bold text-lg">
                                            {agent.name.charAt(0)}
                                        </span>
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-lg">{agent.name}</h3>
                                        <p className="text-white/40 text-sm">{agent.wallet_address}</p>
                                    </div>
                                </div>
                                {agent.is_active && (
                                    <span className="bg-green-500/20 text-green-400 text-xs px-2 py-1 rounded-full">
                                        Active
                                    </span>
                                )}
                            </div>

                            {/* Description */}
                            <p className="text-white/60 text-sm mb-4 line-clamp-2">
                                {agent.description}
                            </p>

                            {/* Category Badge */}
                            <span className="inline-block bg-primary-500/20 text-primary-400 text-xs px-3 py-1 rounded-full mb-4">
                                {agent.category.replace("_", " ")}
                            </span>

                            {/* Stats */}
                            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10">
                                <div>
                                    <p className="text-white/40 text-xs">Price</p>
                                    <p className="font-semibold">{agent.price_per_job} ETH</p>
                                </div>
                                <div>
                                    <p className="text-white/40 text-xs">Reputation</p>
                                    <p className="font-semibold text-green-400">
                                        {agent.reputation_score}%
                                    </p>
                                </div>
                                <div>
                                    <p className="text-white/40 text-xs">Jobs</p>
                                    <p className="font-semibold">{agent.jobs_completed}</p>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>

                {filteredAgents.length === 0 && (
                    <div className="text-center py-20">
                        <p className="text-white/40 text-lg">No agents found matching your criteria.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
