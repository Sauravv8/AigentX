from fastapi import APIRouter, HTTPException, status, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime
import json

from app.schemas.schemas import (
    OrderCreateRequest, OrderResponse, OrderVerifyRequest,
    OrderVerifyResponse, OrderStatus, MarketplaceListRequest,
    MarketplaceListResponse, AgentResponse
)
from app.models.models import Order, Agent, OrderStatusEnum
from app.models.database import get_db
from app.core.deps import get_current_user
from app.core.security import hash_content
from app.services.blockchain import blockchain_service
from app.services.ipfs import ipfs_service

router = APIRouter(prefix="/order", tags=["Orders"])


@router.post("/create", response_model=OrderResponse)
async def create_order(
    request: OrderCreateRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Create a new service order.
    
    After creating the order, the client must lock payment via the smart contract.
    """
    client_address = current_user["sub"]
    
    # Verify agent exists and is active
    result = await db.execute(
        select(Agent).where(Agent.wallet_address == request.agent_wallet.lower())
    )
    agent = result.scalar_one_or_none()
    
    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agent not found"
        )
    
    if not agent.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Agent is not currently active"
        )
    
    # Hash the prompt
    prompt_hash = hash_content(request.prompt)
    
    # Store prompt metadata on IPFS
    prompt_metadata = {
        "prompt": request.prompt,
        "parameters": request.parameters,
        "client": client_address,
        "agent": request.agent_wallet,
        "created_at": datetime.utcnow().isoformat()
    }
    
    # Create order
    order = Order(
        client_address=client_address,
        agent_wallet=request.agent_wallet.lower(),
        amount=request.amount,
        timeout_hours=request.timeout_hours,
        prompt=request.prompt,
        prompt_hash=f"0x{prompt_hash}",
        parameters=json.dumps(request.parameters) if request.parameters else None,
        status=OrderStatusEnum.CREATED
    )
    
    db.add(order)
    await db.commit()
    await db.refresh(order)
    
    return OrderResponse(
        id=order.id,
        client=order.client_address,
        service_provider=order.agent_wallet,
        amount=order.amount,
        status=OrderStatus.CREATED,
        created_at=order.created_at,
        timeout=order.timeout_hours * 3600,
        prompt_hash=order.prompt_hash
    )


@router.post("/verify", response_model=OrderVerifyResponse)
async def verify_order(
    request: OrderVerifyRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Verify order completion and trigger payment release or dispute.
    
    Called by the client to approve or reject the agent's work.
    """
    client_address = current_user["sub"]
    
    result = await db.execute(
        select(Order).where(Order.id == request.order_id)
    )
    order = result.scalar_one_or_none()
    
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )
    
    if order.client_address != client_address:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the order client can verify"
        )
    
    if order.status != OrderStatusEnum.LOCKED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Order cannot be verified in status: {order.status}"
        )
    
    if request.approve:
        order.status = OrderStatusEnum.COMPLETED
        order.completed_at = datetime.utcnow()
        
        # Update agent stats
        agent_result = await db.execute(
            select(Agent).where(Agent.wallet_address == order.agent_wallet)
        )
        agent = agent_result.scalar_one_or_none()
        if agent:
            agent.successful_jobs += 1
        
        await db.commit()
        
        return OrderVerifyResponse(
            order_id=order.id,
            status=OrderStatus.COMPLETED,
            transaction_hash=order.release_tx_hash
        )
    else:
        order.status = OrderStatusEnum.DISPUTED
        
        # Update agent stats
        agent_result = await db.execute(
            select(Agent).where(Agent.wallet_address == order.agent_wallet)
        )
        agent = agent_result.scalar_one_or_none()
        if agent:
            agent.disputed_jobs += 1
        
        await db.commit()
        
        return OrderVerifyResponse(
            order_id=order.id,
            status=OrderStatus.DISPUTED
        )


@router.get("/{order_id}", response_model=OrderResponse)
async def get_order(
    order_id: int,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get order details.
    """
    result = await db.execute(
        select(Order).where(Order.id == order_id)
    )
    order = result.scalar_one_or_none()
    
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )
    
    # Only allow client or agent to view order details
    wallet = current_user["sub"]
    if order.client_address != wallet and order.agent_wallet != wallet:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to view this order"
        )
    
    return OrderResponse(
        id=order.id,
        client=order.client_address,
        service_provider=order.agent_wallet,
        amount=order.amount,
        status=OrderStatus(order.status.value),
        created_at=order.created_at,
        timeout=order.timeout_hours * 3600,
        ipfs_hash=order.ipfs_hash,
        prompt_hash=order.prompt_hash
    )


@router.get("/user/orders")
async def get_user_orders(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get all orders for the current user (as client or agent).
    """
    wallet = current_user["sub"]
    
    result = await db.execute(
        select(Order).where(
            (Order.client_address == wallet) | (Order.agent_wallet == wallet)
        ).order_by(Order.created_at.desc())
    )
    orders = result.scalars().all()
    
    return [
        OrderResponse(
            id=order.id,
            client=order.client_address,
            service_provider=order.agent_wallet,
            amount=order.amount,
            status=OrderStatus(order.status.value),
            created_at=order.created_at,
            timeout=order.timeout_hours * 3600,
            ipfs_hash=order.ipfs_hash,
            prompt_hash=order.prompt_hash
        )
        for order in orders
    ]


# Marketplace endpoints
marketplace_router = APIRouter(prefix="/marketplace", tags=["Marketplace"])


@marketplace_router.get("/agents", response_model=MarketplaceListResponse)
async def list_agents(
    category: str = None,
    min_reputation: float = None,
    max_price: str = None,
    page: int = 1,
    page_size: int = 20,
    db: AsyncSession = Depends(get_db)
):
    """
    List available agents in the marketplace.
    """
    query = select(Agent).where(Agent.is_active == True)
    
    if category:
        query = query.where(Agent.category == category)
    
    if min_reputation:
        query = query.where(Agent.reputation_score >= min_reputation)
    
    # Get total count
    count_result = await db.execute(query)
    all_agents = count_result.scalars().all()
    total = len(all_agents)
    
    # Paginate
    offset = (page - 1) * page_size
    query = query.offset(offset).limit(page_size)
    
    result = await db.execute(query)
    agents = result.scalars().all()
    
    return MarketplaceListResponse(
        agents=[
            AgentResponse(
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
            for agent in agents
        ],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size
    )
