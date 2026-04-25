import { useEffect } from 'react';
import { useGameStore, type Toast } from '../store/gameStore';

function ToastItem({ toast }: { toast: Toast }) {
  const removeToast = useGameStore((s) => s.removeToast);

  useEffect(() => {
    const t = setTimeout(() => removeToast(toast.id), 3500);
    return () => clearTimeout(t);
  }, [toast.id]);

  const colors: Record<Toast['type'], string> = {
    info: 'bg-indigo-700 border-indigo-500',
    success: 'bg-green-700 border-green-500',
    error: 'bg-red-700 border-red-500',
    warning: 'bg-amber-700 border-amber-500',
  };

  return (
    <div
      className={`${colors[toast.type]} border text-white text-sm px-4 py-3 rounded-lg shadow-xl animate-toast-in flex items-center gap-2 max-w-xs`}
    >
      <span className="flex-1">{toast.message}</span>
      <button
        onClick={() => removeToast(toast.id)}
        className="text-white/60 hover:text-white ml-2 text-xs"
      >
        ✕
      </button>
    </div>
  );
}

export default function ToastContainer() {
  const toasts = useGameStore((s) => s.toasts);

  return (
    <div className="fixed bottom-4 right-4 flex flex-col gap-2 z-50">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}
