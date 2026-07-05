// server.js
// Backend minimal pour Voice AI Search (architecture LiveKit Agents).
// Ce serveur NE fait PAS d'appel IA lui-même : il sert uniquement à générer
// un token d'accès LiveKit pour le frontend, avec un dispatch explicite
// vers l'agent (défini dans agent.py). Tout le pipeline STT/LLM/TTS tourne
// côté agent, via LiveKit Inference.

import express from "express";
import cors from "cors";
import "dotenv/config";
import { AccessToken } from "livekit-server-sdk";
import { RoomAgentDispatch, RoomConfiguration } from "@livekit/protocol";

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("."));

const LIVEKIT_URL = process.env.LIVEKIT_URL;
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY;
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET;
const AGENT_NAME = process.env.LIVEKIT_AGENT_NAME || "voice-search-assistant";

if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
  console.warn("⚠️  LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET manquants. Voir .env.example.");
}

function randomId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

app.post("/api/token", async (req, res) => {
  const roomName = req.body.room || randomId("room");
  const identity = req.body.identity || randomId("user");

  try {
    const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, { identity });

    at.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
    });

    // Dispatch explicite : dès que ce participant rejoint la room,
    // LiveKit démarre automatiquement l'agent nommé ci-dessous.
    at.roomConfig = new RoomConfiguration({
      agents: [new RoomAgentDispatch({ agentName: AGENT_NAME })],
    });

    const token = await at.toJwt();

    res.json({ token, url: LIVEKIT_URL, room: roomName, identity });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Impossible de générer le token LiveKit." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Serveur de tokens lancé sur http://localhost:${PORT}`);
});
