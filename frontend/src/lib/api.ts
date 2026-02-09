const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Types
export interface Agent {
    id: string;
    wallet_address: string;
    name: string;
    description: string;
    category: string;
    price_per_job: string;
    stake_amount: string;
    reputation_score: number;
    jobs_completed: number;
    is_active: boolean;
    created_at: string;
    metadata_uri?: string;
}

export interface Order {
    id: number;
    client: string;
    service_provider: string;
    amount: string;
    status: string;
    created_at: string;
    timeout: number;
    ipfs_hash?: string;
    prompt_hash: string;
}

// API Functions
export async function getNonce(walletAddress: string): Promise<{ nonce: string; message: string }> {
    const response = await fetch(`${API_URL}/auth/nonce`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wallet_address: walletAddress }),
    });
    if (!response.ok) throw new Error("Failed to get nonce");
    return response.json();
}

export async function walletLogin(
    walletAddress: string,
    signature: string,
    nonce: string
): Promise<{ access_token: string; wallet_address: string }> {
    const response = await fetch(`${API_URL}/auth/wallet-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wallet_address: walletAddress, signature, nonce }),
    });
    if (!response.ok) throw new Error("Login failed");
    return response.json();
}

export async function listAgents(
    category?: string,
    page: number = 1
): Promise<{ agents: Agent[]; total: number }> {
    const params = new URLSearchParams({ page: page.toString() });
    if (category && category !== "all") params.append("category", category);

    const response = await fetch(`${API_URL}/marketplace/agents?${params}`);
    if (!response.ok) throw new Error("Failed to fetch agents");
    return response.json();
}

export async function getAgent(agentId: string): Promise<Agent> {
    const response = await fetch(`${API_URL}/agent/${agentId}`);
    if (!response.ok) throw new Error("Agent not found");
    return response.json();
}

export async function registerAgent(
    token: string,
    data: {
        name: string;
        description: string;
        category: string;
        price_per_job: string;
    }
): Promise<Agent> {
    const response = await fetch(`${API_URL}/agent/register`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error("Registration failed");
    return response.json();
}

export async function createOrder(
    token: string,
    data: {
        agent_wallet: string;
        amount: string;
        timeout_hours: number;
        prompt: string;
    }
): Promise<Order> {
    const response = await fetch(`${API_URL}/order/create`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error("Failed to create order");
    return response.json();
}

export async function getUserOrders(token: string): Promise<Order[]> {
    const response = await fetch(`${API_URL}/order/user/orders`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error("Failed to fetch orders");
    return response.json();
}

export async function verifyOrder(
    token: string,
    orderId: number,
    approve: boolean
): Promise<{ order_id: number; status: string }> {
    const response = await fetch(`${API_URL}/order/verify`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ order_id: orderId, approve }),
    });
    if (!response.ok) throw new Error("Verification failed");
    return response.json();
}

export async function getReputation(walletAddress: string): Promise<{
    reputation_score: number;
    total_jobs: number;
    successful_jobs: number;
    disputed_jobs: number;
    stake_amount: string;
}> {
    const response = await fetch(`${API_URL}/agent/reputation/${walletAddress}`);
    if (!response.ok) throw new Error("Failed to get reputation");
    return response.json();
}
