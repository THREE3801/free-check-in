import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { updateMilestone } from "@/lib/milestones";

const STATUSES = new Set(["pending", "achieved", "missed"]);

export async function PATCH(request, { params }) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const patch = {};

  if (typeof body.title === "string" && body.title.trim()) patch.title = body.title.trim();
  if (body.target_date !== undefined) patch.target_date = body.target_date || null;
  if (STATUSES.has(body.status)) patch.status = body.status;
  if (body.current_value !== undefined) patch.current_value = body.current_value === "" ? null : Number(body.current_value);
  if (body.target_value !== undefined) patch.target_value = body.target_value === "" ? null : Number(body.target_value);

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ ok: false, error: "没有要更新的字段" }, { status: 400 });
  }

  const updated = await updateMilestone(id, patch);
  revalidatePath("/");
  return NextResponse.json({ ok: true, milestone: updated });
}
