import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import {
  DndContext,
  DragEndEvent,
  useDraggable,
  useDroppable,
} from "@dnd-kit/core";
import { api } from "../../lib/api";
import { formatMoney, formatNumber, formatPercent } from "../../lib/format";
import { formatDate } from "../../lib/date";
import Modal from "../../components/Modal";
import { useTranslation } from "react-i18next";

const stages = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"];
type Deal = {
  id: number;
  name: string;
  organization?: { name: string };
  main_contact?: { name: string };
  stage: string;
  value_usd: number;
  probability: number;
  expected_close_date?: string;
  actual_close_date?: string;
  late: boolean;
  position: number;
};
function Card({ deal, onMove }: { deal: Deal; onMove: (deal: Deal) => void }) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: String(deal.id),
  });
  const style = transform
    ? { transform: `translate3d(${transform.x}px,${transform.y}px,0)` }
    : undefined;
  return (
    <article
      ref={setNodeRef}
      style={style}
      className="deal-card"
      {...listeners}
      {...attributes}
    >
      <button
        className="card-move"
        aria-label={t("common.moveAction", { name: deal.name })}
        onClick={() => onMove(deal)}
      >
        <span>{deal.name}</span>
      </button>
      <p>
        {deal.organization?.name || t("pipeline.noOrganization")} ·{" "}
        {deal.main_contact?.name || t("pipeline.noContact")}
      </p>
      <div>
        <strong>{formatMoney(deal.value_usd)}</strong>
        <span>{formatPercent(deal.probability)}</span>
      </div>
      <time>
        {formatDate(deal.actual_close_date || deal.expected_close_date)}
      </time>
      {deal.late && <b className="late-label">{t("common.late")}</b>}
    </article>
  );
}
function Column({
  stage,
  deals,
  onMove,
}: {
  stage: string;
  deals: Deal[];
  onMove: (deal: Deal) => void;
}) {
  const { t } = useTranslation();
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const open = !["Won", "Lost"].includes(stage);
  const value = deals.reduce((s, d) => s + d.value_usd, 0);
  const expected = open
    ? deals.reduce(
        (s, d) => s + Math.round((d.value_usd * d.probability) / 100),
        0,
      )
    : 0;
  return (
    <section
      ref={setNodeRef}
      className={`pipeline-column ${isOver ? "drop-active" : ""}`}
    >
      <header>
        <h2>{t(`enum.dealStage.${stage}`)}</h2>
        <span>{formatNumber(deals.length)}</span>
      </header>
      <div className="column-total">
        <strong>{formatMoney(value)}</strong>
        <span>
          {open
            ? t("pipeline.expected", { value: formatMoney(expected) })
            : t("pipeline.closed", { count: formatNumber(deals.length) })}
        </span>
      </div>
      <div className="card-list">
        {deals.map((deal) => (
          <Card key={deal.id} deal={deal} onMove={onMove} />
        ))}
      </div>
    </section>
  );
}
export default function Pipeline() {
  const { t } = useTranslation();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [moveDeal, setMoveDeal] = useState<Deal | null>(null);
  const [stage, setStage] = useState("New");
  const [position, setPosition] = useState(0);
  const load = () => api<Deal[]>("/deals").then(setDeals);
  useEffect(() => {
    load();
  }, []);
  const onDragEnd = (event: DragEndEvent) => {
    const over = event.over;
    if (!over) return;
    const deal = deals.find((d) => d.id === Number(event.active.id));
    if (deal && String(over.id) !== deal.stage)
      api(`/deals/${deal.id}/move`, {
        method: "POST",
        body: JSON.stringify({
          stage: String(over.id),
          position: deals.filter((d) => d.stage === String(over.id)).length,
        }),
      }).then(load);
  };
  const open = deals.filter((d) => !["Won", "Lost"].includes(d.stage));
  const openValue = open.reduce((s, d) => s + d.value_usd, 0);
  const openExpected = open.reduce(
    (s, d) => s + Math.round((d.value_usd * d.probability) / 100),
    0,
  );
  const submitMove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (moveDeal) {
      await api(`/deals/${moveDeal.id}/move`, {
        method: "POST",
        body: JSON.stringify({ stage, position }),
      });
      setMoveDeal(null);
      load();
    }
  };
  return (
    <div className="page pipeline-page">
      <header className="page-header">
        <div>
          <h1>{t("pipeline.title")}</h1>
          <p>
            {t("pipeline.openSummary", {
              count: formatNumber(open.length),
              value: formatMoney(openValue),
              expected: formatMoney(openExpected),
            })}
          </p>
        </div>
        <button
          className="button primary"
          onClick={() => {
            window.location.href = "/deals";
          }}
        >
          <Plus size={17} />
          {t("deals.add")}
        </button>
      </header>
      <DndContext onDragEnd={onDragEnd}>
        <div className="pipeline-board">
          {stages.map((stageName) => (
            <Column
              key={stageName}
              stage={stageName}
              deals={deals
                .filter((d) => d.stage === stageName)
                .sort((a, b) => a.position - b.position)}
              onMove={(deal) => {
                setMoveDeal(deal);
                setStage(deal.stage);
                setPosition(
                  deals
                    .filter((d) => d.stage === deal.stage)
                    .findIndex((d) => d.id === deal.id),
                );
              }}
            />
          ))}
        </div>
      </DndContext>
      {moveDeal && (
        <Modal
          title={t("pipeline.moveTitle", { name: moveDeal.name })}
          onClose={() => setMoveDeal(null)}
        >
          <form className="form" onSubmit={submitMove}>
            <label>
              {t("common.stage")}
              <select value={stage} onChange={(e) => setStage(e.target.value)}>
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              {t("pipeline.position")}
              <input
                type="number"
                min="0"
                value={position}
                onChange={(e) => setPosition(Number(e.target.value))}
              />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="button secondary"
                onClick={() => setMoveDeal(null)}
              >
                {t("common.cancel")}
              </button>
              <button className="button primary">
                {t("pipeline.moveDeal")}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
