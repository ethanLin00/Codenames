import { useState } from 'react';
import { socket } from '../socket';
import { useGameStore } from '../store/gameStore';

interface Props {
  roomCode: string;
}

export default function CluePanel({ roomCode }: Props) {
  const { gameState, mySocketId } = useGameStore();
  const [clueWord, setClueWord] = useState('');
  const [clueCount, setClueCount] = useState(1);

  if (!gameState || gameState.phase !== 'playing') return null;

  const myPlayer = gameState.players.find((p) => p.id === mySocketId);
  const isMyTurn = myPlayer?.team === gameState.currentTeam;
  const isSpymaster = myPlayer?.role === 'spymaster';
  const isMyTurnAsSpymaster = isMyTurn && isSpymaster;

  const handleSubmit = () => {
    const word = clueWord.trim();
    if (!word) return;
    socket.emit('give_clue', { roomCode, word, count: clueCount });
    setClueWord('');
    setClueCount(1);
  };

  const teamColor = gameState.currentTeam === 'red' ? 'text-red-400' : 'text-blue-400';
  const teamBg = gameState.currentTeam === 'red' ? 'bg-red-900/20 border-red-500/20' : 'bg-blue-900/20 border-blue-500/20';

  return (
    <div className={`panel ${teamBg} space-y-3`}>
      {/* Current clue display */}
      {gameState.currentClue ? (
        <div className="text-center space-y-1">
          <p className="text-xs text-white/40 uppercase tracking-widest">Current Clue</p>
          <div className="flex items-center justify-center gap-3">
            <span className={`text-2xl font-black uppercase tracking-widest ${teamColor}`}>
              {gameState.currentClue.word}
            </span>
            <span className={`text-3xl font-black ${teamColor}`}>
              {gameState.currentClue.count}
            </span>
          </div>
          <p className="text-xs text-white/40">
            {gameState.guessesRemaining} guess{gameState.guessesRemaining !== 1 ? 'es' : ''} remaining
          </p>
        </div>
      ) : (
        <div className="text-center">
          <p className="text-white/40 text-sm">
            <span className={`font-bold ${teamColor}`}>
              {gameState.currentTeam.toUpperCase()}
            </span>{' '}
            spymaster is thinking…
          </p>
        </div>
      )}

      {/* Spymaster input */}
      {isMyTurnAsSpymaster && !gameState.currentClue && (
        <div className="space-y-2 pt-1 border-t border-white/10">
          <p className="text-xs text-white/50 uppercase tracking-widest text-center">Give Your Clue</p>
          <div className="flex gap-2">
            <input
              className="input flex-1 uppercase tracking-widest font-bold"
              placeholder="ONE WORD"
              value={clueWord}
              onChange={(e) => setClueWord(e.target.value.toUpperCase().replace(/\s/g, ''))}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              maxLength={30}
            />
            <select
              className="input w-16 text-center"
              value={clueCount}
              onChange={(e) => setClueCount(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <button onClick={handleSubmit} disabled={!clueWord.trim()} className="btn-primary shrink-0">
              Give
            </button>
          </div>
        </div>
      )}

      {/* End turn button for operatives */}
      {isMyTurn && myPlayer?.role === 'operative' && gameState.currentClue && (
        <div className="text-center pt-1 border-t border-white/10">
          <button
            onClick={() => socket.emit('end_turn', { roomCode })}
            className="btn-ghost text-sm"
          >
            End Turn
          </button>
        </div>
      )}
    </div>
  );
}
