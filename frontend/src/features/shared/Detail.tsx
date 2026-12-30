import { useCallback, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../../lib/api";
import { formatMoney, formatPercent, normalizeWebsite } from "../../lib/format";
import { formatDate } from "../../lib/date";
import Modal from "../../components/Modal";

type DetailProps = { kind: "organization" | "contact" | "deal" };
type DetailLink = { id: number; name: string };
type TimelineEntry = {
  id: number;
  type: string;
  description: string;
  happened_at?: string;
  done: boolean;
  created_by_name?: string;
  updated_by_name?: string;
};
type DetailData = {
  id: number;
  name: string;
  website?: string | null;
  industry?: string | null;
  notes?: string | null;
  contacts?: DetailLink[];
  deals?: DetailLink[];
  job_title?: string | null;
  email?: string | null;
  phone?: string | null;
  organization?: DetailLink | null;
  status?: string;
  timeline?: TimelineEntry[];
  main_contact?: DetailLink | null;
  stage?: string;
  value_usd?: number;
  probability?: number;
  expected_close_date?: string | null;
  actual_close_date?: string | null;
  created_by_name?: string;
  updated_by_name?: string;
};
export default function Detail({ kind }: DetailProps) {
  const { id } = useParams();
  const [data, setData] = useState<DetailData>();
  const [activity, setActivity] = useState(false);
  const load = useCallback(
    () => api<DetailData>(`/${kind}s/${id}`).then(setData),
    [kind, id],
  );
  useEffect(() => {
    load();
  }, [load]);
  const logActivity = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const payload = {
      type: String(form.get("type")),
      description: String(form.get("description")),
      happened_at: `${String(form.get("happened_at"))}T${String(form.get("happened_time") || "12:00")}:00`,
      follow_up_date: String(form.get("follow_up_date") || "") || null,
      done: form.get("done") === "on",
      contact_id: kind === "contact" ? Number(id) : null,
      deal_id: kind === "deal" ? Number(id) : null,
    };
    await api("/activities", { method: "POST", body: JSON.stringify(payload) });
    setActivity(false);
    load();
  };
  if (!data)
    return <div className="loading-grid" aria-label="Loading details" />;
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <Link className="back-link" to={`/${kind}s`}>
            ← All {kind}s
          </Link>
          <h1>{data.name}</h1>
        </div>
        {(kind === "contact" || kind === "deal") && (
          <button className="button primary" onClick={() => setActivity(true)}>
            Log activity
          </button>
        )}
      </header>
      {kind === "organization" && (
        <section className="detail-grid">
          <article className="panel summary-card">
            <h2>Organization</h2>
            {data.website && (
              <p>
                <a
                  href={normalizeWebsite(data.website) || undefined}
                  target="_blank"
                  rel="noreferrer"
                >
                  {data.website}
                </a>
              </p>
            )}
            <p>{data.industry || "Industry not set"}</p>
            <p>{data.notes || "No notes"}</p>
            <p className="attribution">
              Added by {data.created_by_name || "Accountable"}
              <br />
              Last changed by {data.updated_by_name || "Accountable"}
            </p>
          </article>
          <article className="panel">
            <h2>Contacts</h2>
            {data.contacts?.map((row) => (
              <Link
                className="detail-link"
                key={row.id}
                to={`/contacts/${row.id}`}
              >
                {row.name}
              </Link>
            ))}
            {data.contacts?.length === 0 && <p>No linked contacts</p>}
          </article>
          <article className="panel">
            <h2>Deals</h2>
            {data.deals?.map((row) => (
              <Link
                className="detail-link"
                key={row.id}
                to={`/deals/${row.id}`}
              >
                {row.name}
              </Link>
            ))}
            {data.deals?.length === 0 && <p>No linked deals</p>}
          </article>
        </section>
      )}
      {kind === "contact" && (
        <section className="detail-grid">
          <article className="panel summary-card">
            <h2>Contact</h2>
            <p>{data.job_title || "Job title not set"}</p>
            <p>{data.email || "Email not set"}</p>
            <p>{data.phone || "Phone not set"}</p>
            {data.organization && (
              <Link to={`/organizations/${data.organization.id}`}>
                {data.organization.name}
              </Link>
            )}
            {data.status && (
              <span className={`badge ${data.status.toLowerCase()}`}>
                {data.status}
              </span>
            )}
            <p className="attribution">
              Added by {data.created_by_name || "Accountable"}
              <br />
              Last changed by {data.updated_by_name || "Accountable"}
            </p>
          </article>
          <article className="panel timeline">
            <h2>Timeline</h2>
            {data.timeline?.map((row) => (
              <div className="timeline-row" key={row.id}>
                <time>{formatDate(row.happened_at?.slice(0, 10))}</time>
                <strong>{row.description}</strong>
                <span>
                  {row.type}
                  {row.done ? " · Done" : ""}
                  {row.created_by_name
                    ? ` · Added by ${row.created_by_name}`
                    : ""}
                  {row.updated_by_name
                    ? ` · Changed by ${row.updated_by_name}`
                    : ""}
                </span>
              </div>
            ))}
            {data.timeline?.length === 0 && <p>No activity yet</p>}
          </article>
        </section>
      )}
      {kind === "deal" && (
        <section className="detail-grid">
          <article className="panel summary-card">
            <h2>Deal</h2>
            {data.organization && (
              <Link to={`/organizations/${data.organization.id}`}>
                {data.organization.name}
              </Link>
            )}
            <p>
              Main contact:{" "}
              {data.main_contact ? (
                <Link to={`/contacts/${data.main_contact.id}`}>
                  {data.main_contact.name}
                </Link>
              ) : (
                "Not set"
              )}
            </p>
            {data.value_usd !== undefined && data.probability !== undefined && (
              <p>
                {data.stage} · {formatMoney(data.value_usd)} ·{" "}
                {formatPercent(data.probability)}
              </p>
            )}
            <p>
              {formatDate(data.actual_close_date || data.expected_close_date)}
            </p>
            <p className="attribution">
              Added by {data.created_by_name || "Accountable"}
              <br />
              Last changed by {data.updated_by_name || "Accountable"}
            </p>
          </article>
          <article className="panel timeline">
            <h2>Timeline</h2>
            {data.timeline?.map((row) => (
              <div className="timeline-row" key={row.id}>
                <time>{formatDate(row.happened_at?.slice(0, 10))}</time>
                <strong>{row.description}</strong>
                <span>
                  {row.type}
                  {row.done ? " · Done" : ""}
                  {row.created_by_name
                    ? ` · Added by ${row.created_by_name}`
                    : ""}
                  {row.updated_by_name
                    ? ` · Changed by ${row.updated_by_name}`
                    : ""}
                </span>
              </div>
            ))}
            {data.timeline?.length === 0 && <p>No activity yet</p>}
          </article>
        </section>
      )}
      {activity && (
        <Modal title="Log activity" onClose={() => setActivity(false)}>
          <form onSubmit={logActivity} className="form">
            <label>
              Type
              <select name="type">
                <option>Note</option>
                <option>Call</option>
                <option>Email</option>
              </select>
            </label>
            <label>
              Description <b>*</b>
              <textarea name="description" required />
            </label>
            <label>
              Happened at date
              <input
                name="happened_at"
                type="date"
                defaultValue={new Date().toISOString().slice(0, 10)}
                required
              />
            </label>
            <label>
              Time
              <input name="happened_time" type="time" defaultValue="12:00" />
            </label>
            <label>
              Follow-up date
              <input name="follow_up_date" type="date" />
            </label>
            <label className="checkbox">
              <input name="done" type="checkbox" />
              Mark done
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="button secondary"
                onClick={() => setActivity(false)}
              >
                Cancel
              </button>
              <button className="button primary">Save activity</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
