# 青岚本机中转服务 v1

在仓库根目录用 Node.js 24 运行 `node app/api/server.mjs`。在同一台电脑启动一个 UE 导览窗口和一个浏览器页面 http://127.0.0.1:18761/ 。网页由前端岗交付，缺少该文件时根地址返回 404。按 Ctrl+C 可停止服务。服务只监听回环地址，不存储个人信息。

## 接口约定

双方每 200 毫秒左右以 JSON 发送一次 POST。网页使用 /web，工程使用 /engine。单次请求不超过 1 KiB，等上一轮返回再发下一次。每端生成一个稳定的随机 id，另一个实例须等旧实例失联。

| 发送者 | 载荷例子 | 处理 |
| --- | --- | --- |
| 任一端 | `{"id":"view-1"}` | 心跳，同时拉取最新状态 |
| 浏览器 | `{"id":"view-1","revision":"上次回执标识","select":"A"}` | 等两端就绪后才接收 A、B 或 overview。每次选楼或重置都换新标识 |
| 工程 | `{"id":"scene-1","revision":"当前请求标识","arrived":"A"}` | 仅在镜头实际到位后发送 |
| 工程 | `{"id":"scene-1","revision":"当前请求标识","point":"gate"}` | 确认到位后 A 仅接收 gate，B 仅接收 garden |

响应固定为 `{online, revision, view, arrived, point}`。online 表示两端均在线。view 表示目标，arrived 才表示到位。point 为空或当前点位。未配对、目标切换、任一端心跳超出 1.8 秒或服务重启都会清空点位。断开时两端立即禁用，重连只做心跳，不重放断线期间的请求。两端重新配对后用新标识确认总览。

## 可复核记录

运行 `node --test app/api/server.test.mjs`。2026-12-31 在 Windows、Node.js 24.15.0 中通过 2 项。下表摘录当轮日志，标识只列前八位，重跑时变化。

| 标识 | 两端事件 | 结果 |
| --- | --- | --- |
| d953d980 | paired → select overview → arrived overview | 初次配对，无卡 |
| 3fe5150d | select A → arrived A → gate × 2 | 忽略上一轮回执，仅保留一个 gate |
| 4d0cfef3 | select B → arrived B → garden × 2 | 清空门诊卡，仅保留 garden |
| 33b6bcbf、f6586a57 | 两次 select overview → arrived overview | 标识不同，均无卡 |
| c06205a1 之后 | 再选 A，模拟超时，旧点位迟到 | 离线后重新配对，新总览不接受旧事件 |

状态机用两个模拟端验证，HTTP 测试使用真实回环端口。真实 UE 镜头与点击另见双端联验。
