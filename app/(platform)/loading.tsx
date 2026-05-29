function SkeletonCard({ className = "" }: { className?: string }) {
  return <div className={`skeleton-soft rounded-lg border border-white/70 bg-white/80 ${className}`} />;
}

export default function PlatformLoading() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(20,184,166,0.12),transparent_24%),radial-gradient(circle_at_top_right,rgba(14,165,233,0.11),transparent_26%),linear-gradient(180deg,#f8fafc_0%,#ffffff_100%)]">
      <div className="mx-auto flex max-w-[1600px] gap-6 px-4 py-4 md:px-6">
        <div className="hidden w-[248px] shrink-0 lg:block">
          <SkeletonCard className="h-[calc(100vh-2rem)]" />
        </div>
        <main className="min-w-0 flex-1 space-y-6 pb-24 lg:pb-8">
          <SkeletonCard className="h-32" />
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SkeletonCard className="h-40" />
            <SkeletonCard className="h-40" />
            <SkeletonCard className="h-40" />
            <SkeletonCard className="h-40" />
          </section>
          <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <SkeletonCard className="h-[420px]" />
            <SkeletonCard className="h-[420px]" />
          </section>
        </main>
      </div>
    </div>
  );
}
