from datetime import datetime, timedelta
from typing import Optional
import secrets
import hashlib

from jose import jwt, JWTError
from eth_account.messages import encode_defunct
from web3 import Web3

from app.core.config import get_settings

settings = get_settings()

# Store nonces for wallet login (in production, use Redis)
_nonces: dict[str, tuple[str, datetime]] = {}


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Create JWT access token"""
    to_encode = data.copy()
    
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(hours=settings.jwt_expiry_hours)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(
        to_encode, 
        settings.jwt_secret, 
        algorithm=settings.jwt_algorithm
    )
    return encoded_jwt


def verify_token(token: str) -> Optional[dict]:
    """Verify and decode JWT token"""
    try:
        payload = jwt.decode(
            token, 
            settings.jwt_secret, 
            algorithms=[settings.jwt_algorithm]
        )
        return payload
    except JWTError:
        return None


def generate_nonce(wallet_address: str) -> str:
    """Generate a unique nonce for wallet login"""
    wallet_lower = wallet_address.lower()
    nonce = secrets.token_hex(32)
    expiry = datetime.utcnow() + timedelta(minutes=5)
    _nonces[wallet_lower] = (nonce, expiry)
    return nonce


def get_nonce(wallet_address: str) -> Optional[str]:
    """Get existing nonce for wallet address"""
    wallet_lower = wallet_address.lower()
    if wallet_lower in _nonces:
        nonce, expiry = _nonces[wallet_lower]
        if datetime.utcnow() < expiry:
            return nonce
        del _nonces[wallet_lower]
    return None


def verify_wallet_signature(
    wallet_address: str, 
    signature: str, 
    message: str
) -> bool:
    """Verify that the signature matches the wallet address"""
    try:
        w3 = Web3()
        message_hash = encode_defunct(text=message)
        recovered_address = w3.eth.account.recover_message(
            message_hash, 
            signature=signature
        )
        return recovered_address.lower() == wallet_address.lower()
    except Exception:
        return False


def consume_nonce(wallet_address: str) -> bool:
    """Remove nonce after successful verification"""
    wallet_lower = wallet_address.lower()
    if wallet_lower in _nonces:
        del _nonces[wallet_lower]
        return True
    return False


def hash_content(content: str) -> str:
    """Create SHA256 hash of content"""
    return hashlib.sha256(content.encode()).hexdigest()
