import httpx
from typing import Optional
import json

from app.core.config import get_settings

settings = get_settings()


class PinataService:
    """IPFS storage via Pinata"""
    
    BASE_URL = "https://api.pinata.cloud"
    
    def __init__(self):
        self.jwt = settings.pinata_jwt
        self.api_key = settings.pinata_api_key
        self.secret_key = settings.pinata_secret_key
    
    def _get_headers(self) -> dict:
        """Get authentication headers"""
        if self.jwt:
            return {"Authorization": f"Bearer {self.jwt}"}
        return {
            "pinata_api_key": self.api_key,
            "pinata_secret_api_key": self.secret_key
        }
    
    async def pin_json(
        self, 
        data: dict, 
        name: Optional[str] = None
    ) -> Optional[str]:
        """
        Pin JSON data to IPFS
        
        Args:
            data: JSON data to pin
            name: Optional name for the pin
            
        Returns:
            IPFS hash (CID) or None if failed
        """
        url = f"{self.BASE_URL}/pinning/pinJSONToIPFS"
        
        payload = {
            "pinataContent": data,
            "pinataOptions": {"cidVersion": 1}
        }
        
        if name:
            payload["pinataMetadata"] = {"name": name}
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    url,
                    json=payload,
                    headers=self._get_headers(),
                    timeout=30.0
                )
                
                if response.status_code == 200:
                    result = response.json()
                    return result.get("IpfsHash")
                else:
                    print(f"Pinata error: {response.status_code} - {response.text}")
                    return None
        except Exception as e:
            print(f"Pinata exception: {e}")
            return None
    
    async def pin_file(
        self, 
        file_content: bytes, 
        filename: str
    ) -> Optional[str]:
        """
        Pin file to IPFS
        
        Args:
            file_content: File bytes
            filename: Name of the file
            
        Returns:
            IPFS hash (CID) or None if failed
        """
        url = f"{self.BASE_URL}/pinning/pinFileToIPFS"
        
        try:
            async with httpx.AsyncClient() as client:
                files = {"file": (filename, file_content)}
                response = await client.post(
                    url,
                    files=files,
                    headers=self._get_headers(),
                    timeout=60.0
                )
                
                if response.status_code == 200:
                    result = response.json()
                    return result.get("IpfsHash")
                else:
                    print(f"Pinata error: {response.status_code} - {response.text}")
                    return None
        except Exception as e:
            print(f"Pinata exception: {e}")
            return None
    
    async def get_content(self, ipfs_hash: str) -> Optional[dict]:
        """
        Get content from IPFS via gateway
        
        Args:
            ipfs_hash: IPFS CID
            
        Returns:
            Content or None if failed
        """
        gateway_url = f"https://gateway.pinata.cloud/ipfs/{ipfs_hash}"
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(gateway_url, timeout=30.0)
                
                if response.status_code == 200:
                    return response.json()
                return None
        except Exception:
            return None


# Singleton instance
ipfs_service = PinataService()
