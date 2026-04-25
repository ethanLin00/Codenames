# Codenames — Full-Stack Web Game

A multiplayer Codenames game with AI-powered custom word categories via the Anthropic Claude API.

## Setup

### Prerequisites
- Node.js 18+
- npm 9+
- An Anthropic API key

### Environment Variables

Copy `.env.example` to `.env` in the project root **and** in `server/`:

```bash
cp .env.example .env
cp .env.example server/.env
```

Fill in your `ANTHROPIC_API_KEY`.

### Install Dependencies

```bash
# From project root
npm install
cd server && npm install
cd ../client && npm install
```

## Running

### Development (client + server concurrently)

```bash
# From project root
npm run dev
```

- Client: http://localhost:5173
- Server: http://localhost:3001

### Production Build

```bash
npm run build
npm start
```

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | Your Anthropic API key |
| `PORT` | No (default 3001) | Server port |

## Gameplay

1. Open the app and enter your name
2. Create a room (get a shareable code) or join with a code
3. Players pick team (Red/Blue) and role (Spymaster/Operative)
4. Host clicks **Start Game**
5. Spymasters give one-word clues + a number; operatives guess cards
6. First team to reveal all their cards wins; hitting the assassin is an instant loss

## Custom Categories

In the lobby, click **Custom Categories** to generate themed word lists using Claude AI. Enter a category name (e.g. "90s Hip-Hop"), click Generate, edit the chips, then Save. Toggle categories on/off before starting a game.
