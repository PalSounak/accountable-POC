import Modal from "./Modal";

export default function ConfirmDialog({ name, conflicts, onCancel, onConfirm }: {
  name: string;
  conflicts?: Record<string, Array<{ id: number; name?: string; description?: string }>>;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const blocking = conflicts && Object.entries(conflicts).filter(([key]) => key !== "message");
  return (
    <Modal title={`Delete ${name}?`} onClose={onCancel}>
      <p>This record can be deleted only if it has no linked records.</p>
      {blocking?.map(([kind, records]) => (
        <div key={kind} className="conflict-list">
          <strong>{kind}</strong>
          <ul>{records.map((record) => <li key={record.id}>{record.name ?? record.description}</li>)}</ul>
        </div>
      ))}
      <div className="modal-actions">
        <button className="button secondary" onClick={onCancel}>Cancel</button>
        <button className="button danger" disabled={!!blocking?.length} onClick={onConfirm}>Delete</button>
      </div>
    </Modal>
  );
}
