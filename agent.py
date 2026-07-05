"""
Agent vocal LiveKit — Voice AI Search
Pipeline : STT (Deepgram) -> LLM (GPT-4.1 mini) -> TTS (Cartesia)
Tout passe par LiveKit Inference : une seule clé API (LIVEKIT_API_KEY),
pas de compte séparé chez Deepgram / OpenAI / Cartesia.

Lancer en local :
    uv run -m livekit.agents download-files   # une seule fois, télécharge les modèles
    uv run agent.py console                    # test au clavier/micro dans le terminal
    uv run agent.py dev                         # se connecte à LiveKit Cloud
"""

from dotenv import load_dotenv
from livekit import agents
from livekit.agents import AgentServer, AgentSession, Agent, inference

load_dotenv(".env")

AGENT_NAME = "voice-search-assistant"  # doit correspondre au nom utilisé dans server.js


class Assistant(Agent):
    def __init__(self):
        super().__init__(
            instructions=(
                "Tu es un assistant vocal francophone, utile, chaleureux et direct. "
                "Réponds toujours en français, de façon concise : 1 à 2 phrases maximum. "
                "Évite les listes, le formatage ou les détails superflus, car tes réponses "
                "sont lues à voix haute et doivent sonner naturelles à l'oral."
            )
        )


server = AgentServer()


@server.rtc_session(agent_name=AGENT_NAME)
async def entrypoint(ctx: agents.JobContext):
    session = AgentSession(
        # STT : Deepgram Nova-3, mode multilingue (reconnaît le français)
        stt="deepgram/nova-3:multi",
        # LLM : bon compromis qualité / coût / latence
        llm="openai/gpt-4.1-mini",
        # TTS : Cartesia Sonic 3. Remplace l'UUID par une voix française si besoin
        # (voir https://docs.livekit.io/agents/models/tts/inference/cartesia/#voices)
        tts="cartesia/sonic-3:9626c31c-bec5-4cca-baa8-f8ba9e84c8bc",
        vad=inference.VAD(),
        turn_detection=inference.TurnDetector(),
    )

    await session.start(
        room=ctx.room,
        agent=Assistant(),
    )

    await session.generate_reply(
        instructions="Salue l'utilisateur en français et demande-lui comment tu peux l'aider."
    )


if __name__ == "__main__":
    agents.cli.run_app(server)