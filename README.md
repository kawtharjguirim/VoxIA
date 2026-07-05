# 🎙️ VoxIA

**Un assistant vocal conversationnel en temps réel, propulsé par LiveKit Agents.**

Plutôt que de taper une question dans une barre de recherche, tu parles — et un agent IA te répond directement à voix haute, comme si tu avais quelqu'un au bout du fil. VoxIA transforme la recherche en conversation naturelle : ta voix est transcrite, traitée par un LLM, puis la réponse est synthétisée et jouée en temps réel, dans une interface pensée comme un objet vivant (un orbe lumineux qui pulse au rythme de la conversation).

![Interface VoxIA](docs/screenshot.png)

---

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Architecture](#architecture)
- [Stack technique](#stack-technique)
- [Structure du projet](#structure-du-projet)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Configuration](#configuration)
- [Lancer le projet](#lancer-le-projet)
- [Utilisation](#utilisation)
- [Personnalisation](#personnalisation)
- [Dépannage](#dépannage)
- [Roadmap](#roadmap)

---

## Fonctionnalités

- 🎤 **Conversation vocale en temps réel** — pas de bouton "envoyer", tu parles naturellement et l'agent répond, comme un appel téléphonique.
- 📝 **Transcript live** — ce que tu dis et ce que l'agent répond s'affichent en direct, sous forme de bulles de conversation.
- 🧠 **Pipeline IA complet** — Speech-to-Text → LLM → Text-to-Speech, orchestré automatiquement par LiveKit Agents (détection de tour de parole, gestion des interruptions, etc.).
- 🔑 **Une seule clé API** — tout le pipeline (STT, LLM, TTS) passe par **LiveKit Inference**, donc pas besoin de créer un compte séparé chez Deepgram, OpenAI ou Cartesia.
- 🎨 **Interface interactive** — un orbe animé en dégradé qui réagit visuellement à l'état de la conversation (repos / écoute), sur un fond "aurore" animé.

---

## Architecture

VoxIA repose sur une architecture **WebRTC en trois parties**, typique de LiveKit Agents : un frontend qui capture/joue l'audio, un serveur qui distribue les jetons d'accès, et un agent qui exécute le pipeline IA.

```mermaid
sequenceDiagram
    participant U as Utilisateur (navigateur)
    participant F as Frontend (index.html)
    participant T as Token server (server.js)
    participant LK as LiveKit Cloud
    participant A as Agent (agent.py)

    U->>F: Clique sur 🎤
    F->>T: POST /api/token
    T->>T: Génère un token JWT + dispatch agent
    T->>F: { token, url, room }
    F->>LK: Connexion WebRTC (Room.connect)
    LK->>A: Dispatch automatique de l'agent dans la room
    A->>LK: Rejoint la room, s'abonne au micro
    U->>F: Parle dans le micro
    F->>LK: Flux audio (WebRTC)
    LK->>A: Flux audio transmis
    A->>A: STT → transcription
    A->>A: LLM → génère une réponse
    A->>A: TTS → synthèse vocale
    A->>LK: Flux audio de réponse + transcript
    LK->>F: Audio + transcript
    F->>U: Lecture audio + affichage du transcript
```

### Les trois composants

| Composant | Rôle | Où ça tourne |
|---|---|---|
| **`index.html`** | Interface utilisateur : capture le micro, se connecte à la room LiveKit (WebRTC), joue l'audio de l'agent, affiche le transcript en direct | Navigateur de l'utilisateur |
| **`server.js`** | Génère un token d'accès LiveKit signé, avec dispatch explicite de l'agent vers la room. Ne fait **aucun** appel IA lui-même | Serveur Node.js local (ou déployé) |
| **`agent.py`** | Le cœur du système : rejoint la room, exécute le pipeline STT → LLM → TTS via LiveKit Inference, gère la conversation en continu | Processus Python (worker LiveKit) |

Aucun de ces trois composants ne stocke ni ne transmet de clé API tierce (Deepgram/OpenAI/Cartesia) : tout passe par **LiveKit Inference**, avec la clé du projet LiveKit Cloud comme unique identifiant.

---

## Stack technique

**Frontend**
- HTML / CSS / JavaScript vanilla
- [`livekit-client`](https://www.npmjs.com/package/livekit-client) (chargé via CDN) — SDK WebRTC pour se connecter à la room

**Backend (token server)**
- [Node.js](https://nodejs.org/) + [Express](https://expressjs.com/)
- [`livekit-server-sdk`](https://www.npmjs.com/package/livekit-server-sdk) — génération de tokens JWT signés
- [`@livekit/protocol`](https://www.npmjs.com/package/@livekit/protocol) — dispatch explicite de l'agent

**Agent vocal**
- Python 3.9+
- [`livekit-agents`](https://github.com/livekit/agents) — framework d'agents vocaux temps réel
- **LiveKit Inference** — accès unifié aux modèles :
  - STT : Deepgram Nova-3 (mode multilingue)
  - LLM : OpenAI GPT-4.1 mini
  - TTS : Cartesia Sonic 3
  - VAD + détection de tour de parole : modèles LiveKit intégrés

**Infrastructure**
- [LiveKit Cloud](https://cloud.livekit.io/) — signalisation WebRTC, hébergement des rooms, passerelle d'inférence

---

## Structure du projet

```
VoxIA/
├── index.html          # Interface utilisateur (frontend)
├── server.js           # Serveur Node : génère les tokens LiveKit
├── package.json        # Dépendances Node
├── agent.py             # Agent vocal Python (pipeline STT/LLM/TTS)
├── pyproject.toml      # Dépendances Python (via uv)
├── requirements.txt    # Dépendances Python (alternative pip)
├── .env.example        # Modèle de configuration (à copier en .env)
├── .gitignore
├── docs/
│   └── screenshot.png  # Capture d'écran de l'interface
└── README.md
```

---

## Prérequis

- **Node.js** ≥ 18
- **Python** ≥ 3.9
- Un compte [LiveKit Cloud](https://cloud.livekit.io/) (gratuit pour démarrer) avec un projet créé
- [`uv`](https://docs.astral.sh/uv/) recommandé pour Python (ou `pip` classique)

---

## Installation

### 1. Cloner le dépôt

```bash
git clone https://github.com/kawtharjguirim/VoxIA.git
cd VoxIA
```

### 2. Configurer les variables d'environnement

```bash
cp .env.example .env
```

Remplis `.env` avec les identifiants de ton projet LiveKit Cloud (voir [Configuration](#configuration) ci-dessous).

### 3. Installer les dépendances Node (token server)

```bash
npm install
```

### 4. Installer les dépendances Python (agent)

Avec `uv` (recommandé) :
```bash
uv add "livekit-agents~=1.6" python-dotenv
```

Ou avec `pip` :
```bash
pip install -r requirements.txt
```

---

## Configuration

Le fichier `.env` (à la racine du projet) est partagé entre le token server et l'agent :

```env
# Récupère ces valeurs dans LiveKit Cloud > ton projet > Settings > API keys
LIVEKIT_URL=wss://ton-projet.livekit.cloud
LIVEKIT_API_KEY=API_xxxxxxxxxxxxxxxx
LIVEKIT_API_SECRET=secret_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Doit correspondre exactement à agent_name dans agent.py
LIVEKIT_AGENT_NAME=voice-search-assistant

PORT=3000
```

⚠️ **Ne commite jamais ce fichier** — il contient un secret. Le `.gitignore` fourni l'exclut déjà.

### Où trouver ces valeurs

1. Va sur [cloud.livekit.io](https://cloud.livekit.io/)
2. Sélectionne ton projet
3. Menu de gauche → **API keys**
4. Copie l'**URL WebSocket**, l'**API Key**, et révèle puis copie l'**API Secret** (il ne sera affiché qu'une seule fois)

---

## Lancer le projet

Trois processus tournent en parallèle, chacun dans son propre terminal :

### Terminal 1 — l'agent vocal
```bash
uv run agent.py dev
# ou : python agent.py dev : 
# bash
python agent.py dev
```
Attends de voir `registered worker` dans les logs.

### Terminal 2 — le token server
```bash
npm start
```
Le serveur démarre sur `http://localhost:3000` (ou le port défini dans `.env`) et sert aussi le frontend.

### Terminal 3 — le navigateur
Ouvre simplement :
```
http://localhost:3000
```

---

## Utilisation

1. Clique sur l'orbe 🎤.
2. Autorise l'accès au micro si le navigateur le demande.
3. L'agent te salue à voix haute — parle normalement, sans bouton à presser.
4. Le transcript (toi + l'assistant) s'affiche en direct sous l'orbe.
5. Clique à nouveau sur l'orbe (⏹️) pour terminer la session.

La conversation est **continue** : contrairement à une recherche classique question/réponse, l'agent t'écoute en permanence pendant la session et peut être interrompu en cours de réponse.

---

## Personnalisation

### Changer les modèles IA

Dans `agent.py` :

```python
session = AgentSession(
    stt="deepgram/nova-3:multi",                                  # → voir modèles STT
    llm="openai/gpt-4.1-mini",                                     # → voir modèles LLM
    tts="cartesia/sonic-3:9626c31c-bec5-4cca-baa8-f8ba9e84c8bc",  # → voir voix Cartesia
    vad=inference.VAD(),
    turn_detection=inference.TurnDetector(),
)
```

- [Modèles STT disponibles](https://docs.livekit.io/agents/models/stt/)
- [Modèles LLM disponibles](https://docs.livekit.io/agents/models/llm/)
- [Voix Cartesia (choisis-en une française pour un meilleur rendu)](https://docs.livekit.io/agents/models/tts/inference/cartesia/#voices)

### Changer le comportement de l'agent

Modifie les `instructions` dans la classe `Assistant` (`agent.py`) pour changer sa personnalité, son ton, ou ses consignes de réponse.

### Changer l'apparence de l'interface

Toutes les couleurs sont centralisées dans les variables CSS en haut de `index.html` (`:root { --violet, --magenta, --cyan, --amber, ... }`).

---

## Dépannage

| Problème | Cause probable | Solution |
|---|---|---|
| `no native root CA certificates found` | Une variable d'environnement (`SSL_CERT_FILE`, souvent héritée de XAMPP) pointe vers un fichier de certificats inexistant | Supprime la variable, ou fais-la pointer vers `python -c "import certifi; print(certifi.where())"` |
| `401 Unauthorized` / `invalid API key` | Le frontend utilise encore les valeurs de `.env.example` | Vérifie que `.env` existe (pas `.env.txt`), redémarre `npm start` après toute modification |
| L'agent ne répond jamais | `agent_name` dans `agent.py` ne correspond pas à `LIVEKIT_AGENT_NAME` dans `.env`, ou le worker n'est pas lancé | Vérifie que `python agent.py dev` affiche `registered worker` |
| Pas de son | Autoplay bloqué par le navigateur | Clique n'importe où sur la page quand demandé |
| `ERR_NETWORK_CHANGED` | Coupure réseau ponctuelle (changement de Wi-Fi, VPN) | Relance simplement la session |

---

## Roadmap

- [ ] Voix TTS française par défaut
- [ ] Historique de conversation persistant
- [ ] Function calling (recherche web, actions personnalisées)
- [ ] Déploiement production (`lk agent create`)

---

## Licence

Projet personnel — libre d'utilisation et de modification.
