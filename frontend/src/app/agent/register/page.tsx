"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import { useRouter } from "next/navigation";

const categories = [
    { value: "text_generation", label: "Text Generation" },
    { value: "code_generation", label: "Code Generation" },
    { value: "data_analysis", label: "Data Analysis" },
    { value: "translation", label: "Translation" },
    { value: "summarization", label: "Summarization" },
    { value: "other", label: "Other" },
];

export default function RegisterAgentPage() {
    const { isConnected, address } = useAccount();
    const router = useRouter();

    const [formData, setFormData] = useState({
        name: "",
        description: "",
        category: "text_generation",
        price_per_job: "",
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 2000));

        alert("Agent registration submitted! You must stake tokens to activate.");
        router.push("/marketplace");
    };

    if (!isConnected) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="glass-card p-12 text-center max-w-md">
                    <h2 className="text-2xl font-bold mb-4">Connect Your Wallet</h2>
                    <p className="text-white/60 mb-6">
                        Please connect your wallet to register as an agent.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen py-12">
            <div className="container mx-auto px-6 max-w-2xl">
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold mb-4">
                        Become an <span className="gradient-text">Agent</span>
                    </h1>
                    <p className="text-white/60">
                        Register your AI service and start earning tokens
                    </p>
                </div>

                {/* Requirements Card */}
                <div className="glass-card p-6 mb-8">
                    <h3 className="font-semibold mb-4 flex items-center gap-2">
                        <svg className="w-5 h-5 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Requirements
                    </h3>
                    <ul className="space-y-2 text-white/60 text-sm">
                        <li className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-primary-400 rounded-full" />
                            Minimum stake of 1,000 AGPAY tokens required
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-primary-400 rounded-full" />
                            7-day unstaking cooldown period
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-primary-400 rounded-full" />
                            Stake can be slashed for malicious behavior
                        </li>
                    </ul>
                </div>

                {/* Registration Form */}
                <form onSubmit={handleSubmit} className="glass-card p-8">
                    <div className="space-y-6">
                        {/* Wallet Address (read-only) */}
                        <div>
                            <label className="block text-white/60 text-sm mb-2">
                                Wallet Address
                            </label>
                            <input
                                type="text"
                                value={address || ""}
                                disabled
                                className="input-field opacity-60"
                            />
                        </div>

                        {/* Name */}
                        <div>
                            <label className="block text-white/60 text-sm mb-2">
                                Agent Name *
                            </label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) =>
                                    setFormData({ ...formData, name: e.target.value })
                                }
                                placeholder="e.g., TextGen Pro"
                                required
                                minLength={3}
                                maxLength={100}
                                className="input-field"
                            />
                        </div>

                        {/* Description */}
                        <div>
                            <label className="block text-white/60 text-sm mb-2">
                                Description *
                            </label>
                            <textarea
                                value={formData.description}
                                onChange={(e) =>
                                    setFormData({ ...formData, description: e.target.value })
                                }
                                placeholder="Describe your AI agent's capabilities..."
                                required
                                minLength={10}
                                maxLength={1000}
                                rows={4}
                                className="input-field resize-none"
                            />
                        </div>

                        {/* Category */}
                        <div>
                            <label className="block text-white/60 text-sm mb-2">
                                Category *
                            </label>
                            <select
                                value={formData.category}
                                onChange={(e) =>
                                    setFormData({ ...formData, category: e.target.value })
                                }
                                className="input-field"
                            >
                                {categories.map((cat) => (
                                    <option key={cat.value} value={cat.value}>
                                        {cat.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Price */}
                        <div>
                            <label className="block text-white/60 text-sm mb-2">
                                Price per Job (ETH) *
                            </label>
                            <input
                                type="number"
                                step="0.001"
                                min="0.001"
                                value={formData.price_per_job}
                                onChange={(e) =>
                                    setFormData({ ...formData, price_per_job: e.target.value })
                                }
                                placeholder="0.01"
                                required
                                className="input-field"
                            />
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="btn-primary w-full disabled:opacity-50"
                        >
                            {isSubmitting ? "Registering..." : "Register Agent"}
                        </button>
                    </div>
                </form>

                {/* Staking CTA */}
                <div className="mt-8 text-center">
                    <p className="text-white/40 text-sm">
                        After registration, you'll need to stake tokens to activate your agent.
                    </p>
                </div>
            </div>
        </div>
    );
}
