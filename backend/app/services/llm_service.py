import os
import json

class ClaudeLLMService:
    def __init__(self):
        self.api_key = os.getenv("CLAUDE_API_KEY", "mock_key")

    async def extract_structured_data(self, text: str) -> dict:
        """
        Simulates calling Anthropic Claude API to extract JSON from raw natural language.
        """
        if self.api_key == "mock_key":
            return {
                "source": "text",
                "reporter": "Unknown Reporter",
                "ward": "Unknown Ward",
                "affected_families": 0,
                "crisis_type": "unknown",
                "needs": ["assessment"],
                "original_notes": text,
                "location_raw": "n/a"
            }
        
        # In real scenario:
        # response = await anthropic.messages.create(
        #    model="claude-3-haiku-20240307",
        #    system="Extract crisis info into strictly JSON...",
        #    messages=[{"role": "user", "content": text}]
        # )
        # return json.loads(response.content[0].text)
        return {}

llm_service = ClaudeLLMService()
