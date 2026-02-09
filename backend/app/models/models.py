from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, Text, Enum
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.sql import func
import enum

Base = declarative_base()


class AgentCategoryEnum(str, enum.Enum):
    TEXT_GENERATION = "text_generation"
    IMAGE_GENERATION = "image_generation"
    DATA_ANALYSIS = "data_analysis"
    CODE_GENERATION = "code_generation"
    TRANSLATION = "translation"
    SUMMARIZATION = "summarization"
    OTHER = "other"


class OrderStatusEnum(str, enum.Enum):
    CREATED = "created"
    LOCKED = "locked"
    COMPLETED = "completed"
    REFUNDED = "refunded"
    DISPUTED = "disputed"


class Agent(Base):
    """AI Agent model"""
    __tablename__ = "agents"

    id = Column(String(64), primary_key=True)
    wallet_address = Column(String(42), unique=True, nullable=False, index=True)
    name = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(Enum(AgentCategoryEnum), nullable=False)
    price_per_job = Column(String(78), nullable=False)  # uint256 as string
    metadata_uri = Column(String(256), nullable=True)
    
    # Stats
    reputation_score = Column(Float, default=100.0)
    jobs_completed = Column(Integer, default=0)
    successful_jobs = Column(Integer, default=0)
    disputed_jobs = Column(Integer, default=0)
    slash_count = Column(Integer, default=0)
    total_earnings = Column(String(78), default="0")
    
    # Status
    is_active = Column(Boolean, default=False)
    stake_amount = Column(String(78), default="0")
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class Order(Base):
    """Service order model"""
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, autoincrement=True)
    onchain_id = Column(Integer, unique=True, nullable=True, index=True)
    
    client_address = Column(String(42), nullable=False, index=True)
    agent_wallet = Column(String(42), nullable=False, index=True)
    
    amount = Column(String(78), nullable=False)
    timeout_hours = Column(Integer, nullable=False)
    status = Column(Enum(OrderStatusEnum), default=OrderStatusEnum.CREATED)
    
    # Content
    prompt = Column(Text, nullable=False)
    prompt_hash = Column(String(66), nullable=False)
    parameters = Column(Text, nullable=True)  # JSON string
    
    # Result
    ipfs_hash = Column(String(256), nullable=True)
    output_hash = Column(String(66), nullable=True)
    execution_hash = Column(String(66), nullable=True)
    
    # Transactions
    lock_tx_hash = Column(String(66), nullable=True)
    release_tx_hash = Column(String(66), nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    locked_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)


class JobQueue(Base):
    """Job queue for agent execution"""
    __tablename__ = "job_queue"

    id = Column(Integer, primary_key=True, autoincrement=True)
    order_id = Column(Integer, nullable=False, index=True)
    agent_wallet = Column(String(42), nullable=False, index=True)
    
    status = Column(String(20), default="pending")  # pending, processing, completed, failed
    
    # Job metadata
    prompt = Column(Text, nullable=False)
    parameters = Column(Text, nullable=True)
    
    # Result
    result = Column(Text, nullable=True)
    ipfs_hash = Column(String(256), nullable=True)
    error = Column(Text, nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
