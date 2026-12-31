import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api, getConflictMap, type ConflictMap } from "../../lib/api";
import { formatNumber, normalizeWebsite } from "../../lib/format";
import Modal from "../../components/Modal";
import ConfirmDialog from "../../components/ConfirmDialog";
import { useTranslation } from "react-i18next";

type Organization = {
  id: number;
  name: string;
  website?: string;
  industry?: string;
  notes?: string;
  contact_count: number;
  deal_count: number;
};
export default function Organizations() {
  const { t } = useTranslation();
  const [rows, setRows] = useState<Organization[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Organization | null | "new">(null);
  const [deleting, setDeleting] = useState<Organization | null>(null);
  const [conflicts, setConflicts] = useState<ConflictMap>();
  const load = useCallback(
    () =>
      api<Organization[]>(
        `/organizations?search=${encodeURIComponent(search)}&sort=name&direction=asc`,
      ).then(setRows),
    [search],
  );
  useEffect(() => {
    load();
  }, [load]);
  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name")),
      website: String(form.get("website") || "") || null,
      industry: String(form.get("industry") || "") || null,
      notes: String(form.get("notes") || "") || null,
    };
    await api(
      editing && editing !== "new"
        ? `/organizations/${editing.id}`
        : "/organizations",
      {
        method: editing && editing !== "new" ? "PUT" : "POST",
        body: JSON.stringify(payload),
      },
    );
    setEditing(null);
    load();
  };
  const remove = async () => {
    if (!deleting) return;
    try {
      await api(`/organizations/${deleting.id}`, { method: "DELETE" });
      setDeleting(null);
      setConflicts(undefined);
      load();
    } catch (error: unknown) {
      const conflictMap = getConflictMap(error);
      if (!conflictMap) throw error;
      setConflicts(conflictMap);
    }
  };
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t("organizations.title")}</h1>
          <p>{t("organizations.subtitle")}</p>
        </div>
        <button className="button primary" onClick={() => setEditing("new")}>
          <Plus size={17} />
          {t("organizations.add")}
        </button>
      </header>
      <div className="toolbar">
        <input
          className="search"
          aria-label={t("organizations.title")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("organizations.searchPlaceholder")}
        />
      </div>
      <div className="table-panel">
        <table>
          <thead>
            <tr>
              <th>{t("common.name")}</th>
              <th>{t("common.website")}</th>
              <th>{t("common.industry")}</th>
              <th>{t("common.contacts")}</th>
              <th>{t("common.deals")}</th>
              <th>
                <span className="sr-only">{t("common.actions")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <Link to={`/organizations/${row.id}`}>{row.name}</Link>
                </td>
                <td>
                  {row.website ? (
                    <a
                      href={normalizeWebsite(row.website) ?? undefined}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {row.website}
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td>{row.industry ?? "—"}</td>
                <td>{formatNumber(row.contact_count)}</td>
                <td>{formatNumber(row.deal_count)}</td>
                <td className="row-actions">
                  <button
                    aria-label={t("common.editAction", { name: row.name })}
                    onClick={() => setEditing(row)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    aria-label={t("common.deleteAction", { name: row.name })}
                    onClick={() => {
                      setConflicts(undefined);
                      setDeleting(row);
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="empty-state">
            <strong>{t("organizations.empty")}</strong>
            <button
              className="button primary"
              onClick={() => setEditing("new")}
            >
              {t("organizations.add")}
            </button>
          </div>
        )}
      </div>
      {editing && (
        <Modal
          title={
            editing === "new" ? t("organizations.add") : t("organizations.edit")
          }
          onClose={() => setEditing(null)}
        >
          <form onSubmit={save} className="form">
            <label>
              {t("common.name")} <b>*</b>
              <input
                name="name"
                required
                defaultValue={editing === "new" ? "" : editing.name}
              />
            </label>
            <label>
              {t("common.website")}
              <input
                name="website"
                defaultValue={editing === "new" ? "" : (editing.website ?? "")}
              />
            </label>
            <label>
              {t("common.industry")}
              <input
                name="industry"
                defaultValue={editing === "new" ? "" : (editing.industry ?? "")}
              />
            </label>
            <label>
              {t("common.notes")}
              <textarea
                name="notes"
                defaultValue={editing === "new" ? "" : (editing.notes ?? "")}
              />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="button secondary"
                onClick={() => setEditing(null)}
              >
                {t("common.cancel")}
              </button>
              <button className="button primary">{t("common.save")}</button>
            </div>
          </form>
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog
          name={deleting.name}
          conflicts={conflicts}
          onCancel={() => {
            setDeleting(null);
            setConflicts(undefined);
          }}
          onConfirm={remove}
        />
      )}
    </div>
  );
}
