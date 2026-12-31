import { useCallback, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../../lib/api";
import { formatMoney, formatPercent, normalizeWebsite } from "../../lib/format";
import { formatDate } from "../../lib/date";
import Modal from "../../components/Modal";
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation();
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
    return <div className="loading-grid" aria-label={t("detail.loading")} />;
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <Link className="back-link" to={`/${kind}s`}>
            ←{" "}
            {t("detail.all", {
              kind: t(
                `navigation.${kind === "organization" ? "organizations" : kind === "contact" ? "contacts" : "deals"}`,
              ),
            })}
          </Link>
          <h1>{data.name}</h1>
        </div>
        {(kind === "contact" || kind === "deal") && (
          <button className="button primary" onClick={() => setActivity(true)}>
            {t("detail.logActivity")}
          </button>
        )}
      </header>
      {kind === "organization" && (
        <section className="detail-grid">
          <article className="panel summary-card">
            <h2>{t("detail.organization")}</h2>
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
            <p>{data.industry || t("detail.industryNotSet")}</p>
            <p>{data.notes || t("common.noNotes")}</p>
            <p className="attribution">
              {t("detail.addedBy", {
                name: data.created_by_name || t("app.accountable"),
              })}
              <br />
              {t("detail.lastChangedBy", {
                name: data.updated_by_name || t("app.accountable"),
              })}
            </p>
          </article>
          <article className="panel">
            <h2>{t("common.contacts")}</h2>
            {data.contacts?.map((row) => (
              <Link
                className="detail-link"
                key={row.id}
                to={`/contacts/${row.id}`}
              >
                {row.name}
              </Link>
            ))}
            {data.contacts?.length === 0 && (
              <p>{t("detail.noLinkedContacts")}</p>
            )}
          </article>
          <article className="panel">
            <h2>{t("common.deals")}</h2>
            {data.deals?.map((row) => (
              <Link
                className="detail-link"
                key={row.id}
                to={`/deals/${row.id}`}
              >
                {row.name}
              </Link>
            ))}
            {data.deals?.length === 0 && <p>{t("detail.noLinkedDeals")}</p>}
          </article>
        </section>
      )}
      {kind === "contact" && (
        <section className="detail-grid">
          <article className="panel summary-card">
            <h2>{t("detail.contact")}</h2>
            <p>{data.job_title || t("detail.jobTitleNotSet")}</p>
            <p>{data.email || t("detail.emailNotSet")}</p>
            <p>{data.phone || t("detail.phoneNotSet")}</p>
            {data.organization && (
              <Link to={`/organizations/${data.organization.id}`}>
                {data.organization.name}
              </Link>
            )}
            {data.status && (
              <span className={`badge ${data.status.toLowerCase()}`}>
                {t(`enum.contactStatus.${data.status}`)}
              </span>
            )}
            <p className="attribution">
              {t("detail.addedBy", {
                name: data.created_by_name || t("app.accountable"),
              })}
              <br />
              {t("detail.lastChangedBy", {
                name: data.updated_by_name || t("app.accountable"),
              })}
            </p>
          </article>
          <article className="panel timeline">
            <h2>{t("detail.timeline")}</h2>
            {data.timeline?.map((row) => (
              <div className="timeline-row" key={row.id}>
                <time>{formatDate(row.happened_at?.slice(0, 10))}</time>
                <strong>{row.description}</strong>
                <span>
                  {t(`enum.activityType.${row.type}`)}
                  {row.done ? ` · ${t("common.done")}` : ""}
                  {row.created_by_name
                    ? ` · ${t("detail.addedBy", { name: row.created_by_name })}`
                    : ""}
                  {row.updated_by_name
                    ? ` · ${t("detail.changedBy", { name: row.updated_by_name })}`
                    : ""}
                </span>
              </div>
            ))}
            {data.timeline?.length === 0 && <p>{t("detail.noActivity")}</p>}
          </article>
        </section>
      )}
      {kind === "deal" && (
        <section className="detail-grid">
          <article className="panel summary-card">
            <h2>{t("detail.deal")}</h2>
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
                t("common.notSet")
              )}
            </p>
            {data.value_usd !== undefined && data.probability !== undefined && (
              <p>
                {t(`enum.dealStage.${data.stage}`)} ·{" "}
                {formatMoney(data.value_usd)} ·{" "}
                {formatPercent(data.probability)}
              </p>
            )}
            <p>
              {formatDate(data.actual_close_date || data.expected_close_date)}
            </p>
            <p className="attribution">
              {t("detail.addedBy", {
                name: data.created_by_name || t("app.accountable"),
              })}
              <br />
              {t("detail.lastChangedBy", {
                name: data.updated_by_name || t("app.accountable"),
              })}
            </p>
          </article>
          <article className="panel timeline">
            <h2>{t("detail.timeline")}</h2>
            {data.timeline?.map((row) => (
              <div className="timeline-row" key={row.id}>
                <time>{formatDate(row.happened_at?.slice(0, 10))}</time>
                <strong>{row.description}</strong>
                <span>
                  {t(`enum.activityType.${row.type}`)}
                  {row.done ? ` · ${t("common.done")}` : ""}
                  {row.created_by_name
                    ? ` · ${t("detail.addedBy", { name: row.created_by_name })}`
                    : ""}
                  {row.updated_by_name
                    ? ` · ${t("detail.changedBy", { name: row.updated_by_name })}`
                    : ""}
                </span>
              </div>
            ))}
            {data.timeline?.length === 0 && <p>{t("detail.noActivity")}</p>}
          </article>
        </section>
      )}
      {activity && (
        <Modal
          title={t("detail.logActivity")}
          onClose={() => setActivity(false)}
        >
          <form onSubmit={logActivity} className="form">
            <label>
              {t("detail.type")}
              <select name="type">
                <option value="Note">{t("enum.activityType.Note")}</option>
                <option value="Call">{t("enum.activityType.Call")}</option>
                <option value="Email">{t("enum.activityType.Email")}</option>
              </select>
            </label>
            <label>
              {t("detail.description")} <b>*</b>
              <textarea
                name="description"
                required
                onKeyDown={(event) => {
                  if (event.key === "Enter" && event.nativeEvent.isComposing)
                    event.preventDefault();
                }}
              />
            </label>
            <label>
              {t("detail.happenedAt")}
              <input
                name="happened_at"
                type="date"
                defaultValue={new Date().toISOString().slice(0, 10)}
                required
              />
            </label>
            <label>
              {t("detail.time")}
              <input name="happened_time" type="time" defaultValue="12:00" />
            </label>
            <label>
              {t("detail.followUpDate")}
              <input name="follow_up_date" type="date" />
            </label>
            <label className="checkbox">
              <input name="done" type="checkbox" />
              {t("detail.markDone")}
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="button secondary"
                onClick={() => setActivity(false)}
              >
                {t("common.cancel")}
              </button>
              <button className="button primary">
                {t("detail.saveActivity")}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
