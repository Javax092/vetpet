export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-2 rounded-full bg-slate-100">
      <div className="h-2 rounded-full bg-[linear-gradient(90deg,var(--color-primary),var(--color-accent))]" style={{ width: `${value}%` }} />
    </div>
  );
}
