# T4BlackSunday · AA 更新观察站

线上网站：https://kikuchiheinrich.github.io/T4BlackSunday/

AA Windows 稳定版的深夜候场倒计时。主插画通过用户授权使用 GPT Image，根据用户提供的角色及画风参考生成。

## 深夜 Windows 稳定版候场

当前文案为 v3 alpha 已发布、等待 Windows 稳定版，约定截止固定在北京时间 2026-12-07 周一 24:00（UTC 2026-12-07 16:00）。页面仅保留简短版本状态、倒计时、必要按钮和互动反馈。

`assets/aa-t4-night.webp` 是用户授权 GPT Image 生成的粗笔刷夜班场景。原生静音视频 `assets/aa-t4-night-loop.mp4` 为 192 帧、24 fps、8 秒循环，包含缓慢上升的灰色烟雾和小幅手部动作，面部表情保持稳定。离线生成来源为 `tools/night-rig.js` 与 `tools/render-night.cjs`。

`night.css` 将整体改为深灰、灰绿和褪色暖黄。`effects.js` 用低分辨率 Canvas 以 12 fps 更新黑白颗粒雪花，并配合扫描线与暗角。进页 1.8 秒后有一次短暂信号闪动，随后间隔 12–20 秒出现一次；单次暗化峰值 22%，同时有短暂横向跟踪线。CRT 与主图暂停独立，开关会保存，减少动态效果设置默认停止动态雪花与闪动，此时按钮显示“CRT 静”，用户主动点击后可以播放特效。

`illustrations.js` 保存播放/暂停选择，页面在后台或主图滚出视口时暂停。原生视频在加载期间显示同场景静态图，自动播放受限时有播放按钮。视频不依赖加载事件改变透明度；已有媒体就绪状态同样会初始化。

原有六款 AA / t4 表情贴纸和两张用户上传的群聊截图继续保留。共享咖啡后端、累计数据和幂等逻辑没有修改。

## 咖啡补给站

所有访客共享咖啡累计数，存储在独立的 Supabase Free 项目 `T4BlackSunday`（`plygvymhkfbcqsqiwnfr`），创建时工具报价 $0/月。卡通咖啡杯为自绘 SVG，点击会出现飘浮咖啡和连点反馈；界面标明为虚拟咖啡。

- `coffee-config.js` 只包含可公开的 publishable key，不包含数据库管理凭据。
- `coffee-store.js` 将每次点击保存为独立 UUID，400ms 合并发送，服务端原子累加、按 UUID 去重。相同请求重试不会重复计数。
- 网络失败时会保留待发送点击，恢复连接后重试；浏览器允许本地存储时，刷新后也能恢复。禁用本地存储时只能保留当前页面内的待发点击。
- 当前页面点击后立即播放动画，累计数以服务端确认为准；其他访客的点击每 5 秒同步一次，隐藏页面暂停轮询。
- 不要求登录，不收集姓名、邮箱等身份信息；数据库只记录总数、随机点击 UUID 和时间。计数面向友好互动，不作为防作弊投票或计费依据。
- 支持键盘操作和系统的减少动态效果设置，粒子数量有上限。

后端定义保存在 `supabase/schema.sql` 和 `supabase/functions/t4-coffee/index.ts`。两张表均开启 RLS 并撤销浏览器读写权限；仅 Edge Function 能通过服务端凭据调用 `SECURITY INVOKER` 计数函数。Edge Function 自行验证 publishable API key、校验输入并限制每次最多 50 个点击，支持网站来源的 CORS。无需向浏览器公开 service_role key。

## 本地运行

运行 `python -m http.server 3000`，访问 http://localhost:3000 。网页无需安装依赖或构建。测试时也会访问线上咖啡后端，请清理明确属于测试的事件，勿重置真实总数。

## 倒计时

截止时间固定为北京时间 2026-12-07 周一 24:00（UTC 2026-12-07 16:00）。截止后显示超时时长，不自动重置承诺。修改 `app.js` 的 `DEADLINE` 时同步修改 `index.html` 中日期和 datetime。页面当前版本状态按用户提供的信息更新。

## 播放可见性回归检查

本地 HTTP 服务启动后，执行 `node tools/check-video-visibility.cjs`（需要 Playwright、Chromium 和 Sharp）。检查正常加载和控制脚本延迟两种顺序，断言视频不透明，并比较页面截图中的手部画面实际变化，避免“播放时间前进但看见静态图”的回归。也可通过 `T4_TEST_URL` 指向线上网址。

CRT 显示回归：启动本地 HTTP 服务后运行 `node tools/check-crt.cjs`。检查实际截图中的颗粒变化、首次信号闪动、主图暂停时独立运行、开关及减少动态效果设置。
