import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api, getConflictMap, type ConflictMap } from "../../lib/api";
import Modal from "../../components/Modal";
import ConfirmDialog from "../../components/ConfirmDialog";

type Contact = {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  job_title?: string;
  organization_id?: number;
  status: string;
  organization?: { id: number; name: string };
};
export default function Contacts() {
  const [rows, setRows] = useState<Contact[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [organizations, setOrganizations] = useState<
    Array<{ id: number; name: string }>
  >([]);
  const [editing, setEditing] = useState<Contact | null | "new">(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);
  const [conflicts, setConflicts] = useState<ConflictMap>();
  const load = useCallback(
    () =>
      api<Contact[]>(
        `/contacts?search=${encodeURIComponent(search)}&status=${status}&sort=name&direction=asc`,
      ).then(setRows),
    [search, status],
  );
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    api<Array<{ id: number; name: string }>>("/organizations").then(
      setOrganizations,
    );
  }, []);
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const payload = {
      name: String(form.get("name")),
      email: String(form.get("email") || "") || null,
      phone: String(form.get("phone") || "") || null,
      job_title: String(form.get("job_title") || "") || null,
      organization_id: form.get("organization_id")
        ? Number(form.get("organization_id"))
        : null,
      status: String(form.get("status")),
    };
    await api(
      editing && editing !== "new" ? `/contacts/${editing.id}` : "/contacts",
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
      await api(`/contacts/${deleting.id}`, { method: "DELETE" });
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
          <h1>Contacts</h1>
          <p>People in your accounts</p>
        </div>
        <button className="button primary" onClick={() => setEditing("new")}>
          <Plus size={17} />
          Add contact
        </button>
      </header>
      <div className="toolbar">
        <input
          className="search"
          aria-label="Search contacts"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search contacts…"
        />
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option>All</option>
          <option>Lead</option>
          <option>Qualified</option>
          <option>Customer</option>
        </select>
      </div>
      <div className="table-panel">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Organization</th>
              <th>Status</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <Link to={`/contacts/${row.id}`}>{row.name}</Link>
                </td>
                <td>{row.email || "—"}</td>
                <td>{row.phone || "—"}</td>
                <td>{row.organization?.name || "—"}</td>
                <td>
                  <span className={`badge ${row.status.toLowerCase()}`}>
                    {row.status}
                  </span>
                </td>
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
      </div>
      {editing && (
        <Modal
          title={editing === "new" ? "Add contact" : "Edit contact"}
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
              Email
              <input
                name="email"
                type="email"
                defaultValue={editing === "new" ? "" : (editing.email ?? "")}
              />
            </label>
            <label>
              Phone
              <input
                name="phone"
                defaultValue={editing === "new" ? "" : (editing.phone ?? "")}
              />
            </label>
            <label>
              Job title
              <input
                name="job_title"
                defaultValue={
                  editing === "new" ? "" : (editing.job_title ?? "")
                }
              />
            </label>
            <label>
              Organization
              <select
                name="organization_id"
                defaultValue={
                  editing === "new" ? "" : String(editing.organization_id ?? "")
                }
              >
                <option value="">No organization</option>
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Status
              <select
                name="status"
                defaultValue={editing === "new" ? "Lead" : editing.status}
              >
                <option>Lead</option>
                <option>Qualified</option>
                <option>Customer</option>
              </select>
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
