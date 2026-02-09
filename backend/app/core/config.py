from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """Application settings loaded from environment variables"""
    
    # App
    app_name: str = "AgentPay API"
    debug: bool = False
    
    # Security
    jwt_secret: str = "change-this-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expiry_hours: int = 24
    
    # Database
    database_url: str = "sqlite+aiosqlite:///./agentpay.db"
    
    # Blockchain
    rpc_url: str = "https://sepolia.base.org"
    chain_id: int = 84532
    token_contract_address: str = ""
    escrow_contract_address: str = ""
    staking_contract_address: str = ""
    
    # IPFS (Pinata)
    pinata_api_key: str = ""
    pinata_secret_key: str = ""
    pinata_jwt: str = ""
    
    # Redis
    redis_url: str = "redis://localhost:6379"
    
    # Rate Limiting
    rate_limit_per_minute: int = 60
    
    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance"""
    return Settings()
