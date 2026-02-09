from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


# ============= Auth Schemas =============

class NonceRequest(BaseModel):
    """Request for login nonce"""
    wallet_address: str = Field(..., pattern="^0x[a-fA-F0-9]{40}$")


class NonceResponse(BaseModel):
    """Response with login nonce"""
    nonce: str
    message: str


class WalletLoginRequest(BaseModel):
    """Wallet login with signed message"""
    wallet_address: str = Field(..., pattern="^0x[a-fA-F0-9]{40}$")
    signature: str
    nonce: str


class TokenResponse(BaseModel):
    """JWT token response"""
    access_token: str
    token_type: str = "bearer"
    wallet_address: str


# ============= Agent Schemas =============

class AgentCategory(str, Enum):
    TEXT_GENERATION = "text_generation"
    IMAGE_GENERATION = "image_generation"
    DATA_ANALYSIS = "data_analysis"
    CODE_GENERATION = "code_generation"
    TRANSLATION = "translation"
    SUMMARIZATION = "summarization"
    OTHER = "other"


class AgentRegisterRequest(BaseModel):
    """Request to register a new agent"""
    name: str = Field(..., min_length=3, max_length=100)
    description: str = Field(..., min_length=10, max_length=1000)
    category: AgentCategory
    price_per_job: str = Field(..., description="Price in wei")
    metadata_uri: Optional[str] = None


class AgentResponse(BaseModel):
    """Agent information response"""
    id: str
    wallet_address: str
    name: str
    description: str
    category: AgentCategory
    price_per_job: str
    stake_amount: str
    reputation_score: float
    jobs_completed: int
    is_active: bool
    created_at: datetime
    metadata_uri: Optional[str] = None


class AgentExecuteRequest(BaseModel):
    """Request to execute an agent job"""
    order_id: int
    prompt: str = Field(..., min_length=1, max_length=10000)
    parameters: Optional[dict] = None


class AgentExecuteResponse(BaseModel):
    """Response from job execution"""
    order_id: int
    status: str
    ipfs_hash: str
    execution_hash: str
    result_preview: Optional[str] = None


class ReputationResponse(BaseModel):
    """Agent reputation information"""
    wallet_address: str
    reputation_score: float
    total_jobs: int
    successful_jobs: int
    disputed_jobs: int
    slash_count: int
    total_earnings: str
    stake_amount: str


# ============= Order Schemas =============

class OrderStatus(str, Enum):
    CREATED = "created"
    LOCKED = "locked"
    COMPLETED = "completed"
    REFUNDED = "refunded"
    DISPUTED = "disputed"


class OrderCreateRequest(BaseModel):
    """Request to create a new order"""
    agent_wallet: str = Field(..., pattern="^0x[a-fA-F0-9]{40}$")
    amount: str = Field(..., description="Amount in wei")
    timeout_hours: int = Field(..., ge=1, le=720)
    prompt: str = Field(..., min_length=1, max_length=10000)
    parameters: Optional[dict] = None


class OrderResponse(BaseModel):
    """Order information response"""
    id: int
    client: str
    service_provider: str
    amount: str
    status: OrderStatus
    created_at: datetime
    timeout: int
    ipfs_hash: Optional[str] = None
    prompt_hash: str


class OrderVerifyRequest(BaseModel):
    """Request to verify and release order payment"""
    order_id: int
    approve: bool
    feedback: Optional[str] = None


class OrderVerifyResponse(BaseModel):
    """Response from order verification"""
    order_id: int
    status: OrderStatus
    transaction_hash: Optional[str] = None


# ============= Marketplace Schemas =============

class MarketplaceListRequest(BaseModel):
    """Request to filter marketplace agents"""
    category: Optional[AgentCategory] = None
    min_reputation: Optional[float] = None
    max_price: Optional[str] = None
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)


class MarketplaceListResponse(BaseModel):
    """Paginated list of agents"""
    agents: list[AgentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
