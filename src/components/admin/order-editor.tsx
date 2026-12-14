"use client";

import { ArrowDown, ArrowUp, Check, GripVertical, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { saveOrder } from "@/lib/actions/order";
import type { OrderItem } from "@/lib/db/queries";
import { useTranslations } from "@/lib/i18n/client";
import styles from "./order.module.css";

type Scope = "home" | "articles" | "projects";
type Lists = Record<Scope, OrderItem[]>;
const scopes: Scope[] = ["home", "articles", "projects"];

export function OrderEditor({ initial }: { initial: Lists }) {
  const t = useTranslations();
  const zh = t.language === "zh";
  const names = zh ? ["首页精选", "文章页", "项目页"] : ["Featured", "Articles", "Projects"];
  const [scope, setScope] = useState<Scope>("home");
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [slot, setSlot] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const items = draft[scope];
  const home = scope === "home";
  const dirty = (key: Scope) => draft[key].some((item, i) =>
    (key !== "home" || i < 4) && item.id !== saved[key][i]?.id);
  const changed = scopes.some(dirty);

  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  function clearDrag() {
    setDrag(null);
    setOver(null);
  }

  function allowed(a: number, b: number) {
    return !busy && items[a] && items[b] && a !== b &&
      items[a].archived === items[b].archived && (!home || Math.min(a, b) < 4);
  }

  function move(a: number, b: number) {
    if (!allowed(a, b)) return;
    const next = [...items];
    if (home) {
      [next[a], next[b]] = [next[b], next[a]];
      setSlot(b < 4 ? b : a);
    } else {
      next.splice(b, 0, ...next.splice(a, 1));
    }
    setDraft({ ...draft, [scope]: next });
    setNotice("");
    clearDrag();
  }

  async function save() {
    setBusy(true);
    setNotice("");
    try {
      const ids = await saveOrder(scope, saved[scope].map(x => x.id), items.map(x => x.id));
      const byId = new Map(items.map(x => [x.id, x]));
      if (!ids || ids.some(id => !byId.has(id))) {
        setNotice(zh ? "列表已有变动，请刷新后重新排序。" : "List changed. Reload before reordering.");
        return;
      }
      const next = ids.map(id => byId.get(id)!);
      setSaved({ ...saved, [scope]: next });
      setDraft({ ...draft, [scope]: next });
      setNotice(zh ? "顺序已保存" : "Order saved");
    } catch {
      setNotice(zh ? "保存失败，请重试。" : "Could not save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function row(item: OrderItem, i: number) {
    const preview = home && i < 4;
    const candidate = home && !preview;
    const label = i === 0 && preview ? (zh ? "主文" : "Lead") : String(i + 1).padStart(2, "0");
    return (
      <div key={item.id} className={styles.row} data-lead={home && i === 0}
        data-selected={preview && slot === i} data-over={over === i}
        draggable={!busy} onDragStart={e => {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", item.id);
          setDrag(i);
        }}
        onDragOver={e => {
          if (drag !== null && allowed(drag, i)) {
            e.preventDefault();
            setOver(i);
          } else setOver(null);
        }}
        onDrop={e => { e.preventDefault(); if (drag !== null) move(drag, i); }}
        onDragEnd={clearDrag}>
        <div className={styles.info}>
          <GripVertical size={15} className="shrink-0 text-muted" />
          {!candidate && <span className={styles.index}>{label}</span>}
          {item.cover && <img src={item.cover} alt="" loading="lazy" draggable={false} />}
          {preview ? <button type="button" aria-pressed={slot === i} disabled={busy}
            onClick={() => setSlot(i)}>{item.title}</button> : <span>{item.title}</span>}
        </div>
        <div className={styles.controls}>
          {candidate ? <button disabled={busy} onClick={() => move(i, slot)}>
            {zh ? `换入第 ${slot+1} 位` : `Use in #${slot+1}`}
          </button> : ([-1, 1] as const).map(step => {
            const name = step < 0 ? (zh ? "上移" : "Move up") : (zh ? "下移" : "Move down");
            return <button key={step} aria-label={name + " " + item.title} title={name}
              disabled={!allowed(i, i+step) || (preview && i+step >= 4)}
              onClick={() => move(i, i+step)}>
              {step < 0 ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
            </button>;
          })}
        </div>
      </div>
    );
  }

  const split = items.findIndex(item => item.archived);
  return <div className={styles.editor}>
    <h1 className="admin-title">{t("Display order")}</h1>
    <div className={styles.tabs}>
      {scopes.map((key, i) => <button key={key} disabled={busy} aria-pressed={scope === key}
        onClick={() => { setScope(key); setNotice(""); clearDrag(); }}>
        {names[i]}{dirty(key) && <span className="text-accent"> •</span>}
      </button>)}
    </div>
    <div className={styles.bar}>
      <span role="status" className="text-sm text-muted">{notice ||
        (dirty(scope) ? (zh ? "尚未保存" : "Unsaved") : names[scopes.indexOf(scope)])}</span>
      <button className="btn btn-ghost" disabled={busy || !dirty(scope)}
        onClick={() => { setDraft({ ...draft, [scope]: saved[scope] }); setNotice(""); }}>
        <RotateCcw size={14}/>{zh ? "还原" : "Reset"}
      </button>
      <button className="btn btn-primary" disabled={busy || !dirty(scope)} onClick={save}>
        <Check size={15}/>{busy ? (zh ? "保存中" : "Saving") : (zh ? "保存排序" : "Save order")}
      </button>
    </div>
    <p className="mb-5 text-sm leading-relaxed text-muted">
      {home ? (zh ? "拖动卡片互换位置，或点选标题，再从下方换入文章。第 1 位为首页主文。" :
        "Drag to swap, or select a title and choose a replacement below. The first slot leads the homepage.") :
       scope === "projects" ? (zh ? "拖动或用箭头调整组内顺序。首页展示持续开发中的前两个项目。" :
        "Drag or use arrows within each group. The first two current projects appear on the homepage.") :
       (zh ? "拖动或用箭头调整已发布文章的顺序。归档仍按日期排列。" :
        "Drag or use arrows to reorder published articles. Archives stay chronological.")}
    </p>
    {!items.length ? <p>{zh ? "暂无可排序的内容" : "Nothing to reorder yet"}</p> :
     home ? <>
       <div className={styles.preview}>{items.slice(0, 4).map(row)}</div>
       {items.length > 4 && <h2>{zh ? "候选文章" : "Other articles"}</h2>}
       {items.slice(4).map((item,i) => row(item,i+4))}
     </> : scope === "projects" ? <>
       {split !== 0 && <h2>{t("Current projects")}</h2>}
       {items.slice(0, split < 0 ? items.length : split).map(row)}
       {split >= 0 && <><h2>{t("Archived projects")}</h2>
         {items.slice(split).map((item,i) => row(item,i+split))}</>}
     </> : items.map(row)}
  </div>;
}
