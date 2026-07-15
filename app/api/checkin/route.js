import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { setTodayCheckin, toggleTodayCheckin } from "@/lib/checkins";

export async function POST(request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, error: "未登录" }, { status: 401 });
  }
  // 优先用客户端声明的目标状态(单次 upsert);没带 body 时退回服务端翻转
  let desired = null;
  try {
    const body = await request.json();
    if (typeof body?.done === "boolean") desired = body.done;
  } catch {
    // body 为空或不是 JSON,走翻转逻辑
  }
  const done = desired === null ? await toggleTodayCheckin() : await setTodayCheckin(desired);
  revalidatePath("/");
  return NextResponse.json({ ok: true, done });
}
