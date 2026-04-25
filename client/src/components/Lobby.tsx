import { useState } from 'react';
import { socket } from '../socket';
import { useGameStore } from '../store/gameStore';
import CategoryManager from './CategoryManager';
import RoleSelector from './RoleSelector';

type View = 'main' | 'categories' | 'waiting';

export default function Lobby() {
  const { playerName, setPlayerName, gameState, connected } = useGameStore();
  const [joinCode, setJoinCode] = useState('');
  const [view, setView] = useState<View>('main');
  const [nameInput, setNameInput] = useState(playerName);
  const [error, setError] = useState('');

  const handleCreate = () => {
    const name = nameInput.trim();
    if (!name) { setError('Enter your name first'); return; }
    setPlayerName(name);
    setError('');
    socket.emit('create_room', { playerName: name });
    setView('waiting');
  };

  const handleJoin = () => {
    const name = nameInput.trim();
    const code = joinCode.trim().toUpperCase();
    if (!name) { setError('Enter your name first'); return; }
    if (!code) { setError('Enter a room code'); return; }
    setPlayerName(name);
    setError('');
    socket.emit('join_room', { roomCode: code, playerName: name });
    setView('waiting');
  };

  // In a room — show room lobby
  if (gameState) {
    const myId = socket.id;
    const isHost = gameState.hostId === myId;
    const activeWords = useGameStore.getState().customCategories
      .filter((c) => c.active)
      .flatMap((c) => c.words);

    const handleStart = () => {
      socket.emit('start_game', {
        roomCode: gameState.roomCode,
        customWords: activeWords.length > 0 ? activeWords : undefined,
      });
    };

    const redPlayers = gameState.players.filter((p) => p.team === 'red');
    const bluePlayers = gameState.players.filter((p) => p.team === 'blue');
    const unassigned = gameState.players.filter((p) => !p.team);
    const myPlayer = gameState.players.find((p) => p.id === myId);

    const canStart =
      isHost &&
      redPlayers.some((p) => p.role === 'spymaster') &&
      bluePlayers.some((p) => p.role === 'spymaster') &&
      redPlayers.some((p) => p.role === 'operative') &&
      bluePlayers.some((p) => p.role === 'operative');

    if (view === 'categories') {
      return <CategoryManager onBack={() => setView('waiting')} />;
    }

    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-2xl space-y-4">
          <div className="text-center space-y-1">
            <h1 className="text-4xl font-black tracking-widest text-white uppercase">Codenames</h1>
            <div className="flex items-center justify-center gap-3">
              <span className="text-white/50 text-sm">Room</span>
              <span className="font-mono text-lg font-bold text-indigo-400 tracking-widest bg-indigo-900/30 px-3 py-1 rounded-lg border border-indigo-500/30">
                {gameState.roomCode}
              </span>
              <button
                onClick={() => navigator.clipboard.writeText(gameState.roomCode)}
                className="text-xs text-white/40 hover:text-white/70 transition-colors"
              >
                Copy
              </button>
            </div>
          </div>

          {/* Teams */}
          <div className="grid grid-cols-2 gap-4">
            <div className="panel border-red-500/30">
              <h3 className="text-red-400 font-bold uppercase text-xs tracking-widest mb-2">Red Team</h3>
              <ul className="space-y-1">
                {redPlayers.map((p) => (
                  <li key={p.id} className="text-sm text-white/80 flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${p.connected ? 'bg-green-400' : 'bg-gray-500'}`} />
                    {p.name}
                    {p.role && <span className="text-xs text-white/40 ml-auto">{p.role}</span>}
                  </li>
                ))}
                {redPlayers.length === 0 && <li className="text-white/30 text-xs italic">No players</li>}
              </ul>
            </div>
            <div className="panel border-blue-500/30">
              <h3 className="text-blue-400 font-bold uppercase text-xs tracking-widest mb-2">Blue Team</h3>
              <ul className="space-y-1">
                {bluePlayers.map((p) => (
                  <li key={p.id} className="text-sm text-white/80 flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${p.connected ? 'bg-green-400' : 'bg-gray-500'}`} />
                    {p.name}
                    {p.role && <span className="text-xs text-white/40 ml-auto">{p.role}</span>}
                  </li>
                ))}
                {bluePlayers.length === 0 && <li className="text-white/30 text-xs italic">No players</li>}
              </ul>
            </div>
          </div>

          {unassigned.length > 0 && (
            <div className="panel">
              <h3 className="text-white/50 font-bold uppercase text-xs tracking-widest mb-2">Unassigned</h3>
              <div className="flex flex-wrap gap-2">
                {unassigned.map((p) => (
                  <span key={p.id} className="text-sm text-white/70">
                    {p.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Role selector for this player */}
          <RoleSelector roomCode={gameState.roomCode} />

          {/* Actions */}
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => setView('categories')}
              className="btn-ghost text-sm"
            >
              ✨ Custom Categories
            </button>
            {isHost && (
              <button
                onClick={handleStart}
                disabled={!canStart}
                className="btn-primary px-8"
                title={canStart ? '' : 'Each team needs a spymaster and an operative'}
              >
                Start Game
              </button>
            )}
            {!isHost && (
              <span className="text-white/40 text-sm self-center">Waiting for host to start…</span>
            )}
          </div>

          {!canStart && isHost && (
            <p className="text-center text-xs text-white/30">
              Each team needs at least one spymaster and one operative to start.
            </p>
          )}
        </div>
      </div>
    );
  }

  // Pre-room landing
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <h1 className="text-5xl font-black tracking-widest text-white uppercase mb-2">Codenames</h1>
          <p className="text-white/40 text-sm">AI-powered word categories</p>
        </div>

        <div className="panel space-y-3">
          <div>
            <label className="text-xs text-white/50 uppercase tracking-widest mb-1 block">Your Name</label>
            <input
              className="input"
              placeholder="Enter your name"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              maxLength={20}
            />
          </div>

          {error && <p className="text-red-400 text-xs">{error}</p>}

          <button
            onClick={handleCreate}
            disabled={!connected}
            className="btn-primary w-full"
          >
            Create Room
          </button>

          <div className="relative flex items-center gap-2">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-white/30 text-xs">or join</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          <div className="flex gap-2">
            <input
              className="input font-mono uppercase tracking-widest"
              placeholder="ROOM CODE"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
              maxLength={12}
            />
            <button
              onClick={handleJoin}
              disabled={!connected}
              className="btn-ghost shrink-0"
            >
              Join
            </button>
          </div>
        </div>

        {!connected && (
          <p className="text-center text-xs text-white/30 animate-pulse">Connecting to server…</p>
        )}
      </div>
    </div>
  );
}
