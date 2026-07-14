"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminBar({ isAdmin }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const login = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError("密码不对");
        return;
      }
      setOpen(false);
      setPassword("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await fetch("/api/logout", { method: "POST" });
    router.refresh();
  };

  if (isAdmin) {
    return (
      <button
        type="button"
        onClick={logout}
        title="退出管理"
        className="text-xs"
        style={{ color: "var(--muted)" }}
      >
        管理员 · 退出
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="管理员登录"
        className="text-xs"
        style={{ color: "var(--muted)" }}
      >
        ⌸
      </button>
      {open && (
        <div
          className="absolute right-0 mt-2 p-3 rounded-md z-10 w-56"
          style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
        >
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && login()}
            placeholder="管理密码"
            autoFocus
            className="w-full rounded border px-2 py-1.5 text-sm mb-2"
            style={{ borderColor: "var(--border)", background: "var(--bg)", color: "var(--text)" }}
          />
          {error && (
            <div className="text-xs mb-2" style={{ color: "var(--missed)" }}>
              {error}
            </div>
          )}
          <button
            type="button"
            onClick={login}
            disabled={busy || !password}
            className="w-full rounded px-2 py-1.5 text-sm disabled:opacity-40"
            style={{ background: "var(--text)", color: "var(--bg)" }}
          >
            登录
          </button>
        </div>
      )}
    </div>
  );
}
