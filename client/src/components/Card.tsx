import { socket } from '../socket';
import { useGameStore, type ClientCard, type CardColor } from '../store/gameStore';

interface Props {
  card: ClientCard;
  roomCode: string;
}

const COLOR_CLASSES: Record<CardColor, string> = {
  red: 'bg-red-600 border-red-400 text-white shadow-red-900/50',
  blue: 'bg-blue-600 border-blue-400 text-white shadow-blue-900/50',
  neutral: 'bg-gray-500 border-gray-400 text-white shadow-gray-900/50',
  assassin: 'bg-gray-900 border-gray-700 text-gray-300 shadow-black/70',
};

const SPYMASTER_HINT: Record<CardColor, string> = {
  red: 'bg-red-200 border-red-300 text-red-900',
  blue: 'bg-blue-200 border-blue-300 text-blue-900',
  neutral: 'bg-gray-300 border-gray-400 text-gray-800',
  assassin: 'bg-gray-500 border-gray-600 text-gray-100',
};

export default function Card({ card, roomCode }: Props) {
  const { gameState, mySocketId, addToast } = useGameStore();
  const myPlayer = gameState?.players.find((p) => p.id === mySocketId);
  const isSpymaster = myPlayer?.role === 'spymaster';
  const isMyTurn = myPlayer?.team === gameState?.currentTeam;
  const canGuess =
    !card.revealed &&
    gameState?.phase === 'playing' &&
    isMyTurn &&
    myPlayer?.role === 'operative' &&
    !!gameState?.currentClue;

  const handleClick = () => {
    if (!canGuess) return;
    socket.emit('guess_card', { roomCode, cardId: card.id });
  };

  if (card.revealed) {
    const color = card.color as CardColor;
    return (
      <div
        className={`
          aspect-[5/3] flex items-center justify-center rounded-xl border
          shadow-lg animate-flip-in
          ${COLOR_CLASSES[color]}
        `}
      >
        <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-center px-2 text-shadow">
          {card.word}
        </span>
      </div>
    );
  }

  // Unrevealed
  const spymasterHint = isSpymaster && card.color ? SPYMASTER_HINT[card.color] : '';
  const baseClasses = isSpymaster && card.color
    ? spymasterHint
    : 'bg-[#e8d5b7] border-[#c8a96e]/60 text-[#2c1810]';

  return (
    <button
      onClick={handleClick}
      disabled={!canGuess}
      className={`
        aspect-[5/3] flex items-center justify-center rounded-xl border
        transition-all duration-150
        ${baseClasses}
        ${canGuess ? 'hover:opacity-80 hover:scale-[1.02] cursor-pointer active:scale-95 shadow-lg hover:shadow-xl' : 'cursor-default'}
        shadow-md
      `}
    >
      <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-center px-2">
        {card.word}
      </span>
    </button>
  );
}
