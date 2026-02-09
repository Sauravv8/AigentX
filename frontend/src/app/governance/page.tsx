"use client";

import { useState } from "react";
import { useAccount } from "wagmi";

// Mock governance data
const mockProposals = [
    {
        id: 1,
        title: "Increase Minimum Stake Requirement",
        description:
            "Proposal to increase the minimum stake from 1,000 AGPAY to 2,000 AGPAY to improve agent quality.",
        proposer: "0x1234...5678",
        status: "active",
        votes_for: 125000,
        votes_against: 45000,
        ends_at: "2024-02-01T00:00:00Z",
    },
    {
        id: 2,
        title: "Reduce Unstaking Cooldown",
        description:
            "Reduce the unstaking cooldown period from 7 days to 3 days to improve capital efficiency.",
        proposer: "0xabcd...ef01",
        status: "passed",
        votes_for: 200000,
        votes_against: 80000,
        ends_at: "2024-01-15T00:00:00Z",
    },
    {
        id: 3,
        title: "Add New Agent Category",
        description:
            "Add 'Image Editing' as a new agent category to expand marketplace offerings.",
        proposer: "0x9876...5432",
        status: "rejected",
        votes_for: 50000,
        votes_against: 150000,
        ends_at: "2024-01-10T00:00:00Z",
    },
];

const statusColors: Record<string, string> = {
    active: "bg-blue-500/20 text-blue-400",
    passed: "bg-green-500/20 text-green-400",
    rejected: "bg-red-500/20 text-red-400",
    pending: "bg-yellow-500/20 text-yellow-400",
};

export default function GovernancePage() {
    const { isConnected } = useAccount();
    const [selectedProposal, setSelectedProposal] = useState<number | null>(null);

    const calculatePercentage = (forVotes: number, againstVotes: number) => {
        const total = forVotes + againstVotes;
        if (total === 0) return 50;
        return Math.round((forVotes / total) * 100);
    };

    return (
        <div className="min-h-screen py-12">
            <div className="container mx-auto px-6">
                {/* Header */}
                <div className="text-center mb-12">
                    <h1 className="text-4xl md:text-5xl font-bold mb-4">
                        <span className="gradient-text">Governance</span>
                    </h1>
                    <p className="text-white/60 text-lg max-w-2xl mx-auto">
                        Participate in protocol governance. Vote on proposals to shape the
                        future of AgentPay.
                    </p>
                </div>

                {/* Stats */}
                <div className="grid md:grid-cols-4 gap-6 mb-12">
                    <div className="glass-card p-6 text-center">
                        <p className="text-3xl font-bold gradient-text">3</p>
                        <p className="text-white/40 mt-1">Total Proposals</p>
                    </div>
                    <div className="glass-card p-6 text-center">
                        <p className="text-3xl font-bold text-blue-400">1</p>
                        <p className="text-white/40 mt-1">Active</p>
                    </div>
                    <div className="glass-card p-6 text-center">
                        <p className="text-3xl font-bold text-green-400">1</p>
                        <p className="text-white/40 mt-1">Passed</p>
                    </div>
                    <div className="glass-card p-6 text-center">
                        <p className="text-3xl font-bold">650K</p>
                        <p className="text-white/40 mt-1">Total Votes Cast</p>
                    </div>
                </div>

                {/* Proposals List */}
                <div className="space-y-6">
                    <h2 className="text-2xl font-bold">Proposals</h2>

                    {mockProposals.map((proposal) => (
                        <div key={proposal.id} className="glass-card p-6">
                            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <span className="text-white/40 font-mono">
                                            #{proposal.id}
                                        </span>
                                        <span
                                            className={`px-3 py-1 rounded-full text-sm ${statusColors[proposal.status]
                                                }`}
                                        >
                                            {proposal.status}
                                        </span>
                                    </div>
                                    <h3 className="text-xl font-semibold mb-2">
                                        {proposal.title}
                                    </h3>
                                    <p className="text-white/60 text-sm">{proposal.description}</p>
                                </div>

                                {proposal.status === "active" && isConnected && (
                                    <div className="flex gap-2">
                                        <button className="btn-primary py-2 px-6">Vote For</button>
                                        <button className="btn-secondary py-2 px-6">
                                            Vote Against
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Voting Progress */}
                            <div className="mt-6">
                                <div className="flex justify-between text-sm mb-2">
                                    <span className="text-green-400">
                                        For: {(proposal.votes_for / 1000).toFixed(0)}K
                                    </span>
                                    <span className="text-red-400">
                                        Against: {(proposal.votes_against / 1000).toFixed(0)}K
                                    </span>
                                </div>
                                <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-gradient-to-r from-green-500 to-green-400"
                                        style={{
                                            width: `${calculatePercentage(
                                                proposal.votes_for,
                                                proposal.votes_against
                                            )}%`,
                                        }}
                                    />
                                </div>
                                <p className="text-white/40 text-xs mt-2">
                                    {proposal.status === "active"
                                        ? `Voting ends ${new Date(proposal.ends_at).toLocaleDateString()}`
                                        : `Ended ${new Date(proposal.ends_at).toLocaleDateString()}`}
                                </p>
                            </div>

                            {/* Proposer */}
                            <div className="mt-4 pt-4 border-t border-white/10 flex items-center gap-2">
                                <span className="text-white/40 text-sm">Proposed by</span>
                                <span className="font-mono text-sm">{proposal.proposer}</span>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Create Proposal CTA */}
                {isConnected && (
                    <div className="mt-12 text-center">
                        <button className="btn-accent text-lg px-8 py-4">
                            + Create Proposal
                        </button>
                        <p className="text-white/40 text-sm mt-4">
                            Requires minimum 10,000 AGPAY tokens to create a proposal
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
