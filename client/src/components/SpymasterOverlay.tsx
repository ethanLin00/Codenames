import { useGameStore, type CardColor } from '../store/gameStore';

const DOT_COLOR: Record<CardColor, string> = {
  red: 'bg-red-500',
  blue: 'bg-blue-500',
  neutral: 'bg-gray-500',
  assassin: 'bg-black border border-gray-600',
};

export default function SpymasterOverlay() {
  const { gameState, mySocketId } = useGameStore();
  if (!gameState) return null;

  const myPlayer = gameState.players.find((p) => p.id === mySocketId);
  if (myPlayer?.role !== 'spymaster') return null;

  const rows: typeof gameState.cards[] = [];
  for (let i = 0; i < 5; i++) {
    rows.push(gameState.cards.slice(i * 5, i * 5 + 5));
  }

  return (
    <div className="panel bg-navy-900/80">
      <p className="text-xs text-yellow-400 font-bold uppercase tracking-widest mb-2 text-center">
        👁 Spymaster Key
      </p>
      <div className="space-y-1">
        {rows.map((row, ri) => (
          <div key={ri} className="flex gap-1 justify-center">
            {row.map((card) => {
              const color = card.color as CardColor | null;
              return (
                <div
                  key={card.id}
                  className={`
                    w-8 h-5 rounded flex items-center justify-center text-[8px] font-bold
                    ${color ? DOT_COLOR[color] : 'bg-gray-700'}
                    ${card.revealed ? 'opacity-30' : 'opacity-100'}
                  `}
                  title={card.word}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex gap-3 justify-center mt-2 text-[9px] text-white/40">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" />Red</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" />Blue</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-gray-500" />Neutral</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-black border border-gray-600" />Death</span>
      </div>
    </div>
  );
}
