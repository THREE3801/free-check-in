import "server-only";
import { supabaseAdmin } from "./supabaseAdmin";
import { todayISO, addDaysISO, daysBetweenISO } from "./dates";

export const START_DATE = "2026-07-15";
export const TOTAL_DAYS = 90;

export async function fetchCheckinMap() {
  const { data, error } = await supabaseAdmin.from("checkins").select("date, done, note");
  if (error) throw error;
  const map = new Map();
  for (const row of data) map.set(row.date, row);
  return map;
}

// 每一格的状态: upcoming(未到日期) / done(已完成) / missed(已错过)
export function dayStatus(dateISO, checkinMap, today) {
  const row = checkinMap.get(dateISO);
  if (dateISO > today) return "upcoming";
  if (row?.done) return "done";
  return "missed";
}

export function buildDays(checkinMap, today = todayISO()) {
  const days = [];
  for (let i = 0; i < TOTAL_DAYS; i++) {
    const date = addDaysISO(START_DATE, i);
    days.push({ date, index: i, status: dayStatus(date, checkinMap, today) });
  }
  return days;
}

export function computeStats(checkinMap, today = todayISO()) {
  const days = buildDays(checkinMap, today);
  const elapsed = days.filter((d) => d.status !== "upcoming");
  const totalCompleted = days.filter((d) => d.status === "done").length;
  const completionRate = elapsed.length ? totalCompleted / elapsed.length : 0;

  // 最长连续:扫描 90 天里连续 done 的最长一段
  let longestStreak = 0;
  let run = 0;
  for (const d of days) {
    if (d.status === "done") {
      run += 1;
      longestStreak = Math.max(longestStreak, run);
    } else {
      run = 0;
    }
  }

  // 当前连续:从今天(若已完成)或昨天往前数,遇到非 done 就停
  let currentStreak = 0;
  const todayIdx = daysBetweenISO(START_DATE, today);
  let cursor = Math.min(todayIdx, TOTAL_DAYS - 1);
  if (cursor >= 0 && days[cursor]?.status !== "done") cursor -= 1;
  while (cursor >= 0 && days[cursor]?.status === "done") {
    currentStreak += 1;
    cursor -= 1;
  }

  const todayStatus = dayStatus(today, checkinMap, today);
  const yesterday = addDaysISO(today, -1);
  const yesterdayInWindow = yesterday >= START_DATE;
  const yesterdayStatus = yesterdayInWindow ? dayStatus(yesterday, checkinMap, today) : null;

  return {
    days,
    totalCompleted,
    completionRate,
    longestStreak,
    currentStreak,
    todayStatus,
    yesterdayStatus,
    todayInWindow: today >= START_DATE && today < addDaysISO(START_DATE, TOTAL_DAYS),
  };
}

// 客户端已知当前状态,直接写目标值,省掉一次先查后写的串行往返
export async function setTodayCheckin(done) {
  const today = todayISO();
  const { error } = await supabaseAdmin
    .from("checkins")
    .upsert({ date: today, done, updated_at: new Date().toISOString() });
  if (error) throw error;
  return done;
}

export async function toggleTodayCheckin() {
  const today = todayISO();
  const { data: existing } = await supabaseAdmin
    .from("checkins")
    .select("done")
    .eq("date", today)
    .maybeSingle();
  return setTodayCheckin(!existing?.done);
}
