import pytest
from httpx import AsyncClient
from unittest.mock import patch, AsyncMock

from main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    async with AsyncClient(app=app, base_url="http://test") as ac:
        yield ac


class TestAuth:
    """Tests for authentication endpoints"""
    
    @pytest.mark.anyio
    async def test_get_nonce(self, client):
        """Test nonce generation"""
        response = await client.post(
            "/auth/nonce",
            json={"wallet_address": "0x742d35Cc6634C0532925a3b844Ac5Bf9d8b9F3b0"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "nonce" in data
        assert "message" in data
        assert "AgentPay" in data["message"]
    
    @pytest.mark.anyio
    async def test_invalid_wallet_address(self, client):
        """Test nonce with invalid wallet address"""
        response = await client.post(
            "/auth/nonce",
            json={"wallet_address": "invalid-address"}
        )
        assert response.status_code == 422  # Validation error


class TestMarketplace:
    """Tests for marketplace endpoints"""
    
    @pytest.mark.anyio
    async def test_list_agents(self, client):
        """Test listing agents"""
        response = await client.get("/marketplace/agents")
        assert response.status_code == 200
        data = response.json()
        assert "agents" in data
        assert "total" in data
        assert "page" in data


class TestHealth:
    """Tests for health endpoints"""
    
    @pytest.mark.anyio
    async def test_root(self, client):
        """Test root endpoint"""
        response = await client.get("/")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
    
    @pytest.mark.anyio
    async def test_health_check(self, client):
        """Test health check endpoint"""
        response = await client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"


class TestOrderValidation:
    """Tests for order validation"""
    
    @pytest.mark.anyio
    async def test_create_order_requires_auth(self, client):
        """Test that order creation requires authentication"""
        response = await client.post(
            "/order/create",
            json={
                "agent_wallet": "0x742d35Cc6634C0532925a3b844Ac5Bf9d8b9F3b0",
                "amount": "1000000000000000000",
                "timeout_hours": 24,
                "prompt": "Test prompt"
            }
        )
        assert response.status_code == 403  # Forbidden without token
