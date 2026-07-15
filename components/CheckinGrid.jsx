"use client";

import { useEffect, useState } from "react";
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
  // null = 跟随服务端;true/false = 乐观覆盖今天的格子,等 refresh 落地后归还
  const [optimisticToday, setOptimisticToday] = useState(null);

  const serverTodayDone = days.find((d) => d.date === today)?.status === "done";
  const effectiveTodayDone = optimisticToday ?? serverTodayDone;

  useEffect(() => {
    if (optimisticToday !== null && optimisticToday === serverTodayDone) {
      setOptimisticToday(null);
    }
  }, [optimisticToday, serverTodayDone]);

  const handleToggleToday = async () => {
    if (!isAdmin || pending) return;
    setPending(true);
    const next = !effectiveTodayDone;
    // 立即变色,不等网络
    setOptimisticToday(next);
    setRevival(next && yesterdayStatus === "missed");
    try {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ done: next }),
      });
      const data = await res.json();
      if (!data.ok) {
        setOptimisticToday(null);
        setRevival(false);
      }
      router.refresh();
    } catch {
      setOptimisticToday(null);
      setRevival(false);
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
          const status = isToday ? (effectiveTodayDone ? "done" : "missed") : d.status;
          return (
            <button
              key={d.date}
              type="button"
              onClick={isToday ? handleToggleToday : undefined}
              disabled={!isToday || !isAdmin}
              title={`${d.date} · ${status === "done" ? "已完成" : status === "missed" ? "已错过" : "未到日期"}`}
              className="aspect-square rounded-[3px]"
              style={{
                ...STATUS_STYLE[status],
                transition: "background-color .15s ease",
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
