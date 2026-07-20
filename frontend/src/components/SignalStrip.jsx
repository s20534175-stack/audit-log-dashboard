const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

/**
 * Signature visual: a thin strip across the top of the page that reflects
 * the severity distribution of the *currently filtered* result set, like a
 * SOC monitoring wall. Purely derived from live data, not decoration.
 */
export default function SignalStrip({ counts, total }) {
  const hasData = total > 0;
  return (
    <>
      <div className="signal-strip">
        {hasData ? (
          SEVERITIES.map((sev) => {
            const pct = ((counts[sev] || 0) / total) * 100;
            if (pct === 0) return null;
            return <div key={sev} className={`signal-seg ${sev}`} style={{ flexBasis: `${pct}%` }} />;
          })
        ) : (
          <div style={{ flex: 1, background: 'var(--border)' }} />
        )}
      </div>
      <div className="signal-legend">
        {SEVERITIES.map((sev) => (
          <span key={sev} className="signal-legend-item">
            <span className={`dot ${sev}`} />
            {sev} · {counts[sev] || 0}
          </span>
        ))}
      </div>
    </>
  );
}
