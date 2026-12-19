/**
 * Lightweight handcrafted SVG charts (fast on low-spec laptops, zero extra chart bundle).
 */

export function PlaceStatsBarChart({ data }) {
  const maxVal = Math.max(...data.map((d) => d.count), 1)
  return (
    <div className="chart-box card">
      <div className="chart-head">
        <div>
          <h4>Place Growth Statistics</h4>
          <span className="text-muted">Monthly verified submissions across Kerala</span>
        </div>
        <span className="badge badge-green">+24% this quarter</span>
      </div>

      <div className="bar-chart">
        {data.map((item) => {
          const pct = Math.round((item.count / maxVal) * 100)
          return (
            <div key={item.month} className="bar-col">
              <span className="bar-value">{item.count}</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ height: `${pct}%` }} />
              </div>
              <span className="bar-label">{item.month}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function CategoryDonutChart({ data }) {
  const total = data.reduce((sum, d) => sum + d.value, 0) || 1
  const segments = data.reduce((acc, item) => {
    const startPct = acc.cursor
    const endPct = startPct + (item.value / total) * 100
    return {
      cursor: endPct,
      list: [...acc.list, `${item.color} ${startPct}% ${endPct}%`],
    }
  }, { cursor: 0, list: [] }).list

  return (
    <div className="chart-box card">
      <div className="chart-head">
        <div>
          <h4>Category Distribution</h4>
          <span className="text-muted">Share of active listings</span>
        </div>
      </div>

      <div className="donut-layout">
        <div
          className="donut-ring"
          style={{ background: `conic-gradient(${segments.join(', ')})` }}
          role="img"
          aria-label="Category distribution chart"
        >
          <div className="donut-hole">
            <strong>{total}%</strong>
            <span>Mapped</span>
          </div>
        </div>

        <div className="donut-legend">
          {data.map((item) => (
            <div key={item.label} className="legend-row">
              <span className="legend-swatch" style={{ background: item.color }} />
              <span className="legend-name">{item.label}</span>
              <strong>{item.value}%</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
