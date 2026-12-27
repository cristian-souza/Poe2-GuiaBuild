export default function GlobalLoading() {
  return (
    <div
      className="space-y-6 animate-pulse"
      role="status"
      aria-label="Carregando página"
    >
      <div className="h-32 rounded-2xl border border-white/10 bg-[#1b1b2b]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-52 rounded-xl border border-white/10 bg-[#232333]" />
        <div className="h-52 rounded-xl border border-white/10 bg-[#232333]" />
        <div className="h-52 rounded-xl border border-white/10 bg-[#232333]" />
      </div>
    </div>
  );
}
