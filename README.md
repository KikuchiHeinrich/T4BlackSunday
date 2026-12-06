# T4BlackSunday · AA 更新观察站

线上网站：https://kikuchiheinrich.github.io/T4BlackSunday/

为 t4 的“本周更新 AA”约定制作的静态倒计时。主插画通过用户授权使用 GPT Image，根据用户提供的角色及画风参考生成。

## 逐帧动画与角色贴纸

主插画由 GPT Image 根据原画重新绘制为四帧，`assets/t4-working-frames.webp` 是 2×2 图集，CSS 使用离散帧切换循环播放，包含打字、眨眼和猫猫表情变化。`assets/aa-t4-stickers.webp` 是 3×2 透明贴纸图集，共六款 t4 / AA 表情。

`illustrations.js` 在图集成功加载后播放，图片加载失败时显示原始主插画。页面提供暂停/播放按钮并保存选择；系统启用减少动态效果时保持静态，后台标签页暂停角色动画。角色贴纸支持点击/键盘操作，显示一条角色回应。递虚拟咖啡时会短暂加快主图动作，咖啡计数和服务端接口保持不变。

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
