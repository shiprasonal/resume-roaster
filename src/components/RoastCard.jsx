export default function RoastCard({ roast, level }) {
  return (
    <div className="p-5 rounded-xl bg-gradient-to-br from-orange-500/10 to-rose-500/10 border border-orange-500/30">
      <h3 className="font-semibold text-orange-400 mb-2">
        {level === "savage" ? "🔥 Savage Roast" : "😏 Gentle Roast"}
      </h3>
      <p className="text-slate-200 leading-relaxed">{roast}</p>
    </div>
  );
}