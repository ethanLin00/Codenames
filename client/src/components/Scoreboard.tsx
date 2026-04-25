import { useGameStore } from '../store/gameStore';

export default function Scoreboard() {
  const gameState = useGameStore((s) => s.gameState);
  if (!gameState) return null;

  const { redRemaining, blueRemaining, firstTeam, currentTeam } = gameState;
  const redTotal = firstTeam === 'red' ? 9 : 8;
  const blueTotal = firstTeam === 'blue' ? 9 : 8;
  const redRevealed = redTotal - redRemaining;
  const blueRevealed = blueTotal - blueRemaining;

  return (
    <div className="panel space-y-3">
      {/* Red team */}
      <div className={`space-y-1 ${currentTeam === 'red' ? 'opacity-100' : 'opacity-60'}`}>
        <div className="flex justify-between items-center">
          <span className="text-red-400 text-xs font-bold uppercase tracking-widest flex items-center gap-1">
            {currentTeam === 'red' && <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />}
            Red Team
          </span>
          <span className="text-red-300 font-bold text-sm">{redRemaining} left</span>
        </div>
        <div className="h-2.5 bg-navy-900 rounded-full overflow-hidden">
          <div
            className="h-full bg-red-500 rounded-full transition-all duration-500"
            style={{ width: `${(redRevealed / redTotal) * 100}%` }}
          />
        </div>
        <div className="flex gap-1">
          {Array.from({ length: redTotal }).map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                i < redRevealed ? 'bg-red-500' : 'bg-red-900/40'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Blue team */}
      <div className={`space-y-1 ${currentTeam === 'blue' ? 'opacity-100' : 'opacity-60'}`}>
        <div className="flex justify-between items-center">
          <span className="text-blue-400 text-xs font-bold uppercase tracking-widest flex items-center gap-1">
            {currentTeam === 'blue' && <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />}
            Blue Team
          </span>
          <span className="text-blue-300 font-bold text-sm">{blueRemaining} left</span>
        </div>
        <div className="h-2.5 bg-navy-900 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-500 rounded-full transition-all duration-500"
            style={{ width: `${(blueRevealed / blueTotal) * 100}%` }}
          />
        </div>
        <div className="flex gap-1">
          {Array.from({ length: blueTotal }).map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                i < blueRevealed ? 'bg-blue-500' : 'bg-blue-900/40'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
