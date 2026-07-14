// 服务器(Vercel)默认跑在 UTC,但这是个人打卡应用,"今天"必须按用户所在时区
// (中国)计算,否则日期边界会在错误的时间点跳变。固定用 Asia/Shanghai。
const TIME_ZONE = "Asia/Shanghai";

const fmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function todayISO() {
  return fmt.format(new Date()); // en-CA 输出正好是 YYYY-MM-DD
}

export function addDaysISO(iso, days) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function daysBetweenISO(fromISO, toISO) {
  const [fy, fm, fd] = fromISO.split("-").map(Number);
  const [ty, tm, td] = toISO.split("-").map(Number);
  const from = Date.UTC(fy, fm - 1, fd);
  const to = Date.UTC(ty, tm - 1, td);
  return Math.round((to - from) / 86400000);
}
