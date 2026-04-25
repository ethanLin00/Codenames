import { socket } from '../socket';
import { useGameStore, type Team, type Role } from '../store/gameStore';

interface Props {
  roomCode: string;
}

const ROLES: { team: Team; role: Role; label: string; color: string; border: string }[] = [
  { team: 'red', role: 'spymaster', label: 'Red Spymaster', color: 'bg-red-900/60 hover:bg-red-800/80', border: 'border-red-500/50' },
  { team: 'red', role: 'operative', label: 'Red Operative', color: 'bg-red-900/40 hover:bg-red-800/60', border: 'border-red-500/30' },
  { team: 'blue', role: 'spymaster', label: 'Blue Spymaster', color: 'bg-blue-900/60 hover:bg-blue-800/80', border: 'border-blue-500/50' },
  { team: 'blue', role: 'operative', label: 'Blue Operative', color: 'bg-blue-900/40 hover:bg-blue-800/60', border: 'border-blue-500/30' },
];

export default function RoleSelector({ roomCode }: Props) {
  const { gameState, mySocketId } = useGameStore();
  const myPlayer = gameState?.players.find((p) => p.id === mySocketId);

  const selectRole = (team: Team, role: Role) => {
    socket.emit('select_role', { roomCode, team, role });
  };

  const isOccupied = (team: Team, role: Role) =>
    role === 'spymaster' &&
    gameState?.players.some((p) => p.team === team && p.role === 'spymaster' && p.id !== mySocketId);

  const isMyRole = (team: Team, role: Role) =>
    myPlayer?.team === team && myPlayer?.role === role;

  return (
    <div className="panel">
      <h3 className="text-white/60 text-xs uppercase tracking-widest font-bold mb-3">Choose Your Role</h3>
      <div className="grid grid-cols-2 gap-2">
        {ROLES.map(({ team, role, label, color, border }) => {
          const occupied = isOccupied(team, role);
          const mine = isMyRole(team, role);
          return (
            <button
              key={`${team}-${role}`}
              onClick={() => selectRole(team, role)}
              disabled={!!occupied}
              className={`
                relative px-3 py-3 rounded-lg border text-sm font-semibold text-left transition-all
                ${color} ${border}
                ${mine ? 'ring-2 ring-white/50' : ''}
                ${occupied ? 'opacity-40 cursor-not-allowed' : ''}
              `}
            >
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${team === 'red' ? 'bg-red-400' : 'bg-blue-400'}`} />
                <span className="text-white">{label}</span>
              </div>
              {role === 'spymaster' && (
                <p className="text-xs text-white/40 mt-1 pl-4">Sees all card colors</p>
              )}
              {role === 'operative' && (
                <p className="text-xs text-white/40 mt-1 pl-4">Guesses the words</p>
              )}
              {occupied && (
                <span className="absolute top-1 right-2 text-xs text-white/30">Taken</span>
              )}
              {mine && (
                <span className="absolute top-1 right-2 text-xs text-yellow-400">✓ You</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
