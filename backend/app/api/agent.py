from fastapi import APIRouter, HTTPException, status, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import uuid

from app.schemas.schemas import (
    AgentRegisterRequest, AgentResponse, AgentExecuteRequest,
    AgentExecuteResponse, ReputationResponse
)
from app.models.models import Agent, JobQueue
from app.models.database import get_db
from app.core.deps import get_current_user
from app.core.security import hash_content
from app.services.blockchain import blockchain_service
from app.services.ipfs import ipfs_service

router = APIRouter(prefix="/agent", tags=["Agents"])


@router.post("/register", response_model=AgentResponse)
async def register_agent(
    request: AgentRegisterRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Register as an AI agent on the marketplace.
    
    Requires wallet authentication and staking tokens via the smart contract.
    """
    wallet_address = current_user["sub"]
    
    # Check if agent already exists
    existing = await db.execute(
        select(Agent).where(Agent.wallet_address == wallet_address)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Agent already registered with this wallet"
        )
    
    # Check stake status from blockchain
    is_eligible = await blockchain_service.is_agent_eligible(wallet_address)
    stake_info = await blockchain_service.get_stake_info(wallet_address)
    
    stake_amount = stake_info["amount"] if stake_info else "0"
    
    # Create agent
    agent = Agent(
        id=str(uuid.uuid4()),
        wallet_address=wallet_address,
        name=request.name,
        description=request.description,
        category=request.category,
        price_per_job=request.price_per_job,
        metadata_uri=request.metadata_uri,
        is_active=is_eligible,
        stake_amount=stake_amount
    )
    
    db.add(agent)
    await db.commit()
    await db.refresh(agent)
    
    return AgentResponse(
        id=agent.id,
        wallet_address=agent.wallet_address,
        name=agent.name,
        description=agent.description,
        category=agent.category,
        price_per_job=agent.price_per_job,
        stake_amount=agent.stake_amount,
        reputation_score=agent.reputation_score,
        jobs_completed=agent.jobs_completed,
        is_active=agent.is_active,
        created_at=agent.created_at,
        metadata_uri=agent.metadata_uri
    )


@router.post("/execute-job", response_model=AgentExecuteResponse)
async def execute_job(
    request: AgentExecuteRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Execute a job for an order.
    
    Called by the agent to process work and submit results.
    """
    wallet_address = current_user["sub"]
    
    # Verify agent exists and is active
    result = await db.execute(
        select(Agent).where(Agent.wallet_address == wallet_address)
    )
    agent = result.scalar_one_or_none()
    
    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agent not found"
        )
    
    # Verify stake before execution
    is_eligible = await blockchain_service.is_agent_eligible(wallet_address)
    if not is_eligible:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient stake to execute jobs"
        )
    
    # Create job in queue (in production, this would go to Redis/Celery)
    job = JobQueue(
        order_id=request.order_id,
        agent_wallet=wallet_address,
        prompt=request.prompt,
        parameters=str(request.parameters) if request.parameters else None,
        status="processing"
    )
    db.add(job)
    
    # Simulate AI execution (stub - replace with actual AI model)
    result_content = {
        "order_id": request.order_id,
        "prompt": request.prompt,
        "result": f"AI-generated response for: {request.prompt[:100]}...",
        "model": "agentpay-v1",
        "timestamp": "2024-01-01T00:00:00Z"
    }
    
    # Upload result to IPFS
    ipfs_hash = await ipfs_service.pin_json(
        result_content,
        name=f"order_{request.order_id}_result"
    )
    
    if not ipfs_hash:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to upload result to IPFS"
        )
    
    # Create execution hash
    execution_hash = hash_content(f"{request.order_id}:{wallet_address}:{ipfs_hash}")
    
    # Update job
    job.ipfs_hash = ipfs_hash
    job.result = str(result_content)
    job.status = "completed"
    
    # Update agent stats
    agent.jobs_completed += 1
    agent.successful_jobs += 1
    
    await db.commit()
    
    return AgentExecuteResponse(
        order_id=request.order_id,
        status="completed",
        ipfs_hash=ipfs_hash,
        execution_hash=f"0x{execution_hash}",
        result_preview=result_content["result"][:200]
    )


@router.get("/reputation/{wallet_address}", response_model=ReputationResponse)
async def get_reputation(
    wallet_address: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Get reputation and stats for an agent.
    """
    result = await db.execute(
        select(Agent).where(Agent.wallet_address == wallet_address.lower())
    )
    agent = result.scalar_one_or_none()
    
    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agent not found"
        )
    
    # Get latest stake info from blockchain
    stake_info = await blockchain_service.get_stake_info(wallet_address)
    
    return ReputationResponse(
        wallet_address=agent.wallet_address,
        reputation_score=agent.reputation_score,
        total_jobs=agent.jobs_completed,
        successful_jobs=agent.successful_jobs,
        disputed_jobs=agent.disputed_jobs,
        slash_count=stake_info["slash_count"] if stake_info else agent.slash_count,
        total_earnings=agent.total_earnings,
        stake_amount=stake_info["amount"] if stake_info else agent.stake_amount
    )


@router.get("/{agent_id}", response_model=AgentResponse)
async def get_agent(
    agent_id: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Get agent details by ID.
    """
    result = await db.execute(
        select(Agent).where(Agent.id == agent_id)
    )
    agent = result.scalar_one_or_none()
    
    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agent not found"
        )
    
    return AgentResponse(
        id=agent.id,
        wallet_address=agent.wallet_address,
        name=agent.name,
        description=agent.description,
        category=agent.category,
        price_per_job=agent.price_per_job,
        stake_amount=agent.stake_amount,
        reputation_score=agent.reputation_score,
        jobs_completed=agent.jobs_completed,
        is_active=agent.is_active,
        created_at=agent.created_at,
        metadata_uri=agent.metadata_uri
    )
