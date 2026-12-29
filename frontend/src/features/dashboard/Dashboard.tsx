import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { Plus } from "lucide-react";
import { api } from "../../lib/api";
import { formatMoney } from "../../lib/format";

type DashboardData = {
  won_revenue: {
    months: Array<{ month: string; key: string; won: number }>;
    total: number;
  };
  closed_deals: {
    months: Array<{ month: string; won_count: number; lost_count: number }>;
    won_count: number;
    lost_count: number;
  };
  open_pipeline: { count: number; value: number; expected: number };
  funnel: Array<{
    stage: string;
    value: number;
    expected: number;
    count: number;
  }>;
  recent_activity: Array<{
    id: number;
    type: string;
    description: string;
    happened_at: string;
    record_name: string;
    record_type: string;
    deal_id?: number;
    contact_id?: number;
  }>;
  upcoming: Array<{
    id: number;
    description: string;
    follow_up_date: string;
    record_name: string;
    record_type: string;
    deal_id?: number;
    contact_id?: number;
  }>;
  overdue: Array<{
    id: number;
    description: string;
    follow_up_date: string;
    record_name: string;
    record_type: string;
    deal_id?: number;
    contact_id?: number;
  }>;
};

export default function Dashboard() {
  const [data, setData] = useState<DashboardData>();
  const [error, setError] = useState("");
  const navigate = useNavigate();
  useEffect(() => {
    api<DashboardData>("/dashboard")
      .then(setData)
      .catch((err) => setError(String(err.detail ?? err)));
  }, []);
  if (error)
    return (
      <div className="page-error" role="alert">
        {error}
      </div>
    );
  if (!data)
    return (
      <div className="loading-grid" aria-label="Loading dashboard">
        <span />
        <span />
        <span />
        <span />
      </div>
    );
  const maxFunnel = Math.max(...data.funnel.map((item) => item.value), 1);
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Sales overview for the past 12 months</p>
        </div>
        <button className="button primary" onClick={() => navigate("/deals")}>
          <Plus size={17} />
          Add deal
        </button>
      </header>
      <section className="dashboard-grid">
        <article className="panel chart-panel">
          <div className="panel-title">
            <div>
              <h2>Won revenue</h2>
              <strong>{formatMoney(data.won_revenue.total)}</strong>
            </div>
          </div>
          <div
            className="chart-summary"
            aria-label={`Won revenue: ${formatMoney(data.won_revenue.total)} over 12 months`}
          >
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={data.won_revenue.months}>
                <CartesianGrid
                  stroke="var(--chart-grid)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "var(--chart-text)", fontSize: 11 }}
                />
                <YAxis
                  tickFormatter={(v) => `$${Number(v) / 1000}k`}
                  tick={{ fill: "var(--chart-text)", fontSize: 11 }}
                />
                <Tooltip
                  formatter={(v) => formatMoney(Number(v))}
                  contentStyle={{
                    background: "var(--chart-tooltip)",
                    border: "0",
                    borderRadius: "8px",
                    color: "var(--ink)",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="won"
                  stroke="var(--chart-information)"
                  strokeWidth={3}
                  dot={{ fill: "var(--chart-information)" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="panel chart-panel">
          <div className="panel-title">
            <div>
              <h2>Closed deals</h2>
              <strong>
                {data.closed_deals.won_count} won ·{" "}
                {data.closed_deals.lost_count} lost
              </strong>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.closed_deals.months}>
              <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
              <XAxis
                dataKey="month"
                tick={{ fill: "var(--chart-text)", fontSize: 11 }}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "var(--chart-text)", fontSize: 11 }}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--chart-tooltip)",
                  border: "0",
                  borderRadius: "8px",
                  color: "var(--ink)",
                }}
              />
              <Bar dataKey="won_count" name="Won" fill="var(--chart-won)" />
              <Bar dataKey="lost_count" name="Lost" fill="var(--chart-lost)" />
            </BarChart>
          </ResponsiveContainer>
        </article>
        <article className="panel funnel-panel">
          <div className="panel-title">
            <div>
              <h2>Pipeline funnel</h2>
              <strong>
                {formatMoney(data.open_pipeline.value)} ·{" "}
                {formatMoney(data.open_pipeline.expected)} expected
              </strong>
            </div>
          </div>
          <div className="funnel" aria-label="Open pipeline stage funnel">
            {data.funnel.map((item, index) => (
              <div
                className={`funnel-row funnel-${index}`}
                key={item.stage}
                style={{
                  width: `${Math.max(42, (item.value / maxFunnel) * 100)}%`,
                }}
              >
                <strong>{item.stage}</strong>
                <span>
                  {formatMoney(item.value)} · {formatMoney(item.expected)}{" "}
                  expected · {item.count}
                </span>
              </div>
            ))}
          </div>
        </article>
        <article className="panel summary-panel">
          <h2>Open pipeline</h2>
          <span className="big-number">{data.open_pipeline.count}</span>
          <p>open deals</p>
          <div className="summary-metrics">
            <div>
              <span>Value</span>
              <strong>{formatMoney(data.open_pipeline.value)}</strong>
            </div>
            <div>
              <span>Expected</span>
              <strong>{formatMoney(data.open_pipeline.expected)}</strong>
            </div>
          </div>
        </article>
        <article className="panel activity-panel">
          <h2>Recent activity</h2>
          {data.recent_activity.map((item) => (
            <Link
              className="activity-row"
              key={item.id}
              to={`/${item.record_type}/${item.deal_id ?? item.contact_id}`}
            >
              <span
                className={`activity-dot ${item.type === "StageChange" ? "stage" : ""}`}
              />
              <div>
                <strong>{item.record_name}</strong>
                <span>{item.description}</span>
              </div>
              <time>{new Date(item.happened_at).toLocaleDateString()}</time>
            </Link>
          ))}
        </article>
        <article className="panel tasks-panel">
          <h2>Upcoming</h2>
          {data.upcoming.map((item) => (
            <Link
              className="task-row"
              key={item.id}
              to={`/${item.record_type}/${item.deal_id ?? item.contact_id}`}
            >
              <strong>{item.record_name}</strong>
              <span>{item.description}</span>
              <time>{item.follow_up_date}</time>
            </Link>
          ))}
          {data.upcoming.length === 0 && (
            <p className="empty-text">No upcoming follow-ups</p>
          )}
          <h2>Overdue</h2>
          {data.overdue.map((item) => (
            <Link
              className="task-row overdue"
              key={item.id}
              to={`/${item.record_type}/${item.deal_id ?? item.contact_id}`}
            >
              <strong>{item.record_name}</strong>
              <span>{item.description}</span>
              <time>{item.follow_up_date}</time>
            </Link>
          ))}
          {data.overdue.length === 0 && (
            <p className="empty-text">No overdue follow-ups</p>
          )}
        </article>
      </section>
    </div>
  );
}
