import { useState } from "react";

export default function BulletRewrites({ rewrites }) {
  const [copiedIndex, setCopiedIndex] = useState(null);

  const handleCopy = async (text, index) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 1500);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <h3 className="font-semibold text-lg">Bullet Point Upgrades</h3>

      {rewrites.map((r, i) => (
        <div
          key={i}
          className="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden"
        >
          <div className="grid md:grid-cols-2">
            <div className="p-4 bg-rose-500/5 border-b md:border-b-0 md:border-r border-slate-800">
              <p className="text-xs font-semibold text-rose-400 mb-1">BEFORE</p>
              <p className="text-sm text-slate-300 line-through decoration-rose-500/50">
                {r.original}
              </p>
            </div>

            <div className="p-4 bg-emerald-500/5">
              <p className="text-xs font-semibold text-emerald-400 mb-1">
                AFTER
              </p>
              <p className="text-sm text-slate-100">{r.improved}</p>
              <button
                onClick={() => handleCopy(r.improved, i)}
                className="mt-2 text-xs text-indigo-400 hover:text-indigo-300"
              >
                {copiedIndex === i ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>

          <p className="px-4 py-2 text-xs text-slate-400 bg-slate-950/50">
            Why: {r.reason}
          </p>
        </div>
      ))}
    </div>
  );
}