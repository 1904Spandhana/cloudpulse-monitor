const TimingSegment = ({ label, val, totalMs, color }) => {
  if (val <= 0 || totalMs <= 0) return null;
  return (
    <div
      key={label}
      style={{
        width: `${Math.max((val / totalMs) * 100, 3)}%`,
      }}
      className={color}
      title={`${label}: ${val}ms`}
    />
  );
};

const TIMINGS = [
  { label: 'DNS', key: 'dns', color: 'bg-sky-400' },
  { label: 'TCP', key: 'tcp', color: 'bg-amber-400' },
  { label: 'SSL', key: 'tls', color: 'bg-purple-400' },
  { label: 'Server', key: 'ttfb', color: 'bg-indigo-400' },
  { label: 'Download', key: 'download', color: 'bg-emerald-400' },
];

export default function DiagnosisCard({ latestLog }) {
  if (!latestLog) return null;

  const timings = latestLog.timings || {};
  const totalMs = latestLog.responseTimeMs || 0;

  return (
    <div className="pt-4 border-t border-slate-800 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Last Check Diagnosis
        </p>
        <span className="text-xs text-slate-400">
          Total: {totalMs} ms
        </span>
      </div>

      <p className="text-sm text-slate-200 bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
        {latestLog.diagnosis || 'No diagnosis recorded yet.'}
      </p>

      {timings && totalMs > 0 && (
        <div className="space-y-2">
          <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-800">
            {TIMINGS.map((seg) => (
              <TimingSegment
                key={seg.label}
                label={seg.label}
                val={timings[seg.key]}
                totalMs={totalMs}
                color={seg.color}
              />
            ))}
          </div>

          <div className="flex flex-wrap gap-3 text-xs text-slate-400">
            {TIMINGS.map(({ label, key, color }) => (
              <span key={label} className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${color}`} />
                {label}: {timings[key]}ms
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}