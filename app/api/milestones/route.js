import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { createMilestone } from "@/lib/milestones";

const KINDS = new Set(["status", "percent", "auto_streak"]);

export async function POST(request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const kind = KINDS.has(body.kind) ? body.kind : "status";

  if (!title) {
    return NextResponse.json({ ok: false, error: "标题不能为空" }, { status: 400 });
  }

  const created = await createMilestone({
    title,
    kind,
    target_date: body.target_date || null,
    status: "pending",
    current_value: body.current_value ?? null,
    target_value: body.target_value ?? null,
    sort_order: Number.isFinite(body.sort_order) ? body.sort_order : 99,
  });

  revalidatePath("/");
  return NextResponse.json({ ok: true, milestone: created });
}
