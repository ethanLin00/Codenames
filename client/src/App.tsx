import { useEffect, useRef } from 'react';
import { socket } from './socket';
import { useGameStore, type ClientGameState } from './store/gameStore';
import Lobby from './components/Lobby';
import GameBoard from './components/GameBoard';
import WinScreen from './components/WinScreen';
import ToastContainer from './components/ToastContainer';

export default function App() {
  const { gameState, setMySocketId, setConnected, setGameState, addToast } = useGameStore();
  const prevPhaseRef = useRef<string | null>(null);

  useEffect(() => {
    socket.connect();

    socket.on('connect', () => {
      setMySocketId(socket.id ?? '');
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
      addToast({ message: 'Disconnected from server', type: 'error' });
    });

    socket.on('sync_state', (state: ClientGameState) => {
      setGameState(state);
    });

    socket.on('error', ({ message }: { message: string }) => {
      addToast({ message, type: 'error' });
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('sync_state');
      socket.off('error');
      socket.disconnect();
    };
  }, []);

  // Toast notifications on phase changes
  useEffect(() => {
    if (!gameState) return;
    const prev = prevPhaseRef.current;

    if (prev === 'lobby' && gameState.phase === 'playing') {
      addToast({ message: 'Game started! Good luck!', type: 'success' });
    }

    if (gameState.phase === 'game_over' && prev !== 'game_over') {
      addToast({ message: gameState.winReason ?? 'Game over!', type: 'info' });
    }

    prevPhaseRef.current = gameState.phase;
  }, [gameState?.phase]);

  const renderView = () => {
    if (!gameState || gameState.phase === 'lobby') return <Lobby />;
    if (gameState.phase === 'game_over') return (
      <div className="relative">
        <GameBoard />
        <WinScreen />
      </div>
    );
    return <GameBoard />;
  };

  return (
    <div className="min-h-screen bg-navy-800">
      {renderView()}
      <ToastContainer />
    </div>
  );
}
