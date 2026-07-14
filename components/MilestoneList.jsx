"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const STATUS_LABEL = { pending: "待定", achieved: "达成", missed: "未达成" };

function daysLeftText(daysLeft) {
  if (daysLeft === null) return "";
  if (daysLeft < 0) return `已过期 ${-daysLeft} 天`;
  if (daysLeft === 0) return "今天截止";
  return `剩 ${daysLeft} 天`;
}

function MilestoneEditForm({ milestone, onDone }) {
  const router = useRouter();
  const [status, setStatus] = useState(milestone.status);
  const [currentValue, setCurrentValue] = useState(milestone.current_value ?? "");
  const [targetValue, setTargetValue] = useState(milestone.target_value ?? "");
  const [targetDate, setTargetDate] = useState(milestone.target_date || "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const patch = { target_date: targetDate || null };
      if (milestone.kind === "status") patch.status = status;
      if (milestone.kind === "percent") {
        patch.current_value = currentValue === "" ? "" : Number(currentValue);
        patch.target_value = targetValue === "" ? "" : Number(targetValue);
      }
      await fetch(`/api/milestones/${milestone.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      router.refresh();
      onDone();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-2 flex flex-col gap-2 text-sm">
      {milestone.kind === "status" && (
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded border px-2 py-1"
          style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }}
        >
          {Object.entries(STATUS_LABEL).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      )}
      {milestone.kind === "percent" && (
        <div className="flex gap-2">
          <input
            type="number"
            value={currentValue}
            onChange={(e) => setCurrentValue(e.target.value)}
            placeholder="当前数值(私密,不公开显示)"
            className="w-1/2 rounded border px-2 py-1"
            style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }}
          />
          <input
            type="number"
            value={targetValue}
            onChange={(e) => setTargetValue(e.target.value)}
            placeholder="目标数值"
            className="w-1/2 rounded border px-2 py-1"
            style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }}
          />
        </div>
      )}
      <input
        type="date"
        value={targetDate}
        onChange={(e) => setTargetDate(e.target.value)}
        className="rounded border px-2 py-1"
        style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }}
      />
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onDone} className="px-3 py-1 text-xs" style={{ color: "var(--muted)" }}>
          取消
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="px-3 py-1 text-xs rounded"
          style={{ background: "var(--text)", color: "var(--bg)" }}
        >
          保存
        </button>
      </div>
    </div>
  );
}

function MilestoneRow({ milestone, display, isAdmin }) {
  const [editing, setEditing] = useState(false);

  return (
    <div className="py-3" style={{ borderTop: "1px solid var(--border)" }}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-medium truncate">{milestone.title}</div>
          <div className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
            {daysLeftText(display.daysLeft)}
          </div>
        </div>
        {display.kind === "status" ? (
          <span
            className="text-xs px-2 py-1 rounded shrink-0"
            style={{
              background: display.status === "achieved" ? "var(--done-weak)" : display.status === "missed" ? "var(--missed-weak)" : "var(--surface)",
              color: display.status === "achieved" ? "var(--done)" : display.status === "missed" ? "var(--missed)" : "var(--muted)",
            }}
          >
            {STATUS_LABEL[display.status]}
          </span>
        ) : (
          <span className="text-sm font-mono shrink-0" style={{ color: "var(--muted)" }}>
            {display.percent === null ? "—" : `${display.percent}%`}
          </span>
        )}
      </div>

      {display.kind !== "status" && display.percent !== null && (
        <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--surface)" }}>
          <div className="h-full rounded-full" style={{ width: `${display.percent}%`, background: "var(--accent)" }} />
        </div>
      )}

      {isAdmin && !editing && (
        <button type="button" onClick={() => setEditing(true)} className="mt-2 text-xs" style={{ color: "var(--muted)" }}>
          编辑
        </button>
      )}
      {isAdmin && editing && <MilestoneEditForm milestone={milestone} onDone={() => setEditing(false)} />}
    </div>
  );
}

function NewMilestoneForm({ onDone }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("status");
  const [targetDate, setTargetDate] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      await fetch("/api/milestones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, kind, target_date: targetDate || null }),
      });
      router.refresh();
      onDone();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-3 flex flex-col gap-2 text-sm" style={{ borderTop: "1px solid var(--border)", paddingTop: "12px" }}>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="新里程碑标题"
        className="rounded border px-2 py-1"
        style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }}
      />
      <div className="flex gap-2">
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value)}
          className="rounded border px-2 py-1"
          style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }}
        >
          <option value="status">状态标记</option>
          <option value="percent">进度百分比</option>
        </select>
        <input
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          className="rounded border px-2 py-1"
          style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }}
        />
      </div>
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onDone} className="px-3 py-1 text-xs" style={{ color: "var(--muted)" }}>
          取消
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saving || !title.trim()}
          className="px-3 py-1 text-xs rounded disabled:opacity-40"
          style={{ background: "var(--text)", color: "var(--bg)" }}
        >
          新增
        </button>
      </div>
    </div>
  );
}

export default function MilestoneList({ items, isAdmin }) {
  const [adding, setAdding] = useState(false);

  return (
    <div>
      {items.map(({ milestone, display }) => (
        <MilestoneRow key={milestone.id} milestone={milestone} display={display} isAdmin={isAdmin} />
      ))}

      {isAdmin && !adding && (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="mt-3 text-xs"
          style={{ color: "var(--accent)", borderTop: items.length ? "1px solid var(--border)" : "none", paddingTop: items.length ? "12px" : 0 }}
        >
          + 新增里程碑
        </button>
      )}
      {isAdmin && adding && <NewMilestoneForm onDone={() => setAdding(false)} />}
    </div>
  );
}
