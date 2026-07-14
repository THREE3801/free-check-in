-- 在 Supabase 后台执行: 左侧菜单 SQL Editor -> New query -> 粘贴本文件全部内容 -> Run

create table if not exists checkins (
  date date primary key,
  done boolean not null default false,
  note text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists milestones (
  id uuid primary key default gen_random_uuid(),
  title text not null unique,
  target_date date,
  kind text not null check (kind in ('status', 'percent', 'auto_streak')),
  status text not null default 'pending' check (status in ('pending', 'achieved', 'missed')),
  current_value numeric,
  target_value numeric,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table checkins enable row level security;
alter table milestones enable row level security;

-- 不给 anon / authenticated 任何权限、也不加任何 policy:
-- 这两张表除了 service_role(建站用,绕过 RLS)之外任何角色都完全无法读写。
-- "访客只读、仅本人可写"由 Next.js 服务端逻辑保证(所有数据访问都经过
-- 用 SUPABASE_SERVICE_ROLE_KEY 初始化的服务端客户端,该 key 绝不下发到浏览器),
-- 不依赖数据库层面开放权限再靠前端自觉。
grant usage on schema public to service_role;
grant all on public.checkins, public.milestones to service_role;

-- 种子里程碑数据(财务类的 current_value/target_value 先留空,部署后在管理员面板里填真实数字)
insert into milestones (title, target_date, kind, status, current_value, target_value, sort_order)
values
  ('通过试用期', '2026-08-08', 'status', 'pending', null, null, 1),
  ('负债清零', '2026-09-30', 'percent', 'pending', null, null, 2),
  ('攒够六个月基本启动资金', '2026-12-31', 'percent', 'pending', null, null, 3),
  ('储蓄突破第一个大目标', '2027-06-30', 'percent', 'pending', null, null, 4),
  ('X 日更满 90 天', '2026-10-13', 'auto_streak', 'pending', null, 90, 5)
on conflict (title) do nothing;
