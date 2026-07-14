import "server-only";
import { createClient } from "@supabase/supabase-js";

// service role key 绕过 RLS,只能在服务端使用(Server Component / Route Handler)。
// "server-only" 包会在任何客户端组件不小心 import 这个文件时直接编译报错。
const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.warn("缺少 SUPABASE_URL 或 SUPABASE_SERVICE_ROLE_KEY 环境变量,请检查 .env 文件");
}

export const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false },
});
