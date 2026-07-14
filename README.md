# 人生自由系统 · 执行仪表盘

公开的 90 天打卡墙 + 人生自由系统里程碑。访客全网可读,只有管理员(你)登录后能打卡和编辑。

## 本地运行

```bash
npm install
cp .env.example .env   # 换成你自己的值
npm run dev
```

`.env` 需要四个变量:

```
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sb_secret_xxxxxxxxxxxxxxxxxxxxxxxx
ADMIN_PASSWORD=你自己定的管理密码
SESSION_SECRET=一串随机字符串,用于签名登录 cookie
```

⚠️ 这四个变量**全部不能加 `NEXT_PUBLIC_` 前缀**。这个项目和点子记录器(idea-catalog)不一样——那个是纯前端应用只能用受限的 anon key;这个项目有 Next.js 服务端(Route Handlers + Server Components),所以**这次是真的用了 `SUPABASE_SERVICE_ROLE_KEY`(即 `sb_secret_...`)**,但它只在服务端代码里使用,从不下发到浏览器。数据库表本身没有开放给 `anon` 角色任何权限(见 `supabase/schema.sql`),访客看到的数据都是服务端渲染好的 HTML,不是浏览器直接查数据库。

`SESSION_SECRET` 可以用下面命令生成:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Supabase 建表

这个项目复用点子记录器同一个 Supabase 项目,只是新建两张表。打开 Supabase 后台 → **SQL Editor** → **New query**,把 [supabase/schema.sql](supabase/schema.sql) 全部内容粘贴进去,点 **Run**。

会建好 `checkins`(打卡记录,按日期为主键)和 `milestones`(里程碑,已插入文档里的 5 条种子数据)两张表,开启 RLS 但**不加任何 policy**——意味着除了服务端用的 service role key 之外,谁都读写不了这两张表,包括前端直接拿 anon key 也不行。这是比点子记录器更严格的权限模型。

## 部署到 Vercel

**这次务必用 GitHub 导入的方式创建项目**(不要用 Vercel Drop 拖拽上传——之前在点子记录器那个项目上踩过这个坑:拖拽上传的项目不会自动关联 Git 仓库,后续 push 也不会自动重新部署)。

1. 先建一个新的 GitHub 仓库(比如 `free-checkin`),推上去
2. vercel.com → **Add New Project** → 从 GitHub 里选这个仓库导入(不是拖拽文件夹)
3. Framework Preset 会自动识别为 **Next.js**
4. 在 **Environment Variables** 里加四条(和 `.env` 一致):
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_PASSWORD`(生产环境请换一个和本地开发不同的密码)
   - `SESSION_SECRET`(生产环境建议重新生成一个,不要和本地共用)
5. 点 **Deploy**

## 绑定域名 free.three380.com

1. Vercel 项目页 → **Settings → Domains** → 输入 `free.three380.com` → **Add**
2. 拿到 Vercel 给的 CNAME 目标地址
3. 去 Cloudflare 的 DNS 面板加这条 CNAME 记录,**先把橙色小云朵关掉(改成 "DNS only")**,等 Vercel 那边证书签发成功(状态变 Valid)后再决定要不要开代理——开着代理去验证域名容易失败
4. 主机名填 `free`,类型 `CNAME`,值填 Vercel 给的目标地址

## 鉴权模型说明

- 管理员登录:`POST /api/login` 校验密码,成功后种一个 httpOnly、Secure、SameSite=Lax 的签名 cookie(值是 `HMAC-SHA256(ADMIN_PASSWORD, SESSION_SECRET)`,不是明文密码)
- 所有写操作(打卡、编辑/新增里程碑)的 Route Handler 都会先检查这个 cookie 签名是否匹配,不匹配一律 401
- 忘记密码怎么办:改 Vercel 的 `ADMIN_PASSWORD` 环境变量重新部署,旧密码对应的 cookie 会自动失效(因为签名跟密码绑定)

## 目录结构

```
app/
  page.js                   # 首页:打卡墙 + 里程碑,Server Component 直接读 Supabase
  api/
    login/route.js           # 管理员登录
    logout/route.js          # 退出登录
    checkin/route.js          # 切换今日打卡状态(仅管理员)
    milestones/route.js        # 新增里程碑(仅管理员)
    milestones/[id]/route.js    # 更新里程碑(仅管理员)
lib/
  supabaseAdmin.js            # service role 客户端,仅服务端(server-only 包强制)
  auth.js                      # 密码校验、签名 cookie 会话
  checkins.js                   # 90 天状态计算、连续天数、打卡切换
  milestones.js                  # 里程碑数据获取、百分比换算
  dates.js                        # 固定 Asia/Shanghai 时区的日期计算
components/
  CheckinGrid.jsx                 # 90 天网格(13 列 x 7 行),今日格可点击
  MilestoneList.jsx                # 里程碑列表 + 管理员编辑/新增表单
  AdminBar.jsx                      # 登录/退出入口
supabase/
  schema.sql                        # 建表 + RLS(不开放任何 policy)+ 种子数据
```

## v2 预留(本次不做)

每周复盘、决策日志、系统总览页——数据结构目前没有预建表,等真正要做的时候再设计,避免猜错结构。

## 硬性约束(来自需求文档)

1. v1 上线后封盘 30 天,新功能想法只记 TODO
2. 网站是打卡的镜像,不是打卡本身——X 上发了推才算数
3. 网站故障不能作为不打卡的借口
