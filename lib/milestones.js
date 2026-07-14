import "server-only";
import { supabaseAdmin } from "./supabaseAdmin";
import { todayISO, daysBetweenISO } from "./dates";

export const STATUS_LABEL = { pending: "待定", achieved: "达成", missed: "未达成" };

export async function fetchMilestones() {
  const { data, error } = await supabaseAdmin
    .from("milestones")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data;
}

// 计算展示用的数值,财务类只暴露百分比,不带原始金额。
export function milestoneDisplay(m, { totalCompleted } = {}) {
  const today = todayISO();
  const daysLeft = m.target_date ? daysBetweenISO(today, m.target_date) : null;

  if (m.kind === "status") {
    return { kind: "status", status: m.status, daysLeft };
  }
  if (m.kind === "auto_streak") {
    const target = m.target_value || 1;
    const percent = Math.min(100, Math.round(((totalCompleted || 0) / target) * 100));
    return { kind: "auto_streak", percent, daysLeft, achieved: (totalCompleted || 0) >= target };
  }
  // percent
  const hasValues = m.current_value != null && m.target_value != null && m.target_value !== 0;
  const percent = hasValues ? Math.min(100, Math.round((m.current_value / m.target_value) * 100)) : null;
  return { kind: "percent", percent, daysLeft };
}

export async function createMilestone(payload) {
  const { data, error } = await supabaseAdmin.from("milestones").insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function updateMilestone(id, patch) {
  const { data, error } = await supabaseAdmin.from("milestones").update(patch).eq("id", id).select().single();
  if (error) throw error;
  return data;
}
