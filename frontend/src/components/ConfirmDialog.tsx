import Modal from "./Modal";
import type { ConflictMap } from "../lib/api";
import { useTranslation } from "react-i18next";

export default function ConfirmDialog({
  name,
  conflicts,
  onCancel,
  onConfirm,
}: {
  name: string;
  conflicts?: ConflictMap;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { t } = useTranslation();
  const blocking = conflicts && Object.entries(conflicts);
  return (
    <Modal title={t("confirm.deleteTitle", { name })} onClose={onCancel}>
      <p>{t("confirm.deleteHint")}</p>
      {blocking?.map(([kind, records]) => (
        <div key={kind} className="conflict-list">
          <strong>{t(`common.${kind}`)}</strong>
          <ul>
            {records.map((record) => (
              <li key={record.id}>{record.name ?? record.description}</li>
            ))}
          </ul>
        </div>
      ))}
      <div className="modal-actions">
        <button className="button secondary" onClick={onCancel}>
          {t("common.cancel")}
        </button>
        <button
          className="button danger"
          disabled={!!blocking?.length}
          onClick={onConfirm}
        >
          {t("common.delete")}
        </button>
      </div>
    </Modal>
  );
}
