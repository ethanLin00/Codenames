import { socket } from '../socket';
import { useGameStore } from '../store/gameStore';

export default function WinScreen() {
  const { gameState, mySocketId, customCategories } = useGameStore();
  if (!gameState || gameState.phase !== 'game_over') return null;

  const { winner, winReason, hostId, roomCode } = gameState;
  const isHost = mySocketId === hostId;
  const activeWords = customCategories.filter((c) => c.active).flatMap((c) => c.words);

  const handleNewGame = () => {
    socket.emit('new_game', {
      roomCode,
      customWords: activeWords.length > 0 ? activeWords : undefined,
    });
  };

  const winColor = winner === 'red' ? 'text-red-400' : 'text-blue-400';
  const bgColor = winner === 'red' ? 'from-red-900/80' : 'from-blue-900/80';

  return (
    <div className={`fixed inset-0 bg-gradient-to-b ${bgColor} to-navy-800/95 flex items-center justify-center z-40 backdrop-blur-sm`}>
      <div className="text-center space-y-6 p-8 max-w-md">
        <div className="space-y-2">
          <div className="text-6xl">🎉</div>
          <h2 className={`text-5xl font-black uppercase tracking-widest ${winColor}`}>
            {winner?.toUpperCase()} WINS!
          </h2>
          <p className="text-white/60 text-lg">{winReason}</p>
        </div>

        {/* Final log — last few entries */}
        <div className="panel text-left space-y-1 max-h-40 overflow-y-auto">
          {gameState.gameLog.slice(-8).map((entry, i) => (
            <div key={i} className="text-xs flex gap-2 items-start">
              <span className={`font-bold uppercase shrink-0 ${entry.team === 'red' ? 'text-red-400' : entry.team === 'blue' ? 'text-blue-400' : 'text-white/50'}`}>
                {entry.team?.toUpperCase() ?? 'SYS'}
              </span>
              <span className={`${entry.type === 'game_over' ? 'text-yellow-300' : 'text-white/70'}`}>
                {entry.content}
              </span>
            </div>
          ))}
        </div>

        <div className="flex gap-3 justify-center">
          {isHost ? (
            <button onClick={handleNewGame} className="btn-primary px-8 py-3 text-base">
              Play Again
            </button>
          ) : (
            <p className="text-white/40">Waiting for host to start a new game…</p>
          )}
        </div>
      </div>
    </div>
  );
}
