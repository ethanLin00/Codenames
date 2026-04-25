import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'path';
import {
  createRoom,
  joinRoom,
  getRoom,
  selectRole,
  startGame,
  giveClue,
  guessCard,
  endTurn,
  newGame,
  handleDisconnect,
  getClientViewForPlayer,
  getClientViewForAll,
} from './gameManager';
import { generateWords } from './wordGenerator';
import type {
  JoinRoomPayload,
  SelectRolePayload,
  StartGamePayload,
  GiveCluePayload,
  GuessCardPayload,
  EndTurnPayload,
  NewGamePayload,
} from './types';

const isProd = process.env.NODE_ENV === 'production';
const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((o) => o.trim())
  : ['http://localhost:5173'];

const corsOptions: cors.CorsOptions = {
  origin: isProd ? allowedOrigins : true,
  methods: ['GET', 'POST'],
};

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: isProd ? allowedOrigins : true, methods: ['GET', 'POST'] },
});

app.use(cors(corsOptions));
app.use(express.json());

// Serve built client in production
if (isProd) {
  const clientDist = path.join(__dirname, '../../client/dist');
  app.use(express.static(clientDist));
}

const wordGenLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: 'Too many requests, please wait a minute.' },
});

app.post('/api/generate-words', wordGenLimiter, async (req, res) => {
  const { category, count = 40 } = req.body as { category?: string; count?: number };

  if (!category || typeof category !== 'string' || category.trim().length === 0) {
    res.status(400).json({ error: 'category is required' });
    return;
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    res.status(500).json({ error: 'Server is not configured with an API key' });
    return;
  }

  try {
    const words = await generateWords(category.trim(), Math.min(count, 60));
    res.json({ words });
  } catch (err) {
    console.error('Word generation error:', err);
    res.status(500).json({ error: 'Failed to generate words' });
  }
});

function emitToRoom(roomCode: string): void {
  const room = getRoom(roomCode);
  if (!room) return;

  const views = getClientViewForAll(room);
  for (const [socketId, view] of views) {
    io.to(socketId).emit('sync_state', view);
  }
}

io.on('connection', (socket) => {
  console.log(`[socket] connected: ${socket.id}`);

  socket.on('create_room', ({ playerName }: { playerName: string }) => {
    if (!playerName?.trim()) {
      socket.emit('error', { message: 'Player name is required' });
      return;
    }
    const room = createRoom(socket.id, playerName.trim());
    socket.join(room.code);
    const view = getClientViewForPlayer(room, socket.id);
    socket.emit('sync_state', view);
    console.log(`[room] created: ${room.code} by ${playerName}`);
  });

  socket.on('join_room', ({ roomCode, playerName }: JoinRoomPayload) => {
    if (!playerName?.trim()) {
      socket.emit('error', { message: 'Player name is required' });
      return;
    }
    if (!roomCode?.trim()) {
      socket.emit('error', { message: 'Room code is required' });
      return;
    }
    const result = joinRoom(roomCode.trim().toUpperCase(), socket.id, playerName.trim());
    if ('error' in result) {
      socket.emit('error', { message: result.error });
      return;
    }
    socket.join(result.room.code);
    emitToRoom(result.room.code);
    console.log(`[room] ${playerName} joined: ${result.room.code}`);
  });

  socket.on('select_role', ({ roomCode, team, role }: SelectRolePayload) => {
    const result = selectRole(roomCode, socket.id, team, role);
    if ('error' in result) {
      socket.emit('error', { message: result.error });
      return;
    }
    emitToRoom(roomCode);
  });

  socket.on('start_game', ({ roomCode, customWords }: StartGamePayload) => {
    const result = startGame(roomCode, socket.id, customWords);
    if ('error' in result) {
      socket.emit('error', { message: result.error });
      return;
    }
    emitToRoom(roomCode);
    console.log(`[game] started in room: ${roomCode}`);
  });

  socket.on('give_clue', ({ roomCode, word, count }: GiveCluePayload) => {
    const result = giveClue(roomCode, socket.id, word, count);
    if ('error' in result) {
      socket.emit('error', { message: result.error });
      return;
    }
    emitToRoom(roomCode);
  });

  socket.on('guess_card', ({ roomCode, cardId }: GuessCardPayload) => {
    const result = guessCard(roomCode, socket.id, cardId);
    if ('error' in result) {
      socket.emit('error', { message: result.error });
      return;
    }
    emitToRoom(roomCode);
  });

  socket.on('end_turn', ({ roomCode }: EndTurnPayload) => {
    const result = endTurn(roomCode, socket.id);
    if ('error' in result) {
      socket.emit('error', { message: result.error });
      return;
    }
    emitToRoom(roomCode);
  });

  socket.on('new_game', ({ roomCode, customWords }: NewGamePayload) => {
    const result = newGame(roomCode, socket.id, customWords);
    if ('error' in result) {
      socket.emit('error', { message: result.error });
      return;
    }
    emitToRoom(roomCode);
  });

  socket.on('disconnect', () => {
    console.log(`[socket] disconnected: ${socket.id}`);
    handleDisconnect(socket.id);
  });
});

// SPA catch-all — must come after API routes
if (isProd) {
  const clientDist = path.join(__dirname, '../../client/dist');
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const PORT = parseInt(String(process.env.PORT ?? 3001), 10);
const HOST = process.env.HOST ?? '0.0.0.0';
httpServer.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`);
});
