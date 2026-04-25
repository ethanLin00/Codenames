import { useState } from 'react';
import { useGameStore, type CustomCategory } from '../store/gameStore';

interface Props {
  onBack: () => void;
}

export default function CategoryManager({ onBack }: Props) {
  const { customCategories, addCustomCategory, removeCustomCategory, toggleCategoryActive } = useGameStore();
  const [categoryName, setCategoryName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pendingCategory, setPendingCategory] = useState<{ name: string; words: string[] } | null>(null);

  const handleGenerate = async () => {
    const name = categoryName.trim();
    if (!name) { setError('Enter a category name'); return; }
    setError('');
    setLoading(true);
    setPendingCategory(null);
    try {
      const res = await fetch('/api/generate-words', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: name, count: 40 }),
      });
      const data = await res.json() as { words?: string[]; error?: string };
      if (!res.ok || !data.words) {
        throw new Error(data.error ?? 'Unknown error');
      }
      setPendingCategory({ name, words: data.words });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Generation failed');
    } finally {
      setLoading(false);
    }
  };

  const removeWord = (word: string) => {
    if (!pendingCategory) return;
    setPendingCategory({ ...pendingCategory, words: pendingCategory.words.filter((w) => w !== word) });
  };

  const handleSave = () => {
    if (!pendingCategory || pendingCategory.words.length < 5) {
      setError('Need at least 5 words to save');
      return;
    }
    addCustomCategory({ name: pendingCategory.name, words: pendingCategory.words, active: true });
    setPendingCategory(null);
    setCategoryName('');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-start p-6 pt-10 overflow-y-auto">
      <div className="w-full max-w-2xl space-y-5">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="btn-ghost text-sm">← Back</button>
          <h2 className="text-xl font-black uppercase tracking-widest text-white">Custom Categories</h2>
        </div>

        <p className="text-white/40 text-sm">
          Generate themed word lists using Claude AI. Up to 10 categories per session.
        </p>

        {/* Generator */}
        <div className="panel space-y-3">
          <label className="text-xs text-white/50 uppercase tracking-widest block">Category Name</label>
          <div className="flex gap-2">
            <input
              className="input flex-1"
              placeholder="e.g. 90s Hip-Hop, Kitchen Utensils, Greek Mythology"
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !loading && handleGenerate()}
              disabled={loading}
            />
            <button
              onClick={handleGenerate}
              disabled={loading || customCategories.length >= 10}
              className="btn-primary shrink-0"
            >
              {loading ? 'Generating…' : 'Generate'}
            </button>
          </div>
          {error && <p className="text-red-400 text-xs">{error}</p>}
          {customCategories.length >= 10 && (
            <p className="text-amber-400 text-xs">Maximum 10 categories reached. Remove one to add more.</p>
          )}
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="panel animate-pulse space-y-3">
            <div className="h-4 bg-white/10 rounded w-1/3" />
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 20 }).map((_, i) => (
                <div key={i} className="h-7 w-20 bg-white/10 rounded-full" />
              ))}
            </div>
          </div>
        )}

        {/* Pending category — editable chip grid */}
        {pendingCategory && !loading && (
          <div className="panel space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white">{pendingCategory.name}</h3>
              <span className="text-xs text-white/40">{pendingCategory.words.length} words — click to remove</span>
            </div>
            <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
              {pendingCategory.words.map((word) => (
                <button
                  key={word}
                  onClick={() => removeWord(word)}
                  className="px-3 py-1 rounded-full bg-indigo-900/60 border border-indigo-500/40 text-indigo-200 text-sm
                             hover:bg-red-900/60 hover:border-red-500/40 hover:text-red-200 transition-colors group"
                >
                  {word} <span className="opacity-0 group-hover:opacity-100 transition-opacity">✕</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-1 border-t border-white/10">
              <button onClick={() => setPendingCategory(null)} className="btn-ghost text-sm">
                Discard
              </button>
              <button onClick={handleSave} className="btn-primary text-sm">
                Save Category
              </button>
            </div>
          </div>
        )}

        {/* Saved categories */}
        {customCategories.length > 0 && (
          <div className="panel space-y-2">
            <h3 className="text-xs uppercase tracking-widest text-white/50 font-bold mb-1">Saved Categories</h3>
            {customCategories.map((cat: CustomCategory) => (
              <div
                key={cat.name}
                className="flex items-center gap-3 py-2 border-t border-white/5"
              >
                <button
                  onClick={() => toggleCategoryActive(cat.name)}
                  className={`w-10 h-5 rounded-full transition-colors relative shrink-0 ${
                    cat.active ? 'bg-indigo-500' : 'bg-white/20'
                  }`}
                >
                  <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform shadow ${
                    cat.active ? 'translate-x-5' : 'translate-x-0.5'
                  }`} />
                </button>
                <span className={`flex-1 text-sm ${cat.active ? 'text-white' : 'text-white/40'}`}>
                  {cat.name}
                </span>
                <span className="text-xs text-white/30">{cat.words.length} words</span>
                <button
                  onClick={() => removeCustomCategory(cat.name)}
                  className="text-white/20 hover:text-red-400 transition-colors text-xs"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-white/20 text-center">
          Active categories are mixed with the default word pool when a game starts.
        </p>
      </div>
    </div>
  );
}
