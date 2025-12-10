import httpx
import json
import logging
import asyncio
import random
from typing import Dict, Any
from ..config import settings

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

API_BASE_URL = "https://api.sms-prosto.ru"

class SmsProstoService:
    def __init__(self):
        self.base_url = API_BASE_URL

    @property
    def api_key(self):
        return settings.API_KEY

    async def _make_request(self, method: str, endpoint: str, params: Dict[str, Any] = None) -> Dict[str, Any]:
        if params is None:
            params = {}

        url = f"{self.base_url}/"
        params['format'] = 'json'
        params['key'] = self.api_key

        try:
            async with httpx.AsyncClient() as client:
                if method == "GET":
                    response = await client.get(url, params=params, timeout=10.0)
                else:
                    response = await client.post(url, data=params, timeout=10.0)

                response.raise_for_status()
                try:
                    data = response.json()
                    return data
                except json.JSONDecodeError:
                    return {"error": "Invalid JSON response", "raw": response.text}
        except httpx.HTTPError as e:
            logger.error(f"HTTP Error: {str(e)}")
            return {"error": f"HTTP Error: {str(e)}"}

    async def send_sms(self, phone: str, text: str, sender_name: str = None) -> Dict[str, Any]:
        if settings.MOCK_MODE:
            logger.info(f"[MOCK] Sending SMS to {phone}: {text}")
            await asyncio.sleep(0.5)
            return {
                "response": {
                    "msg": {"err_code": "0", "text": "OK", "type": "message"},
                    "data": {"id": str(random.randint(100000, 999999))}
                }
            }

        params = {
            "method": "push_msg",
            "phone": phone,
            "text": text
        }
        if sender_name:
            params["sender_name"] = sender_name

        return await self._make_request("GET", "", params)

    async def get_status(self, sms_id: str) -> Dict[str, Any]:
        if settings.MOCK_MODE:
            # Simulating status progression
            status_code = random.choice(["delivered", "sent", "failed"])
            return {
                "response": {
                    "msg": {"err_code": "0", "text": "OK"},
                    "data": {"state": "2" if status_code == "delivered" else "1", "state_text": "Доставлено" if status_code == "delivered" else "В процессе"}
                }
            }

        params = {
            "method": "get_msg_report",
            "id": sms_id
        }
        return await self._make_request("GET", "", params)

    async def get_balance(self) -> Dict[str, Any]:
        if settings.MOCK_MODE:
            return {
                "response": {
                    "msg": {"err_code": "0", "text": "OK"},
                    "data": {"credits": "5000.00"}
                }
            }

        params = {
            "method": "get_profile"
        }
        return await self._make_request("GET", "", params)

sms_service = SmsProstoService()
