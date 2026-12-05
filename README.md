# 酒局 · 喝酒小游戏

多人聚会的喝酒小游戏网站。一台手机开局，其他人扫码用自己的手机进来，8 种玩法轮流开。

<p align="center">
  <img src="docs/home.png" width="23%" />
  <img src="docs/lobby.png" width="23%" />
  <img src="docs/wheel.png" width="23%" />
  <img src="docs/liars-dice.png" width="23%" />
</p>

## 特性

- **3 秒开局**：不用注册、不用下载，输个昵称就能开；大厅「随机开一局」跳过选择困难
- **房间制**：4 位房号 + 二维码邀请，2–12 人，断线可重连，房主掉线自动移交
- **9 种玩法**：转盘、猜数字、骰子、传炸弹、大话骰、国王游戏、反应挑战、21 点、五花果
- **本场战报**：喝了几口、被罚几次，评出「酒王 / 背锅侠 / 清流 / 气氛组」，一键生成战报图发群里
- **手感反馈**：音效 + 震动 + 彩带，结果出来有反馈；PWA 可加到桌面全屏玩
- **服务端权威**：轮次、骰子、倒计时、投票全部由 Node 服务计算并广播，全房看到同一份状态
- **单人也能玩**：人数不够自动补机器人，机器人会自己叫骰、传炸弹、投票
- **安全的尺度**：惩罚强度 轻/中/重、无酒精模式（所有「喝」换成水和表演）、18+ 提示
- **中英双语**：右上角一键切换，规则说明也是双语的
- **每个游戏都有完整说明**：大厅卡片 ⓘ 或游戏内 ? 随时查看流程、输赢判定、小技巧
- 移动端优先，暗夜霓虹视觉，iOS Safari / 安卓 Chrome / 微信内置浏览器可用

## 游戏

| 游戏 | 人数 | 一句话 |
| --- | --- | --- |
| 命运转盘 | 2–12 | 转到哪条执行哪条：喝一口、全场喝、指定一人、免死金牌… |
| 数字炸弹 | 2–12 | 1–100 藏一个数，轮流猜，踩中的人喝 |
| 骰子对决 | 2–8 | 每人两颗骰子，点数最小的喝 |
| 定时炸弹 | 3–12 | 手机挨个传，随机 9–25 秒引爆，拿在手上的人喝 |
| 大话骰 | 2–8 | 叫数吹牛，不信就开，叫假的或开错的喝 |
| 国王游戏 | 4–12 | 抽签当国王，点名号码，被点到的人执行惩罚 |
| 反应挑战 | 2–8 | 变绿立刻点，最慢的喝；提前点算抢跑 |
| 21 点 | 2–8 | 跟庄家比点数，爆牌或输的人喝一口 |
| 五花果 | 4 | 跑得快式出牌，红桃 3 先手；无花果亮牌直接赢 |

## 快速开始

```bash
npm install
npm run dev
```

- 前端（Vite）：http://localhost:5173
- 房间服务（WebSocket）：http://127.0.0.1:8787
- 手机测试：同一 Wi-Fi 下访问 `http://<你的局域网 IP>:5173`，否则二维码里的 localhost 手机打不开

一个人想先试试：创建房间后直接点任意游戏，会自动补机器人。

## 生产运行

```bash
npm run build
npm start
```

`npm start` 会在 8787 端口同时提供静态文件和 WebSocket，直接用 Nginx / Caddy 反代即可。
房间数据在内存里，重启服务会清空所有房间（聚会场景够用，不需要数据库）。

## 体验设计

参考 Jackbox 式的「房间码 + 各自手机」结构（[案例](https://dev.to/mert_koc_e1587654700e8cc8/how-i-built-wobbly-bottle-a-synchronized-multiplayer-spin-the-bottle-party-game-2kh2)）和派对游戏的快速加入流程（[需求样本](https://huggingface.co/datasets/haowang94/specbench/blob/main/projects/entertainment-trivia/requirements/sana_mirza.md)），这一版围绕三件事做优化：

1. **开局摩擦**：扫码/输码 → 昵称 → 进房，10 秒内开局；大厅提供「随机开一局」，人不够自动补机器人
2. **一局接一局**：每个游戏结束后都有「下一位 / 再来一局 / 换游戏」，不用回到首页重开；房间和玩家一直在
3. **可炫耀的收尾**：战报把一晚的输赢变成一张图，能直接发群——下一场的人就从这里来（游戏重复度会显著影响留存，[参考](https://repositorio.insper.edu.br/handle/11224/8129)）

## 部署到免费公网（Render）

仓库自带 [`render.yaml`](./render.yaml)，用 Render Blueprint 一键部署：

1. 打开 <https://render.com/deploy?repo=https://github.com/Mingqiang77/drinkgame>
2. 用 GitHub 登录，授权 Render 读取这个仓库
3. 点 **Apply**，等 2–3 分钟构建完成
4. 得到 `https://drinkgame-xxxx.onrender.com`，手机和电脑都能直接打开

免费实例的注意点：

- 15 分钟没人访问会休眠，下次打开需要 30–60 秒唤醒（唤醒后正常）
- 房间存在内存里，服务重启或休眠会清空正在进行的房间（聚会场景够用）
- 只能跑**单个实例**，多实例会导致房间不同步；免费计划默认就是 1 个
- 纯静态托管（Vercel / Netlify / GitHub Pages）跑不了 WebSocket 房间，必须用这种带 Node 进程的方案

## 技术栈

- 前端：React 19 + TypeScript + Vite，手写 CSS（无 UI 框架），WebAudio 合成音效
- 后端：Node + `ws`，单进程；房间与游戏状态保存在内存
- 共享逻辑：`src/shared/` 下的游戏 reducer 同时被服务端和客户端引用，类型共用
- 测试：无头浏览器截图脚本 + WebSocket 端到端冒烟测试

## 目录结构

```
src/
  shared/          共享协议、游戏 reducer、卡池、机器人 AI
  games/           8 个游戏的界面组件 + 规则弹窗
  screens/         首页、大厅、游戏壳
  components.tsx   头像、弹层、骰子等基础组件
  rules.ts         各游戏的规则文案（中/英）
  net.ts           WebSocket 客户端
server/            ws + 静态文件服务
scripts/           冒烟测试与截图脚本（开发用）
```

## 测试

先启动服务（`npm run dev` 或 `npm run dev:server`），然后：

```bash
node scripts/smoke.mjs
```

会模拟 4 个客户端把 8 个游戏走一遍，包含房间、隐藏信息、机器人、设置权限等 40+ 项断言。

`scripts/shots.mjs`、`scripts/rules-shot.mjs` 等需要先以 `--remote-debugging-port=9222` 启动 Edge/Chrome，用于自动截图回归。

## 说明

本项目面向 18+ 人群，鼓励适量饮酒、开心为主。内置无酒精模式，把惩罚全部替换成水和表演；任何游戏都不强制喝酒。

## License

MIT
