import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { toggleTodayCheckin } from "@/lib/checkins";

export async function POST() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }
  const done = await toggleTodayCheckin();
  revalidatePath("/");
  return NextResponse.json({ ok: true, done });
}
