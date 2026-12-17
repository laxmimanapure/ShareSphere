import { useState } from 'react';
import { Star, X } from 'lucide-react';

export function RatingModal({ open, title, loading = false, onSubmit, onClose }) {
  const [score, setScore] = useState(5);
  const [comment, setComment] = useState('');

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ score, comment });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-stone-200 shadow-xl max-w-md w-full p-6"
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#161B18]">Rate this exchange</h3>
            <p className="text-xs text-stone-500 mt-0.5">{title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-stone-400 hover:text-stone-700 cursor-pointer"
            aria-label="Close rating modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-semibold text-[#161B18] mb-2">
            Your rating
          </label>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setScore(num)}
                className="p-1.5 rounded-lg hover:bg-amber-50 transition-colors cursor-pointer"
                aria-label={`Rate ${num} stars`}
              >
                <Star
                  className={`w-7 h-7 ${
                    num <= score ? 'fill-amber-400 text-amber-400' : 'text-stone-300'
                  }`}
                />
              </button>
            ))}
            <span className="ml-2 text-sm font-semibold text-stone-700">{score} / 5</span>
          </div>
        </div>

        <div className="mb-6">
          <label
            htmlFor="rating-comment"
            className="block text-sm font-semibold text-[#161B18] mb-1.5"
          >
            Comment (optional)
          </label>
          <textarea
            id="rating-comment"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="How was the communication, item condition, or return?"
            className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Submitting...' : 'Submit rating'}
          </button>
        </div>
      </form>
    </div>
  );
}
