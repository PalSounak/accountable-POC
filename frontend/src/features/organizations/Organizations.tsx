import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api, getConflictMap, type ConflictMap } from "../../lib/api";
import { normalizeWebsite } from "../../lib/format";
import Modal from "../../components/Modal";
import ConfirmDialog from "../../components/ConfirmDialog";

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
          <h1>Organizations</h1>
          <p>Companies you do business with</p>
        </div>
        <button className="button primary" onClick={() => setEditing("new")}>
          <Plus size={17} />
          Add organization
        </button>
      </header>
      <div className="toolbar">
        <input
          className="search"
          aria-label="Search organizations"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search organizations…"
        />
      </div>
      <div className="table-panel">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Website</th>
              <th>Industry</th>
              <th>Contacts</th>
              <th>Deals</th>
              <th>
                <span className="sr-only">Actions</span>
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
                <td>{row.contact_count}</td>
                <td>{row.deal_count}</td>
                <td className="row-actions">
                  <button
                    aria-label={`Edit ${row.name}`}
                    onClick={() => setEditing(row)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    aria-label={`Delete ${row.name}`}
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
            <strong>No organizations found</strong>
            <button
              className="button primary"
              onClick={() => setEditing("new")}
            >
              Add organization
            </button>
          </div>
        )}
      </div>
      {editing && (
        <Modal
          title={editing === "new" ? "Add organization" : "Edit organization"}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={save} className="form">
            <label>
              Name <b>*</b>
              <input
                name="name"
                required
                defaultValue={editing === "new" ? "" : editing.name}
              />
            </label>
            <label>
              Website
              <input
                name="website"
                defaultValue={editing === "new" ? "" : (editing.website ?? "")}
              />
            </label>
            <label>
              Industry
              <input
                name="industry"
                defaultValue={editing === "new" ? "" : (editing.industry ?? "")}
              />
            </label>
            <label>
              Notes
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
                Cancel
              </button>
              <button className="button primary">Save</button>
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
