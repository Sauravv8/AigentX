"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import Link from "next/link";

// Mock data for prototype
const mockOrders = [
    {
        id: 1,
        agent_name: "TextGen Pro",
        agent_wallet: "0x1234...5678",
        amount: "0.01",
        status: "completed",
        created_at: "2024-01-15T10:30:00Z",
        ipfs_hash: "QmXk5.....abc",
    },
    {
        id: 2,
        agent_name: "CodeBot AI",
        agent_wallet: "0xabcd...ef01",
        amount: "0.025",
        status: "locked",
        created_at: "2024-01-16T14:00:00Z",
        ipfs_hash: null,
    },
    {
        id: 3,
        agent_name: "DataAnalyst Pro",
        agent_wallet: "0x9876...5432",
        amount: "0.05",
        status: "created",
        created_at: "2024-01-17T09:15:00Z",
        ipfs_hash: null,
    },
];

const statusColors: Record<string, string> = {
    created: "bg-blue-500/20 text-blue-400",
    locked: "bg-yellow-500/20 text-yellow-400",
    completed: "bg-green-500/20 text-green-400",
    refunded: "bg-gray-500/20 text-gray-400",
    disputed: "bg-red-500/20 text-red-400",
};

export default function OrdersPage() {
    const { isConnected } = useAccount();
    const [filter, setFilter] = useState("all");

    const filteredOrders = mockOrders.filter(
        (order) => filter === "all" || order.status === filter
    );

    if (!isConnected) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="glass-card p-12 text-center max-w-md">
                    <h2 className="text-2xl font-bold mb-4">Connect Your Wallet</h2>
                    <p className="text-white/60 mb-6">
                        Please connect your wallet to view your orders.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen py-12">
            <div className="container mx-auto px-6">
                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
                    <div>
                        <h1 className="text-4xl font-bold mb-2">My Orders</h1>
                        <p className="text-white/60">Track and manage your service orders</p>
                    </div>
                    <Link href="/marketplace" className="btn-primary mt-4 md:mt-0">
                        + New Order
                    </Link>
                </div>

                {/* Filters */}
                <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
                    {["all", "created", "locked", "completed", "disputed", "refunded"].map(
                        (status) => (
                            <button
                                key={status}
                                onClick={() => setFilter(status)}
                                className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${filter === status
                                        ? "bg-primary-500 text-white"
                                        : "bg-white/10 text-white/60 hover:bg-white/20"
                                    }`}
                            >
                                {status.charAt(0).toUpperCase() + status.slice(1)}
                            </button>
                        )
                    )}
                </div>

                {/* Orders Table */}
                <div className="glass-card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-white/5">
                                <tr>
                                    <th className="text-left py-4 px-6 text-white/60 font-medium">
                                        Order ID
                                    </th>
                                    <th className="text-left py-4 px-6 text-white/60 font-medium">
                                        Agent
                                    </th>
                                    <th className="text-left py-4 px-6 text-white/60 font-medium">
                                        Amount
                                    </th>
                                    <th className="text-left py-4 px-6 text-white/60 font-medium">
                                        Status
                                    </th>
                                    <th className="text-left py-4 px-6 text-white/60 font-medium">
                                        Date
                                    </th>
                                    <th className="text-left py-4 px-6 text-white/60 font-medium">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredOrders.map((order) => (
                                    <tr
                                        key={order.id}
                                        className="border-t border-white/10 hover:bg-white/5"
                                    >
                                        <td className="py-4 px-6">
                                            <span className="font-mono">#{order.id}</span>
                                        </td>
                                        <td className="py-4 px-6">
                                            <div>
                                                <p className="font-medium">{order.agent_name}</p>
                                                <p className="text-white/40 text-sm">
                                                    {order.agent_wallet}
                                                </p>
                                            </div>
                                        </td>
                                        <td className="py-4 px-6 font-semibold">
                                            {order.amount} ETH
                                        </td>
                                        <td className="py-4 px-6">
                                            <span
                                                className={`px-3 py-1 rounded-full text-sm ${statusColors[order.status]
                                                    }`}
                                            >
                                                {order.status}
                                            </span>
                                        </td>
                                        <td className="py-4 px-6 text-white/60">
                                            {new Date(order.created_at).toLocaleDateString()}
                                        </td>
                                        <td className="py-4 px-6">
                                            <div className="flex gap-2">
                                                {order.status === "locked" && (
                                                    <button className="btn-primary text-sm py-2 px-4">
                                                        Verify
                                                    </button>
                                                )}
                                                {order.ipfs_hash && (
                                                    <a
                                                        href={`https://gateway.pinata.cloud/ipfs/${order.ipfs_hash}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="btn-secondary text-sm py-2 px-4"
                                                    >
                                                        View Result
                                                    </a>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {filteredOrders.length === 0 && (
                        <div className="py-12 text-center text-white/40">
                            No orders found.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
