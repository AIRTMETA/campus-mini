# 青岚院区导览台 · 联验

前端与 UE 分别运行在浏览器和独立引擎进程。网页只显示导览状态和介绍。

## 启动

1. 在项目根目录运行 `node app/api/server.mjs`，用 Chrome 打开 http://127.0.0.1:18761/ 。仅运行一套浏览器和场景。
2. 使用已获权限的账号检出子模块，按 [UE 工程流程](../../docs/ue-zh.md) 拉取工程与所需依赖。用 UE 5.9 编译 ModularStudioEditor。启动 UnrealEditor，工程文件后附以下参数。
3. 选择门诊楼或住院楼。在另一个窗口用鼠标左键点橙色球。介绍由网页显示。按重置回到总览，停止再启动服务验证断线恢复。

```text
/Engine/Maps/Entry?game=/Script/Engine.GameModeBase -game -CampusTour -windowed -ResX=960 -ResY=600 -NoScreenMessages -ExecCmds="r.EyeAdaptationQuality 0,r.DynamicGlobalIlluminationMethod 0,r.ReflectionMethod 0,r.AntiAliasingMethod 2,r.Shadow.Virtual.Enable 0"
```

## 基线

同台 Windows、Chrome、920 × 760。后端提交 9b8c997 提供根地址。新增页面前没有可用的导览界面，[实屏](proof/before.png) 显示 HTTP 404。新增后，服务可用但未连接工程时显示[等待三维窗口](proof/waiting.png)，三个按钮均不可用。

## 实测记录

2026-12-31 北京时间 16:26:04 至 16:26:19，T1 至 T6 全部通过。实测版本为网页 59543b2、后端 9b8c997、UE 5.9 程序 b6a1c3b，包含美术合并版 c47616cd。Chrome 和 UE 在同一台 Windows 电脑上分别离屏运行。本机服务使用真实回环端口。UE 使用 CampusExercise 参数把真实场景中的橙色球投影到屏幕，再调用与左键相同的射线检测。此项验证不覆盖实体鼠标与系统窗口焦点。

[服务原始时序](proof/relay.log)和[UE 镜头与命中日志](proof/engine.txt)使用 UTC，表中为请求标识前八位。

| 用例 | 操作与实测结果 | 取证 |
| --- | --- | --- |
| T1 | 743ad65a 配对成功，两楼总览，无介绍卡 | [初始页](proof/overview.png) |
| T2 | 522520cc 选择 A，等待期间未显示已选，回执后才确认 | [网页到位](proof/arrived-A.png) · [UE 门诊楼](proof/ue-A.png) |
| T3 | gate 两次命中，网页仅一个门诊入口介绍区 | [门诊入口](proof/point-A.png) |
| T4 | 0e968cfd 切 B 立即清卡，屋顶到位后两次命中 garden，只显示住院楼介绍 | [切换中](proof/pending.png) · [到位](proof/arrived-B.png) · [UE 屋顶](proof/ue-B.png) · [屋顶花园](proof/point-B.png) |
| T5 | 5f7220af 和 244a0128 两次重置，均为总览，无报错 | [重置](proof/reset.png) |
| T6 | 再开 A 卡后停止本机服务，网页三个按钮禁用，UE 回总览。重启后以 54bce98f 建立新总览，无旧卡与重放 | [窄屏](proof/mobile.png) · [离线](proof/offline.png) · [网页恢复](proof/reconnected.png) · [UE 恢复](proof/ue-reconnected.png) |

另用可控回执核对过期请求被忽略、UE 心跳超时后网页禁用。340 × 720 视口下未出现横向溢出。
