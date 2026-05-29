export function WeeklyChart({
  data
}: {
  data: Array<{ day: string; value: number }>;
}) {
  const max = Math.max(...data.map((item) => item.value), 1);

  return (
    <div className="flex h-64 items-end gap-4">
      {data.map((item) => (
        <div key={item.day} className="flex flex-1 flex-col items-center gap-3">
          <div className="flex h-full w-full items-end">
            <div
              className="w-full rounded-t-lg bg-[linear-gradient(180deg,rgba(20,184,166,0.18),rgba(14,165,233,0.95))] shadow-[0_18px_30px_rgba(20,184,166,0.16)]"
              style={{ height: `${(item.value / max) * 100}%` }}
            />
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-slate-700">{item.day}</p>
            <p className="text-xs text-slate-400">{item.value} atend.</p>
          </div>
        </div>
      ))}
    </div>
  );
}
