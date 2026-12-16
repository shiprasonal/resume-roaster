export default function KeywordList({
  matched,
  missing,
  selected = [],
  onToggle,
  verified = [],
}) {
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
        <h3 className="font-semibold text-emerald-400 mb-3">
          Matched Keywords
        </h3>
        <div className="flex flex-wrap gap-2">
          {matched.map((k) => (
            <span
              key={k}
              className="px-2 py-1 text-xs rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30"
            >
              {k}
            </span>
          ))}
        </div>
      </div>

      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
        <h3 className="font-semibold text-rose-400 mb-1">Missing Keywords</h3>
        <p className="text-xs text-slate-400 mb-3">
          Select the skills you know, then verify them by taking the test.
        </p>
        <div className="flex flex-wrap gap-2">
          {missing.map((k) => {
            const isVerified = verified.includes(k);
            const isSelected = selected.includes(k);
            return (
              <button
                key={k}
                type="button"
                disabled={isVerified}
                onClick={() => onToggle && onToggle(k)}
                className={`px-2 py-1 text-xs rounded-full border transition ${
                  isVerified
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50 cursor-default"
                    : isSelected
                    ? "bg-indigo-500/30 text-indigo-200 border-indigo-400"
                    : "bg-rose-500/10 text-rose-300 border-rose-500/30 hover:bg-rose-500/20"
                }`}
              >
                {isVerified ? "✓ " : isSelected ? "● " : ""}
                {k}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}