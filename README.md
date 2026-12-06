# T4BlackSunday · AA 更新观察站

线上网站：https://kikuchiheinrich.github.io/T4BlackSunday/

为 t4 的“本周更新 AA”约定制作的静态倒计时。主插画通过用户授权使用 GPT Image，根据用户提供的角色及画风参考生成。

## 原画赶工动画与贴纸

主图恢复为最初的粗描边慌乱赶工插画 `assets/t4-working.webp`，保持原来的汗滴、红色效果线和慌张眼神。人物面部不做鼓脸、张嘴等表情切换。双手和袖口使用更明显的交替敲击动作。

动画预渲染为 `assets/t4-working-loop.mp4`：24 fps、180 帧、7.5 秒循环，其中包含三个各 48 帧的打字段落和短暂停顿。网页直接使用静音、循环、行内原生视频播放，前端不再依赖 WebGL。视频未加载时显示原插画；自动播放被限制或动画被暂停时，主图中央显示明确的“播放赶工动画”按钮。视频元素始终可见，不依赖加载事件改变透明度；脚本也会检查现有 readyState，覆盖媒体先于控制脚本完成加载的缓存情况。

`illustrations.js` 保存播放/暂停选择，页面在后台或主图滚出视口时暂停。系统启用减少动态效果时默认静止，用户可以主动点击播放该视频；装饰性动画仍跟随系统设置。

`tools/typing-rig.js` 和 `tools/render-typing.cjs` 保留离线渲染来源。重建需要 Chromium、Playwright 和 ffmpeg；在仓库根目录运行本地 HTTP 服务后执行 `node tools/render-typing.cjs`。这些仅用于生成视频，不是网站运行依赖。

`assets/aa-t4-stickers.webp` 包含六款 t4 / AA 角色贴纸。另外加入用户新上传的两张原始截图 `assets/t4-promise-chat.jpg` 和 `assets/t4-cat-chat.jpg`，截图原样保留，作为“原话有图有真相”贴纸区的一部分。八款贴纸均支持点击或键盘操作，并显示回应。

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

截止时间固定为北京时间 2026-12-06 周日 24:00（UTC 2026-12-06 16:00）。截止后显示超时时长，不自动重置承诺。修改 `app.js` 的 `DEADLINE` 时同步修改 `index.html` 中日期和 datetime。页面的“尚未发布”为故事设定，未对接 AA 实时发布状态。

## 播放可见性回归检查

本地 HTTP 服务启动后，执行 `node tools/check-video-visibility.cjs`（需要 Playwright、Chromium 和 Sharp）。检查正常加载和控制脚本延迟两种顺序，断言视频不透明，并比较页面截图中的手部画面实际变化，避免“播放时间前进但看见静态图”的回归。也可通过 `T4_TEST_URL` 指向线上网址。
