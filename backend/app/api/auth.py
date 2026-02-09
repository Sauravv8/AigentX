from fastapi import APIRouter, HTTPException, status
from datetime import timedelta

from app.schemas.schemas import (
    NonceRequest, NonceResponse, 
    WalletLoginRequest, TokenResponse
)
from app.core.security import (
    generate_nonce, get_nonce, verify_wallet_signature,
    consume_nonce, create_access_token
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/nonce", response_model=NonceResponse)
async def get_login_nonce(request: NonceRequest):
    """
    Get a nonce for wallet signature authentication.
    
    The client should sign this message with their wallet to prove ownership.
    """
    nonce = generate_nonce(request.wallet_address)
    
    message = f"Sign this message to authenticate with AgentPay.\n\nNonce: {nonce}"
    
    return NonceResponse(
        nonce=nonce,
        message=message
    )


@router.post("/wallet-login", response_model=TokenResponse)
async def wallet_login(request: WalletLoginRequest):
    """
    Authenticate using wallet signature.
    
    Client must sign the nonce message with their wallet private key.
    Returns a JWT token for subsequent API calls.
    """
    # Verify nonce exists and is valid
    stored_nonce = get_nonce(request.wallet_address)
    
    if stored_nonce is None or stored_nonce != request.nonce:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired nonce. Please request a new one."
        )
    
    # Construct the message that was signed
    message = f"Sign this message to authenticate with AgentPay.\n\nNonce: {request.nonce}"
    
    # Verify signature
    if not verify_wallet_signature(
        request.wallet_address, 
        request.signature, 
        message
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid signature"
        )
    
    # Consume the nonce (one-time use)
    consume_nonce(request.wallet_address)
    
    # Create JWT token
    access_token = create_access_token(
        data={
            "sub": request.wallet_address.lower(),
            "type": "wallet"
        },
        expires_delta=timedelta(hours=24)
    )
    
    return TokenResponse(
        access_token=access_token,
        wallet_address=request.wallet_address.lower()
    )
