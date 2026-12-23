import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import {
  DndContext,
  DragEndEvent,
  useDraggable,
  useDroppable,
} from "@dnd-kit/core";
import { api } from "../../lib/api";
import { formatMoney, formatPercent } from "../../lib/format";
import { formatDate } from "../../lib/date";
import Modal from "../../components/Modal";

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
        aria-label={`Move ${deal.name}`}
        onClick={() => onMove(deal)}
      >
        <span>{deal.name}</span>
      </button>
      <p>
        {deal.organization?.name || "No organization"} ·{" "}
        {deal.main_contact?.name || "No contact"}
      </p>
      <div>
        <strong>{formatMoney(deal.value_usd)}</strong>
        <span>{formatPercent(deal.probability)}</span>
      </div>
      <time>
        {formatDate(deal.actual_close_date || deal.expected_close_date)}
      </time>
      {deal.late && <b className="late-label">Late</b>}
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
        <h2>{stage}</h2>
        <span>{deals.length}</span>
      </header>
      <div className="column-total">
        <strong>{formatMoney(value)}</strong>
        <span>
          {open
            ? `${formatMoney(expected)} expected`
            : `${deals.length} closed`}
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
          <h1>Pipeline</h1>
          <p>
            {open.length} open deals · {formatMoney(openValue)} ·{" "}
            {formatMoney(openExpected)} expected
          </p>
        </div>
        <button
          className="button primary"
          onClick={() => {
            window.location.href = "/deals";
          }}
        >
          <Plus size={17} />
          Add deal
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
          title={`Move ${moveDeal.name}`}
          onClose={() => setMoveDeal(null)}
        >
          <form className="form" onSubmit={submitMove}>
            <label>
              Stage
              <select value={stage} onChange={(e) => setStage(e.target.value)}>
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Position in column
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
                Cancel
              </button>
              <button className="button primary">Move deal</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
