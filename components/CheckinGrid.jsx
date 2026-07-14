"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const STATUS_STYLE = {
  upcoming: { background: "var(--upcoming)" },
  done: { background: "var(--done)" },
  missed: { background: "var(--missed)" },
};

export default function CheckinGrid({ days, today, yesterdayStatus, isAdmin }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [revival, setRevival] = useState(false);

  const handleToggleToday = async () => {
    if (!isAdmin || pending) return;
    setPending(true);
    const wasMissedYesterday = yesterdayStatus === "missed";
    try {
      const res = await fetch("/api/checkin", { method: "POST" });
      const data = await res.json();
      if (data.ok && data.done && wasMissedYesterday) {
        setRevival(true);
      }
      router.refresh();
    } finally {
      setPending(false);
    }
  };

  return (
    <div>
      <div
        className="grid gap-[3px] sm:gap-1"
        style={{
          gridTemplateColumns: "repeat(13, minmax(0, 1fr))",
          gridTemplateRows: "repeat(7, minmax(0, 1fr))",
          gridAutoFlow: "column",
        }}
      >
        {days.map((d) => {
          const isToday = d.date === today;
          return (
            <button
              key={d.date}
              type="button"
              onClick={isToday ? handleToggleToday : undefined}
              disabled={!isToday || !isAdmin || pending}
              title={`${d.date} · ${d.status === "done" ? "已完成" : d.status === "missed" ? "已错过" : "未到日期"}`}
              className="aspect-square rounded-[3px]"
              style={{
                ...STATUS_STYLE[d.status],
                outline: isToday ? "2px solid var(--accent)" : "none",
                outlineOffset: "1px",
                cursor: isToday && isAdmin ? "pointer" : "default",
              }}
            />
          );
        })}
      </div>

      <div className="flex items-center gap-3 mt-3 text-xs" style={{ color: "var(--muted)" }}>
        <span className="flex items-center gap-1">
          <span className="inline-block w-2.5 h-2.5 rounded-[2px]" style={{ background: "var(--upcoming)" }} />
          未到日期
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-2.5 h-2.5 rounded-[2px]" style={{ background: "var(--done)" }} />
          已完成
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-2.5 h-2.5 rounded-[2px]" style={{ background: "var(--missed)" }} />
          已错过
        </span>
      </div>

      {revival && (
        <div
          role="alert"
          className="mt-4 rounded-md px-4 py-3 text-sm"
          style={{ background: "var(--done-weak)", color: "var(--done)", animation: "fadeIn .2s ease both" }}
          onClick={() => setRevival(false)}
        >
          欢迎回来。建议下一条推文就写这次断更本身。
        </div>
      )}
    </div>
  );
}
