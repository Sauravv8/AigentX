import json
from typing import Optional
from web3 import Web3
from web3.middleware import geth_poa_middleware
from eth_account import Account

from app.core.config import get_settings

settings = get_settings()

# Contract ABIs (simplified - add full ABIs in production)
TOKEN_ABI = json.loads('''[
    {"inputs":[{"name":"account","type":"address"}],"name":"balanceOf","outputs":[{"name":"","type":"uint256"}],"stateMutability":"view","type":"function"},
    {"inputs":[{"name":"spender","type":"address"},{"name":"amount","type":"uint256"}],"name":"approve","outputs":[{"name":"","type":"bool"}],"stateMutability":"nonpayable","type":"function"},
    {"inputs":[{"name":"owner","type":"address"},{"name":"spender","type":"address"}],"name":"allowance","outputs":[{"name":"","type":"uint256"}],"stateMutability":"view","type":"function"}
]''')

ESCROW_ABI = json.loads('''[
    {"inputs":[{"name":"serviceProvider","type":"address"},{"name":"amount","type":"uint256"},{"name":"timeout","type":"uint256"}],"name":"createOrder","outputs":[{"name":"","type":"uint256"}],"stateMutability":"nonpayable","type":"function"},
    {"inputs":[{"name":"orderId","type":"uint256"}],"name":"lockPayment","outputs":[],"stateMutability":"nonpayable","type":"function"},
    {"inputs":[{"name":"orderId","type":"uint256"},{"name":"ipfsHash","type":"string"}],"name":"releasePayment","outputs":[],"stateMutability":"nonpayable","type":"function"},
    {"inputs":[{"name":"orderId","type":"uint256"}],"name":"refundPayment","outputs":[],"stateMutability":"nonpayable","type":"function"},
    {"inputs":[{"name":"orderId","type":"uint256"}],"name":"getOrder","outputs":[{"components":[{"name":"client","type":"address"},{"name":"serviceProvider","type":"address"},{"name":"amount","type":"uint256"},{"name":"createdAt","type":"uint256"},{"name":"timeout","type":"uint256"},{"name":"status","type":"uint8"},{"name":"ipfsHash","type":"string"}],"name":"","type":"tuple"}],"stateMutability":"view","type":"function"},
    {"inputs":[],"name":"orderCount","outputs":[{"name":"","type":"uint256"}],"stateMutability":"view","type":"function"}
]''')

STAKING_ABI = json.loads('''[
    {"inputs":[{"name":"agent","type":"address"}],"name":"isEligible","outputs":[{"name":"","type":"bool"}],"stateMutability":"view","type":"function"},
    {"inputs":[{"name":"agent","type":"address"}],"name":"getStakeInfo","outputs":[{"components":[{"name":"amount","type":"uint256"},{"name":"stakedAt","type":"uint256"},{"name":"unstakeRequestedAt","type":"uint256"},{"name":"rewardsEarned","type":"uint256"},{"name":"slashCount","type":"uint256"},{"name":"isActive","type":"bool"}],"name":"","type":"tuple"}],"stateMutability":"view","type":"function"},
    {"inputs":[],"name":"minimumStake","outputs":[{"name":"","type":"uint256"}],"stateMutability":"view","type":"function"}
]''')


class BlockchainService:
    """Web3 blockchain interaction service"""
    
    def __init__(self):
        self.w3 = Web3(Web3.HTTPProvider(settings.rpc_url))
        self.w3.middleware_onion.inject(geth_poa_middleware, layer=0)
        
        self._token = None
        self._escrow = None
        self._staking = None
    
    @property
    def token(self):
        """Get token contract instance"""
        if self._token is None and settings.token_contract_address:
            self._token = self.w3.eth.contract(
                address=Web3.to_checksum_address(settings.token_contract_address),
                abi=TOKEN_ABI
            )
        return self._token
    
    @property
    def escrow(self):
        """Get escrow contract instance"""
        if self._escrow is None and settings.escrow_contract_address:
            self._escrow = self.w3.eth.contract(
                address=Web3.to_checksum_address(settings.escrow_contract_address),
                abi=ESCROW_ABI
            )
        return self._escrow
    
    @property
    def staking(self):
        """Get staking contract instance"""
        if self._staking is None and settings.staking_contract_address:
            self._staking = self.w3.eth.contract(
                address=Web3.to_checksum_address(settings.staking_contract_address),
                abi=STAKING_ABI
            )
        return self._staking
    
    async def get_token_balance(self, address: str) -> int:
        """Get token balance for address"""
        if not self.token:
            return 0
        
        checksum_address = Web3.to_checksum_address(address)
        return self.token.functions.balanceOf(checksum_address).call()
    
    async def is_agent_eligible(self, address: str) -> bool:
        """Check if agent has sufficient stake"""
        if not self.staking:
            return True  # Allow if staking not configured
        
        checksum_address = Web3.to_checksum_address(address)
        return self.staking.functions.isEligible(checksum_address).call()
    
    async def get_stake_info(self, address: str) -> Optional[dict]:
        """Get staking info for agent"""
        if not self.staking:
            return None
        
        checksum_address = Web3.to_checksum_address(address)
        info = self.staking.functions.getStakeInfo(checksum_address).call()
        
        return {
            "amount": str(info[0]),
            "staked_at": info[1],
            "unstake_requested_at": info[2],
            "rewards_earned": str(info[3]),
            "slash_count": info[4],
            "is_active": info[5]
        }
    
    async def get_order_from_chain(self, order_id: int) -> Optional[dict]:
        """Get order details from escrow contract"""
        if not self.escrow:
            return None
        
        try:
            order = self.escrow.functions.getOrder(order_id).call()
            return {
                "client": order[0],
                "service_provider": order[1],
                "amount": str(order[2]),
                "created_at": order[3],
                "timeout": order[4],
                "status": order[5],
                "ipfs_hash": order[6]
            }
        except Exception:
            return None
    
    async def get_minimum_stake(self) -> int:
        """Get minimum stake requirement"""
        if not self.staking:
            return 0
        return self.staking.functions.minimumStake().call()


# Singleton instance
blockchain_service = BlockchainService()
