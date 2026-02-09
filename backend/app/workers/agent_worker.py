from datetime import datetime
from typing import Optional
import json

from app.services.blockchain import blockchain_service
from app.services.ipfs import ipfs_service
from app.core.security import hash_content


class AgentWorker:
    """
    Worker for processing agent jobs.
    
    In production, this would be a Celery task connected to Redis.
    For the prototype, it's a simple async executor.
    """
    
    async def process_job(
        self,
        order_id: int,
        agent_wallet: str,
        prompt: str,
        parameters: Optional[dict] = None
    ) -> dict:
        """
        Process a single job for an agent.
        
        Flow:
        1. Verify agent stake
        2. Execute AI model (stub)
        3. Upload result to IPFS
        4. Record execution hash
        
        Returns:
            Job result with IPFS hash and execution hash
        """
        # Step 1: Verify stake
        is_eligible = await blockchain_service.is_agent_eligible(agent_wallet)
        if not is_eligible:
            return {
                "status": "failed",
                "error": "Agent not eligible - insufficient stake"
            }
        
        # Step 2: Execute AI model (stub - replace with actual implementation)
        ai_result = await self._execute_ai_model(prompt, parameters)
        
        # Step 3: Upload to IPFS
        result_data = {
            "order_id": order_id,
            "agent": agent_wallet,
            "prompt_hash": hash_content(prompt),
            "result": ai_result,
            "output_hash": hash_content(json.dumps(ai_result)),
            "model_version": "agentpay-v1",
            "timestamp": datetime.utcnow().isoformat()
        }
        
        ipfs_hash = await ipfs_service.pin_json(
            result_data,
            name=f"agentpay_order_{order_id}"
        )
        
        if not ipfs_hash:
            return {
                "status": "failed",
                "error": "Failed to upload result to IPFS"
            }
        
        # Step 4: Create execution hash
        execution_hash = hash_content(
            f"{order_id}:{agent_wallet}:{ipfs_hash}:{datetime.utcnow().isoformat()}"
        )
        
        return {
            "status": "completed",
            "order_id": order_id,
            "ipfs_hash": ipfs_hash,
            "execution_hash": f"0x{execution_hash}",
            "output_hash": f"0x{result_data['output_hash']}",
            "result_preview": str(ai_result)[:500]
        }
    
    async def _execute_ai_model(
        self,
        prompt: str,
        parameters: Optional[dict] = None
    ) -> dict:
        """
        Execute AI model on prompt.
        
        STUB: Replace with actual AI model integration.
        This could be:
        - OpenAI API
        - Local LLM
        - Custom model endpoint
        """
        # Stub response
        return {
            "type": "text_generation",
            "content": f"AI-processed response for: {prompt[:100]}...",
            "tokens_used": len(prompt.split()),
            "model": "stub-model-v1",
            "confidence": 0.95
        }
    
    async def verify_stake(self, agent_wallet: str) -> tuple[bool, Optional[str]]:
        """
        Verify agent has sufficient stake.
        
        Returns:
            Tuple of (is_eligible, stake_amount)
        """
        is_eligible = await blockchain_service.is_agent_eligible(agent_wallet)
        stake_info = await blockchain_service.get_stake_info(agent_wallet)
        
        stake_amount = stake_info["amount"] if stake_info else None
        
        return is_eligible, stake_amount


# Singleton worker instance
agent_worker = AgentWorker()
