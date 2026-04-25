"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const http_1 = require("http");
const socket_io_1 = require("socket.io");
const cors_1 = __importDefault(require("cors"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const path_1 = __importDefault(require("path"));
const gameManager_1 = require("./gameManager");
const wordGenerator_1 = require("./wordGenerator");
const isProd = process.env.NODE_ENV === 'production';
const allowedOrigins = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(',').map((o) => o.trim())
    : ['http://localhost:5173'];
const corsOptions = {
    origin: isProd ? allowedOrigins : true,
    methods: ['GET', 'POST'],
};
const app = (0, express_1.default)();
const httpServer = (0, http_1.createServer)(app);
const io = new socket_io_1.Server(httpServer, {
    cors: { origin: isProd ? allowedOrigins : true, methods: ['GET', 'POST'] },
});
app.use((0, cors_1.default)(corsOptions));
app.use(express_1.default.json());
// Serve built client in production
if (isProd) {
    const clientDist = path_1.default.join(__dirname, '../../client/dist');
    app.use(express_1.default.static(clientDist));
}
const wordGenLimiter = (0, express_rate_limit_1.default)({
    windowMs: 60 * 1000,
    max: 10,
    message: { error: 'Too many requests, please wait a minute.' },
});
app.post('/api/generate-words', wordGenLimiter, async (req, res) => {
    const { category, count = 40 } = req.body;
    if (!category || typeof category !== 'string' || category.trim().length === 0) {
        res.status(400).json({ error: 'category is required' });
        return;
    }
    if (!process.env.ANTHROPIC_API_KEY) {
        res.status(500).json({ error: 'Server is not configured with an API key' });
        return;
    }
    try {
        const words = await (0, wordGenerator_1.generateWords)(category.trim(), Math.min(count, 60));
        res.json({ words });
    }
    catch (err) {
        console.error('Word generation error:', err);
        res.status(500).json({ error: 'Failed to generate words' });
    }
});
function emitToRoom(roomCode) {
    const room = (0, gameManager_1.getRoom)(roomCode);
    if (!room)
        return;
    const views = (0, gameManager_1.getClientViewForAll)(room);
    for (const [socketId, view] of views) {
        io.to(socketId).emit('sync_state', view);
    }
}
io.on('connection', (socket) => {
    console.log(`[socket] connected: ${socket.id}`);
    socket.on('create_room', ({ playerName }) => {
        if (!playerName?.trim()) {
            socket.emit('error', { message: 'Player name is required' });
            return;
        }
        const room = (0, gameManager_1.createRoom)(socket.id, playerName.trim());
        socket.join(room.code);
        const view = (0, gameManager_1.getClientViewForPlayer)(room, socket.id);
        socket.emit('sync_state', view);
        console.log(`[room] created: ${room.code} by ${playerName}`);
    });
    socket.on('join_room', ({ roomCode, playerName }) => {
        if (!playerName?.trim()) {
            socket.emit('error', { message: 'Player name is required' });
            return;
        }
        if (!roomCode?.trim()) {
            socket.emit('error', { message: 'Room code is required' });
            return;
        }
        const result = (0, gameManager_1.joinRoom)(roomCode.trim().toUpperCase(), socket.id, playerName.trim());
        if ('error' in result) {
            socket.emit('error', { message: result.error });
            return;
        }
        socket.join(result.room.code);
        emitToRoom(result.room.code);
        console.log(`[room] ${playerName} joined: ${result.room.code}`);
    });
    socket.on('select_role', ({ roomCode, team, role }) => {
        const result = (0, gameManager_1.selectRole)(roomCode, socket.id, team, role);
        if ('error' in result) {
            socket.emit('error', { message: result.error });
            return;
        }
        emitToRoom(roomCode);
    });
    socket.on('start_game', ({ roomCode, customWords }) => {
        const result = (0, gameManager_1.startGame)(roomCode, socket.id, customWords);
        if ('error' in result) {
            socket.emit('error', { message: result.error });
            return;
        }
        emitToRoom(roomCode);
        console.log(`[game] started in room: ${roomCode}`);
    });
    socket.on('give_clue', ({ roomCode, word, count }) => {
        const result = (0, gameManager_1.giveClue)(roomCode, socket.id, word, count);
        if ('error' in result) {
            socket.emit('error', { message: result.error });
            return;
        }
        emitToRoom(roomCode);
    });
    socket.on('guess_card', ({ roomCode, cardId }) => {
        const result = (0, gameManager_1.guessCard)(roomCode, socket.id, cardId);
        if ('error' in result) {
            socket.emit('error', { message: result.error });
            return;
        }
        emitToRoom(roomCode);
    });
    socket.on('end_turn', ({ roomCode }) => {
        const result = (0, gameManager_1.endTurn)(roomCode, socket.id);
        if ('error' in result) {
            socket.emit('error', { message: result.error });
            return;
        }
        emitToRoom(roomCode);
    });
    socket.on('new_game', ({ roomCode, customWords }) => {
        const result = (0, gameManager_1.newGame)(roomCode, socket.id, customWords);
        if ('error' in result) {
            socket.emit('error', { message: result.error });
            return;
        }
        emitToRoom(roomCode);
    });
    socket.on('disconnect', () => {
        console.log(`[socket] disconnected: ${socket.id}`);
        (0, gameManager_1.handleDisconnect)(socket.id);
    });
});
// SPA catch-all — must come after API routes
if (isProd) {
    const clientDist = path_1.default.join(__dirname, '../../client/dist');
    app.get('*', (_req, res) => {
        res.sendFile(path_1.default.join(clientDist, 'index.html'));
    });
}
const PORT = parseInt(String(process.env.PORT ?? 3001), 10);
const HOST = process.env.HOST ?? '0.0.0.0';
httpServer.listen(PORT, HOST, () => {
    console.log(`Server running on http://${HOST}:${PORT}`);
});
