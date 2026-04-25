import { useGameStore } from '../store/gameStore';
import Card from './Card';
import CluePanel from './CluePanel';
import Scoreboard from './Scoreboard';
import TeamPanel from './TeamPanel';
import SpymasterOverlay from './SpymasterOverlay';

export default function GameBoard() {
  const { gameState, mySocketId } = useGameStore();
  if (!gameState) return null;

  const myPlayer = gameState.players.find((p) => p.id === mySocketId);
  const isSpymaster = myPlayer?.role === 'spymaster';

  const rows: typeof gameState.cards[] = [];
  for (let i = 0; i < 5; i++) {
    rows.push(gameState.cards.slice(i * 5, i * 5 + 5));
  }

  return (
    <div className="min-h-screen flex flex-col bg-navy-800">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
        <h1 className="text-xl font-black tracking-widest uppercase text-white">Codenames</h1>
        <div className="flex items-center gap-3 text-xs text-white/40">
          <span className="font-mono text-indigo-400 tracking-widest">{gameState.roomCode}</span>
          {myPlayer && (
            <span className={`px-2 py-0.5 rounded border text-xs ${
              myPlayer.team === 'red' ? 'border-red-500/30 text-red-400' : 'border-blue-500/30 text-blue-400'
            }`}>
              {myPlayer.team?.toUpperCase()} {myPlayer.role?.toUpperCase()}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 gap-4 p-4 overflow-hidden">
        {/* Left sidebar */}
        <div className="w-44 shrink-0 space-y-3 overflow-y-auto">
          <Scoreboard />
          <TeamPanel team="red" />
          <TeamPanel team="blue" />
          {isSpymaster && <SpymasterOverlay />}
        </div>

        {/* Main board */}
        <div className="flex-1 flex flex-col gap-3">
          <CluePanel roomCode={gameState.roomCode} />

          <div className="flex-1 grid gap-2" style={{ gridTemplateRows: 'repeat(5, 1fr)' }}>
            {rows.map((row, ri) => (
              <div key={ri} className="grid grid-cols-5 gap-2">
                {row.map((card) => (
                  <Card key={card.id} card={card} roomCode={gameState.roomCode} />
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Right sidebar — game log */}
        <div className="w-44 shrink-0 panel overflow-y-auto">
          <h3 className="text-xs uppercase tracking-widest text-white/40 font-bold mb-2">Game Log</h3>
          <div className="space-y-1">
            {gameState.gameLog.length === 0 && (
              <p className="text-white/20 text-xs italic">No actions yet</p>
            )}
            {[...gameState.gameLog].reverse().map((entry, i) => (
              <div key={i} className="text-xs space-y-0.5">
                <span className={`font-bold uppercase text-[10px] tracking-widest block ${
                  entry.team === 'red' ? 'text-red-400' : entry.team === 'blue' ? 'text-blue-400' : 'text-white/40'
                }`}>
                  {entry.type === 'clue' ? '💡' : entry.type === 'guess' ? '→' : entry.type === 'game_over' ? '🏆' : '↩'}
                  {' '}{entry.team?.toUpperCase() ?? ''}
                </span>
                <span className="text-white/70 pl-3 block">{entry.content}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
