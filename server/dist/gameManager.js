"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createRoom = createRoom;
exports.joinRoom = joinRoom;
exports.getRoom = getRoom;
exports.selectRole = selectRole;
exports.startGame = startGame;
exports.giveClue = giveClue;
exports.guessCard = guessCard;
exports.endTurn = endTurn;
exports.newGame = newGame;
exports.handleDisconnect = handleDisconnect;
exports.getClientViewForPlayer = getClientViewForPlayer;
exports.getClientViewForAll = getClientViewForAll;
const defaultWords_1 = require("./defaultWords");
const rooms = new Map();
const ROOM_CODE_WORDS = [
    'RAVEN', 'COBRA', 'TIGER', 'EAGLE', 'SHARK', 'WOLF', 'BEAR', 'LION',
    'FOX', 'OWL', 'HAWK', 'VIPER', 'PANTHER', 'FALCON', 'LYNX', 'JAGUAR',
    'MAMBA', 'OSPREY', 'KESTREL', 'RAPTOR',
];
function generateRoomCode() {
    let code;
    do {
        const word = ROOM_CODE_WORDS[Math.floor(Math.random() * ROOM_CODE_WORDS.length)];
        const num = Math.floor(Math.random() * 90) + 10;
        code = `${word}-${num}`;
    } while (rooms.has(code));
    return code;
}
function shuffleArray(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}
function buildCards(wordPool) {
    const shuffled = shuffleArray(wordPool).slice(0, 25);
    const firstTeam = Math.random() < 0.5 ? 'red' : 'blue';
    const colors = [
        ...Array(9).fill(firstTeam),
        ...Array(8).fill(firstTeam === 'red' ? 'blue' : 'red'),
        'assassin',
        ...Array(7).fill('neutral'),
    ];
    const shuffledColors = shuffleArray(colors);
    const cards = shuffled.map((word, i) => ({
        id: i,
        word,
        color: shuffledColors[i],
        revealed: false,
    }));
    const redRemaining = cards.filter((c) => c.color === 'red').length;
    const blueRemaining = cards.filter((c) => c.color === 'blue').length;
    return { cards, firstTeam, redRemaining, blueRemaining };
}
function getClientView(state, player) {
    const isSpymaster = player?.role === 'spymaster';
    return {
        ...state,
        cards: state.cards.map((card) => ({
            ...card,
            color: card.revealed || isSpymaster ? card.color : null,
        })),
    };
}
function createRoom(socketId, playerName) {
    const code = generateRoomCode();
    const player = { id: socketId, name: playerName, team: null, role: null, connected: true };
    const gameState = {
        roomCode: code,
        phase: 'lobby',
        cards: [],
        players: [player],
        currentTeam: 'red',
        firstTeam: 'red',
        currentClue: null,
        guessesRemaining: 0,
        redRemaining: 0,
        blueRemaining: 0,
        winner: null,
        winReason: null,
        gameLog: [],
        hostId: socketId,
    };
    const room = { code, hostId: socketId, gameState, disconnectTimers: new Map() };
    rooms.set(code, room);
    return room;
}
function joinRoom(roomCode, socketId, playerName) {
    const room = rooms.get(roomCode.toUpperCase());
    if (!room)
        return { error: 'Room not found' };
    // Check for reconnect by name
    const existing = room.gameState.players.find((p) => p.name.toLowerCase() === playerName.toLowerCase() && !p.connected);
    if (existing) {
        const timer = room.disconnectTimers.get(existing.id);
        if (timer) {
            clearTimeout(timer);
            room.disconnectTimers.delete(existing.id);
        }
        existing.id = socketId;
        existing.connected = true;
        return { room, player: existing };
    }
    if (room.gameState.phase === 'playing') {
        return { error: 'Game already in progress' };
    }
    const player = { id: socketId, name: playerName, team: null, role: null, connected: true };
    room.gameState.players.push(player);
    return { room, player };
}
function getRoom(roomCode) {
    return rooms.get(roomCode.toUpperCase());
}
function selectRole(roomCode, socketId, team, role) {
    const room = rooms.get(roomCode);
    if (!room)
        return { error: 'Room not found' };
    const player = room.gameState.players.find((p) => p.id === socketId);
    if (!player)
        return { error: 'Player not found' };
    if (role === 'spymaster') {
        const existingSpymaster = room.gameState.players.find((p) => p.team === team && p.role === 'spymaster' && p.id !== socketId);
        if (existingSpymaster)
            return { error: `${team} team already has a spymaster` };
    }
    player.team = team;
    player.role = role;
    return { room };
}
function startGame(roomCode, socketId, customWords) {
    const room = rooms.get(roomCode);
    if (!room)
        return { error: 'Room not found' };
    if (room.hostId !== socketId)
        return { error: 'Only the host can start the game' };
    const { players } = room.gameState;
    const redSpymaster = players.find((p) => p.team === 'red' && p.role === 'spymaster');
    const blueSpymaster = players.find((p) => p.team === 'blue' && p.role === 'spymaster');
    const redOperative = players.find((p) => p.team === 'red' && p.role === 'operative');
    const blueOperative = players.find((p) => p.team === 'blue' && p.role === 'operative');
    if (!redSpymaster)
        return { error: 'Red team needs a spymaster' };
    if (!blueSpymaster)
        return { error: 'Blue team needs a spymaster' };
    if (!redOperative)
        return { error: 'Red team needs at least one operative' };
    if (!blueOperative)
        return { error: 'Blue team needs at least one operative' };
    const wordPool = customWords && customWords.length >= 25
        ? [...customWords, ...defaultWords_1.DEFAULT_WORDS]
        : defaultWords_1.DEFAULT_WORDS;
    const { cards, firstTeam, redRemaining, blueRemaining } = buildCards(wordPool);
    room.gameState = {
        ...room.gameState,
        phase: 'playing',
        cards,
        firstTeam,
        currentTeam: firstTeam,
        currentClue: null,
        guessesRemaining: 0,
        redRemaining,
        blueRemaining,
        winner: null,
        winReason: null,
        gameLog: [],
    };
    return { room };
}
function giveClue(roomCode, socketId, word, count) {
    const room = rooms.get(roomCode);
    if (!room)
        return { error: 'Room not found' };
    const { gameState } = room;
    if (gameState.phase !== 'playing')
        return { error: 'Game not in progress' };
    if (gameState.currentClue)
        return { error: 'A clue has already been given this turn' };
    const player = gameState.players.find((p) => p.id === socketId);
    if (!player)
        return { error: 'Player not found' };
    if (player.team !== gameState.currentTeam)
        return { error: 'It is not your team\'s turn' };
    if (player.role !== 'spymaster')
        return { error: 'Only the spymaster can give clues' };
    const normalizedClue = word.toUpperCase().trim();
    if (count < 1 || count > 9)
        return { error: 'Count must be between 1 and 9' };
    for (const card of gameState.cards) {
        const cardWord = card.word.toUpperCase();
        if (cardWord === normalizedClue || cardWord.includes(normalizedClue) || normalizedClue.includes(cardWord)) {
            return { error: `Clue "${normalizedClue}" is not allowed — it relates to a word on the board` };
        }
    }
    gameState.currentClue = { word: normalizedClue, count, team: gameState.currentTeam };
    gameState.guessesRemaining = count + 1;
    gameState.gameLog.push({
        type: 'clue',
        team: gameState.currentTeam,
        content: `${normalizedClue} — ${count}`,
        timestamp: Date.now(),
    });
    return { room };
}
function guessCard(roomCode, socketId, cardId) {
    const room = rooms.get(roomCode);
    if (!room)
        return { error: 'Room not found' };
    const { gameState } = room;
    if (gameState.phase !== 'playing')
        return { error: 'Game not in progress' };
    if (!gameState.currentClue)
        return { error: 'No clue has been given yet' };
    const player = gameState.players.find((p) => p.id === socketId);
    if (!player)
        return { error: 'Player not found' };
    if (player.team !== gameState.currentTeam)
        return { error: 'It is not your team\'s turn' };
    if (player.role !== 'operative')
        return { error: 'Only operatives can guess' };
    const card = gameState.cards.find((c) => c.id === cardId);
    if (!card)
        return { error: 'Card not found' };
    if (card.revealed)
        return { error: 'Card already revealed' };
    card.revealed = true;
    gameState.gameLog.push({
        type: 'guess',
        team: gameState.currentTeam,
        content: card.word,
        timestamp: Date.now(),
    });
    if (card.color === 'assassin') {
        const loser = gameState.currentTeam;
        const winner = loser === 'red' ? 'blue' : 'red';
        gameState.winner = winner;
        gameState.winReason = `${loser.toUpperCase()} team hit the ASSASSIN`;
        gameState.phase = 'game_over';
        gameState.gameLog.push({ type: 'game_over', team: winner, content: gameState.winReason, timestamp: Date.now() });
        return { room, result: 'assassin' };
    }
    if (card.color === 'red')
        gameState.redRemaining--;
    if (card.color === 'blue')
        gameState.blueRemaining--;
    if (gameState.redRemaining === 0) {
        gameState.winner = 'red';
        gameState.winReason = 'Red team revealed all their agents!';
        gameState.phase = 'game_over';
        gameState.gameLog.push({ type: 'game_over', team: 'red', content: gameState.winReason, timestamp: Date.now() });
        return { room, result: card.color === gameState.currentTeam ? 'correct' : 'wrong' };
    }
    if (gameState.blueRemaining === 0) {
        gameState.winner = 'blue';
        gameState.winReason = 'Blue team revealed all their agents!';
        gameState.phase = 'game_over';
        gameState.gameLog.push({ type: 'game_over', team: 'blue', content: gameState.winReason, timestamp: Date.now() });
        return { room, result: card.color === gameState.currentTeam ? 'correct' : 'wrong' };
    }
    if (card.color === gameState.currentTeam) {
        gameState.guessesRemaining--;
        if (gameState.guessesRemaining <= 0) {
            endTurnInternal(gameState);
        }
        return { room, result: 'correct' };
    }
    // Wrong guess (neutral or opponent's card)
    const result = card.color === 'neutral' ? 'neutral' : 'wrong';
    endTurnInternal(gameState);
    return { room, result };
}
function endTurnInternal(gameState) {
    gameState.gameLog.push({
        type: 'turn_end',
        team: gameState.currentTeam,
        content: `${gameState.currentTeam.toUpperCase()} team ended their turn`,
        timestamp: Date.now(),
    });
    gameState.currentTeam = gameState.currentTeam === 'red' ? 'blue' : 'red';
    gameState.currentClue = null;
    gameState.guessesRemaining = 0;
}
function endTurn(roomCode, socketId) {
    const room = rooms.get(roomCode);
    if (!room)
        return { error: 'Room not found' };
    const { gameState } = room;
    if (gameState.phase !== 'playing')
        return { error: 'Game not in progress' };
    if (!gameState.currentClue)
        return { error: 'No clue has been given yet' };
    const player = gameState.players.find((p) => p.id === socketId);
    if (!player)
        return { error: 'Player not found' };
    if (player.team !== gameState.currentTeam)
        return { error: 'It is not your team\'s turn' };
    if (player.role !== 'operative')
        return { error: 'Only operatives can end the turn' };
    endTurnInternal(gameState);
    return { room };
}
function newGame(roomCode, socketId, customWords) {
    return startGame(roomCode, socketId, customWords);
}
function handleDisconnect(socketId) {
    for (const room of rooms.values()) {
        const player = room.gameState.players.find((p) => p.id === socketId);
        if (player) {
            player.connected = false;
            const timer = setTimeout(() => {
                room.gameState.players = room.gameState.players.filter((p) => p.id !== socketId);
                room.disconnectTimers.delete(socketId);
                if (room.gameState.players.length === 0) {
                    rooms.delete(room.code);
                }
                else if (room.hostId === socketId) {
                    const nextPlayer = room.gameState.players.find((p) => p.connected);
                    if (nextPlayer) {
                        room.hostId = nextPlayer.id;
                        room.gameState.hostId = nextPlayer.id;
                    }
                }
            }, 10 * 60 * 1000); // 10 minutes
            room.disconnectTimers.set(socketId, timer);
            break;
        }
    }
}
function getClientViewForPlayer(room, socketId) {
    const player = room.gameState.players.find((p) => p.id === socketId) ?? null;
    return getClientView(room.gameState, player);
}
function getClientViewForAll(room) {
    const views = new Map();
    for (const player of room.gameState.players) {
        if (player.connected) {
            views.set(player.id, getClientView(room.gameState, player));
        }
    }
    return views;
}
