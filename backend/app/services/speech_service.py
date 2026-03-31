import os

class SpeechTranscriptionService:
    def __init__(self):
        self.api_key = os.getenv("SARVAM_API_KEY", "mock_key")

    async def transcribe_audio(self, audio_bytes: bytes) -> str:
        """
        Simulates calling Sarvam AI API for Indic language STT.
        """
        if self.api_key == "mock_key":
            return "(Transcription simulation format) 47 homes damaged by cyclone in Thanjavur. We need food and water urgently."
            
        return "Simulated success"

speech_service = SpeechTranscriptionService()
