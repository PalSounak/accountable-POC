import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api, getConflictMap, type ConflictMap } from "../../lib/api";
import { formatMoney, formatPercent } from "../../lib/format";
import { formatDate } from "../../lib/date";
import Modal from "../../components/Modal";
import ConfirmDialog from "../../components/ConfirmDialog";

type Deal = {
  id: number;
  name: string;
  organization_id: number;
  main_contact_id: number;
  stage: string;
  value_usd: number;
  probability: number;
  expected_close_date?: string;
  actual_close_date?: string;
  late: boolean;
  organization?: { id: number; name: string };
  main_contact?: { id: number; name: string };
};
export default function Deals() {
  const [rows, setRows] = useState<Deal[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Deal | null | "new">(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);
  const [conflicts, setConflicts] = useState<ConflictMap>();
  const [organizations, setOrganizations] = useState<
    Array<{ id: number; name: string }>
  >([]);
  const [contacts, setContacts] = useState<
    Array<{ id: number; name: string; organization_id: number }>
  >([]);
  const [formOrg, setFormOrg] = useState<number | undefined>();
  const load = useCallback(
    () =>
      api<Deal[]>(
        `/deals?search=${encodeURIComponent(search)}&sort=close&direction=asc`,
      ).then(setRows),
    [search],
  );
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    api<Array<{ id: number; name: string }>>("/organizations").then(
      setOrganizations,
    );
    api<Array<{ id: number; name: string; organization_id: number }>>(
      "/contacts",
    ).then(setContacts);
  }, []);
  useEffect(() => {
    if (editing && editing !== "new") setFormOrg(editing.organization_id);
  }, [editing]);
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const payload = {
      name: String(form.get("name")),
      organization_id: Number(form.get("organization_id")),
      main_contact_id: Number(form.get("main_contact_id")),
      stage: String(form.get("stage")),
      value_usd: Number(form.get("value_usd")),
      probability: Number(form.get("probability")),
      expected_close_date:
        String(form.get("expected_close_date") || "") || null,
      actual_close_date: String(form.get("actual_close_date") || "") || null,
    };
    await api(
      editing && editing !== "new" ? `/deals/${editing.id}` : "/deals",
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
      await api(`/deals/${deleting.id}`, { method: "DELETE" });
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
          <h1>Deals</h1>
          <p>Potential sales and commitments</p>
        </div>
        <button
          className="button primary"
          onClick={() => {
            setEditing("new");
            setFormOrg(undefined);
          }}
        >
          <Plus size={17} />
          Add deal
        </button>
      </header>
      <div className="toolbar">
        <input
          className="search"
          aria-label="Search deals"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search deals…"
        />
      </div>
      <div className="table-panel">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Organization</th>
              <th>Main contact</th>
              <th>Stage</th>
              <th>Value</th>
              <th>Probability</th>
              <th>Close date</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className={row.late ? "late-row" : ""}>
                <td>
                  <Link to={`/deals/${row.id}`}>{row.name}</Link>
                  {row.late && <span className="late-label">Late</span>}
                </td>
                <td>{row.organization?.name || "—"}</td>
                <td>{row.main_contact?.name || "—"}</td>
                <td>
                  <span className={`badge stage-${row.stage.toLowerCase()}`}>
                    {row.stage}
                  </span>
                </td>
                <td>{formatMoney(row.value_usd)}</td>
                <td>{formatPercent(row.probability)}</td>
                <td>
                  {formatDate(row.actual_close_date || row.expected_close_date)}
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
          title={editing === "new" ? "Add deal" : "Edit deal"}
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
              Organization
              <select
                name="organization_id"
                required
                value={
                  formOrg ?? (editing === "new" ? "" : editing.organization_id)
                }
                onChange={(e) => setFormOrg(Number(e.target.value))}
              >
                <option value="" disabled>
                  Select organization
                </option>
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Main contact
              <select
                name="main_contact_id"
                required
                defaultValue={
                  editing === "new" ? "" : String(editing.main_contact_id)
                }
              >
                <option value="" disabled>
                  Select contact
                </option>
                {contacts
                  .filter((c) =>
                    formOrg ? c.organization_id === formOrg : true,
                  )
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Stage
              <select
                name="stage"
                defaultValue={editing === "new" ? "New" : editing.stage}
              >
                <option>New</option>
                <option>Qualified</option>
                <option>Proposal</option>
                <option>Negotiation</option>
                <option>Won</option>
                <option>Lost</option>
              </select>
            </label>
            <label>
              Value (USD)
              <input
                name="value_usd"
                type="number"
                min="0"
                required
                defaultValue={editing === "new" ? "" : editing.value_usd}
              />
            </label>
            <label>
              Probability
              <select
                name="probability"
                defaultValue={
                  editing === "new" ? "10" : String(editing.probability)
                }
              >
                {[10, 25, 50, 75, 100, 0].map((p) => (
                  <option key={p} value={p}>
                    {p}%
                  </option>
                ))}
              </select>
            </label>
            <label>
              Expected close date
              <input
                name="expected_close_date"
                type="date"
                defaultValue={
                  editing === "new" ? "" : (editing.expected_close_date ?? "")
                }
              />
            </label>
            <label>
              Actual close date
              <input
                name="actual_close_date"
                type="date"
                defaultValue={
                  editing === "new" ? "" : (editing.actual_close_date ?? "")
                }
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
