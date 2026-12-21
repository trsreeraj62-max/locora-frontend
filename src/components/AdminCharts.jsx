/**
 * Live database-driven SVG charts — zero hardcoded sample figures or growth percentages.
 */

export function PlaceStatsBarChart({ data = [], growth = null }) {
  const safeData = Array.isArray(data) ? data : []
  const maxVal = safeData.length > 0 ? Math.max(...safeData.map((d) => Number(d.count) || 0), 1) : 1
  const growthLabel = growth?.label || null
  const growthPercent = typeof growth?.percent === 'number' ? growth.percent : null

  return (
    <div className="chart-box card">
      <div className="chart-head">
        <div>
          <h4>Place Growth Statistics</h4>
          <span className="text-muted">Monthly verified submissions from database timestamps</span>
        </div>
        {growthLabel ? (
          <span
            className={`badge ${
              growthPercent !== null && growthPercent < 0
                ? 'badge-red'
                : growthPercent !== null && growthPercent > 0
                  ? 'badge-green'
                  : 'badge-neutral'
            }`}
          >
            {growthLabel}
          </span>
        ) : (
          <span className="badge badge-neutral">Insufficient data for growth %</span>
        )}
      </div>

      {safeData.length === 0 ? (
        <div className="state-box" style={{ padding: '28px 16px' }}>
          <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            No monthly verified place timestamps recorded yet.
          </p>
        </div>
      ) : (
        <div className="bar-chart">
          {safeData.map((item) => {
            const count = Number(item.count) || 0
            const pct = Math.round((count / maxVal) * 100)
            return (
              <div key={item.ym || item.month} className="bar-col" title={`${item.month}: ${count} verified`}>
                <span className="bar-value">{count}</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ height: `${Math.max(count > 0 ? 6 : 0, pct)}%` }} />
                </div>
                <span className="bar-label">{item.short_month || item.month}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function CategoryDonutChart({ data = [], totalActive = null }) {
  const safeData = Array.isArray(data) ? data.filter((d) => (Number(d.count) || 0) > 0) : []
  const computedTotal =
    typeof totalActive === 'number'
      ? totalActive
      : safeData.reduce((sum, d) => sum + (Number(d.count) || 0), 0)

  const segments = safeData.reduce(
    (acc, item) => {
      const share = computedTotal > 0 ? ((Number(item.count) || 0) / computedTotal) * 100 : 0
      const startPct = acc.cursor
      const endPct = startPct + share
      return {
        cursor: endPct,
        list: [...acc.list, `${item.color} ${startPct.toFixed(2)}% ${endPct.toFixed(2)}%`],
      }
    },
    { cursor: 0, list: [] },
  ).list

  return (
    <div className="chart-box card">
      <div className="chart-head">
        <div>
          <h4>Category Distribution</h4>
          <span className="text-muted">Live share of active places &amp; published events</span>
        </div>
        <span className="badge badge-neutral">{computedTotal} total</span>
      </div>

      {safeData.length === 0 || computedTotal === 0 ? (
        <div className="state-box" style={{ padding: '28px 16px' }}>
          <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            No active listings available for category distribution yet.
          </p>
        </div>
      ) : (
        <div className="donut-layout">
          <div
            className="donut-ring"
            style={{ background: `conic-gradient(${segments.join(', ')})` }}
            role="img"
            aria-label="Category distribution chart"
          >
            <div className="donut-hole">
              <strong>{computedTotal}</strong>
              <span>Active</span>
            </div>
          </div>

          <div className="donut-legend">
            {safeData.map((item) => (
              <div key={item.label} className="legend-row">
                <span className="legend-swatch" style={{ background: item.color }} />
                <span className="legend-name">{item.label}</span>
                <span className="text-muted" style={{ fontSize: '0.78rem' }}>{item.count}</span>
                <strong>{item.value}%</strong>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
