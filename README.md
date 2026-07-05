# VoxAI Search — LiveKit Agents

Architecture temps réel (WebRTC) : le navigateur rejoint une "room" LiveKit,
publie ton micro, et un agent Python (`agent.py`) fait tourner le pipeline
STT → LLM → TTS via **LiveKit Inference** — une seule clé API, aucun compte
Deepgram/OpenAI/Cartesia à créer.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Frontend : bouton micro, connexion WebRTC, transcript live |
| `server.js` | Backend Node : génère un token LiveKit + dispatch l'agent |
| `agent.py` | Agent vocal : STT + LLM + TTS |
| `pyproject.toml` / `requirements.txt` | Dépendances Python de l'agent |
| `package.json` | Dépendances Node du token server |
| `.env.example` | Modèle pour tes identifiants LiveKit |

## 1. Configuration

```bash
cp .env.example .env
```

Remplis `.env` avec les identifiants de ton projet LiveKit Cloud
(`cloud.livekit.io` → Settings → API keys). Ce même fichier `.env` est utilisé
par le token server **et** par l'agent Python.

## 2. Installer les dépendances

**Token server (Node) :**
```bash
npm install
```

**Agent (Python) — avec uv (recommandé) :**
```bash
uv init --bare
uv add "livekit-agents[silero,turn-detector]~=1.4" python-dotenv
uv run agent.py download-files   # une seule fois, télécharge les modèles VAD/turn-detection
```

**Ou avec pip classique :**
```bash
pip install -r requirements.txt
python agent.py download-files
```

## 3. Lancer les trois pièces

Trois processus tournent en parallèle :

**a) L'agent (écoute les nouvelles sessions) :**
```bash
uv run agent.py dev
# ou : python agent.py dev : 
# bash
python agent.py dev
```
Tu dois voir `registered worker` dans le terminal.

**b) Le token server :**
```bash
npm start
```

**c) Le frontend :**
Ouvre simplement `http://localhost:3000` dans ton navigateur (servi par
`server.js`).

## 4. Utiliser

1. Clique sur 🎤.
2. Autorise le micro.
3. L'agent te salue à voix haute — parle normalement, comme au téléphone.
4. Le transcript (toi + l'assistant) s'affiche en direct.
5. Clique sur ⏹️ pour terminer la session.

## Débogage rapide

- **Pas de réponse de l'agent** : vérifie que `uv run agent.py dev` affiche bien `registered worker`.
- **Le nom de l'agent ne correspond pas** : `agent_name` dans `agent.py` doit être identique à `LIVEKIT_AGENT_NAME` dans `.env`.
- **Pas de son** : certains navigateurs bloquent l'autoplay — clique une fois n'importe où sur la page si demandé.
- **Tester sans navigateur** : `uv run agent.py console` te permet de parler à l'agent directement dans le terminal.

## Changer les modèles

Dans `agent.py` :
- STT : `stt="deepgram/nova-3:multi"` → voir [modèles STT](https://docs.livekit.io/agents/models/stt/)
- LLM : `llm="openai/gpt-4.1-mini"` → voir [modèles LLM](https://docs.livekit.io/agents/models/llm/)
- TTS : `tts="cartesia/sonic-3:<voice-id>"` → voir [voix Cartesia](https://docs.livekit.io/agents/models/tts/inference/cartesia/#voices) (choisis-en une française pour un meilleur rendu)

## Déployer en production

```bash
lk agent create
```
(nécessite le [LiveKit CLI](https://docs.livekit.io/intro/basics/cli/start/)). Voir aussi le
guide complet : https://livekit.com/blog/build-your-first-ai-voice-agent-python
