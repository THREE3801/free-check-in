import { isAdmin } from "@/lib/auth";
import { fetchCheckinMap, computeStats, START_DATE } from "@/lib/checkins";
import { fetchMilestones, milestoneDisplay } from "@/lib/milestones";
import { todayISO } from "@/lib/dates";
import CheckinGrid from "@/components/CheckinGrid";
import MilestoneList from "@/components/MilestoneList";
import AdminBar from "@/components/AdminBar";

export const dynamic = "force-dynamic";

export default async function Home() {
  const admin = await isAdmin();
  const today = todayISO();

  const [checkinMap, milestones] = await Promise.all([fetchCheckinMap(), fetchMilestones()]);
  const stats = computeStats(checkinMap, today);

  const milestoneItems = milestones.map((m) => ({
    milestone: m,
    display: milestoneDisplay(m, { totalCompleted: stats.totalCompleted }),
  }));

  const showBreakBanner = stats.yesterdayStatus === "missed" && stats.todayStatus !== "done";

  return (
    <main className="flex-1 w-full max-w-2xl mx-auto px-5 py-8 sm:py-12">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-lg font-semibold">人生自由系统</h1>
        <AdminBar isAdmin={admin} />
      </div>

      {showBreakBanner && (
        <div
          className="mb-6 rounded-md px-4 py-3 text-sm"
          style={{ background: "var(--missed-weak)", color: "var(--missed)" }}
        >
          昨天断了。规则:不连断两天。今天发一句话也算数。
        </div>
      )}

      <section className="mb-8">
        <div className="grid grid-cols-4 gap-3 mb-5 text-center">
          <Stat label="当前连续" value={stats.currentStreak} />
          <Stat label="最长连续" value={stats.longestStreak} />
          <Stat label="总完成数" value={stats.totalCompleted} />
          <Stat label="完成率" value={`${Math.round(stats.completionRate * 100)}%`} />
        </div>

        <CheckinGrid days={stats.days} today={today} yesterdayStatus={stats.yesterdayStatus} isAdmin={admin} />
      </section>

      <section>
        <h2 className="text-sm font-semibold mb-1" style={{ color: "var(--muted)" }}>
          里程碑
        </h2>
        <MilestoneList items={milestoneItems} isAdmin={admin} />
      </section>

      <footer className="mt-12 text-center text-xs" style={{ color: "var(--muted)" }}>
        公开承诺 · 始于 {START_DATE}
      </footer>
    </main>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <div className="text-xl font-mono font-semibold">{value}</div>
      <div className="text-[11px] mt-0.5" style={{ color: "var(--muted)" }}>
        {label}
      </div>
    </div>
  );
}
