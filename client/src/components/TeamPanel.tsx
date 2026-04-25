import { useGameStore, type Team } from '../store/gameStore';

interface Props {
  team: Team;
}

export default function TeamPanel({ team }: Props) {
  const { gameState, mySocketId } = useGameStore();
  if (!gameState) return null;

  const players = gameState.players.filter((p) => p.team === team);
  const isActive = gameState.currentTeam === team;
  const color = team === 'red' ? 'text-red-400 border-red-500/30' : 'text-blue-400 border-blue-500/30';
  const activeBg = team === 'red' ? 'bg-red-900/20' : 'bg-blue-900/20';

  return (
    <div className={`panel ${color} ${isActive ? activeBg : ''} border space-y-2`}>
      <h3 className={`text-xs font-bold uppercase tracking-widest ${color.split(' ')[0]}`}>
        {team} Team {isActive && <span className="text-yellow-400">●</span>}
      </h3>
      {players.length === 0 && (
        <p className="text-white/20 text-xs italic">No players</p>
      )}
      {players.map((p) => (
        <div key={p.id} className="flex items-center gap-2">
          <span className={`w-1.5 h-1.5 rounded-full ${p.connected ? 'bg-green-400' : 'bg-gray-600'}`} />
          <span className="text-sm text-white/80 flex-1 truncate">
            {p.name}
            {p.id === mySocketId && <span className="text-yellow-400 ml-1 text-xs">(you)</span>}
          </span>
          {p.role && (
            <span className={`text-xs px-1.5 py-0.5 rounded border ${
              p.role === 'spymaster'
                ? 'border-yellow-600/40 text-yellow-400 bg-yellow-900/20'
                : 'border-white/10 text-white/40'
            }`}>
              {p.role === 'spymaster' ? '👁 SM' : 'OP'}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
