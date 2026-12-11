# 从自己的 Agent 开始使用云端版

已有 v0.6 项目先读[增量升级](upgrade.md)，不要重复创建主表。

可以直接说「我想在手机和电脑上看同一本美甲集，只给自己用。请先说明哪些资料会离开电脑、需要哪些账号、费用和如何退出。等我批准再操作。」

| 使用方式 | 主人怎么看 | 其他人能看什么 |
|---|---|---|
| 本机 | 在自己的电脑上打开 | 默认关闭，可选[本机访客模式](privacy-sharing.md) |
| 云端私人 | 手机、电脑用主人密码登录 | 只有通用界面 |
| 云端分享 | 主人入口保持密码保护 | 独立访客地址只展示批准过的选集，可另设密码 |

网页保持成品体验。用户通过对话决定权限、设计和维护。没有云账号也能继续使用本机版。云端每位主人独用一套 Vercel 项目和 Supabase 项目。当前实现面向小型私人档案，已有一次独立托管验证，见[验证范围](validation-07.md)。新项目仍须独立验收。

## 先确认资料和费用

1. Agent 列出供应商、区域、账户归属、预计用量、预算提醒、保留与删除方式。用户自己登录平台和设置密钥。不要把平台密码、服务密钥或备份贴进聊天、日志或仓库。
2. 逐项核对准备上传的资料。主人档案包含收藏、实做、判断、反馈、历史、手稿和内嵌预览图。终端预览会省略图片内容，必须另外核对实际图片。若只批准部分资料，先建立独立精简档案。云端私人也会把获准档案交由托管平台处理，数据库管理员能读取。网页展示许可另行确认。
3. 先用虚构案例验证独立测试环境。真实账号操作、付费、资料迁移、发布和开启分享分别按批准范围执行。默认不自动联网、不启用外部 AI 或定时任务。

## 建站步骤，供 Agent 执行

在仓库根目录运行。先用[本机流程](agent-first.md)完成用户认可的设计。以下路径均为示例，私人目录放在仓库外且避免自动同步。

```sh
python3 server/muse.py backup /private/path/approved.json
python3 cloud/manage.py init /private/path/approved.json
python3 cloud/manage.py build /private/path/new-deploy
```

- build 只生成独立部署目录。核查 public 下全部文件，包括通用脚本、虚构 Mira 和图片，均须允许公开。个人定制请通过私有 site 数据实现。改过静态模板时必须重新审查。禁止部署整个源码仓库或本机服务。
- 获准后，在用户新建的专用 Supabase 项目 SQL Editor 执行一次 [schema.sql](../cloud/schema.sql)。确认 Data API 可用，表开启 RLS，anon 和 authenticated 无表权限。不要与其他业务共用项目。服务密钥具备高权限。
- 在受保护的本地执行环境和 Vercel 生产环境配置 MUSE_SUPABASE_URL（https://项目编号.supabase.co，无尾斜线）和 MUSE_SERVER_KEY（sb_secret_ 开头的服务端密钥）。Vercel 另设 MUSE_ORIGIN 为唯一正式 HTTPS 源，含协议，无路径、尾斜线或通配符。禁止将密钥暴露给浏览器、构建日志或预览环境。另一个域名的请求会被拒绝。
- 只在用户批准迁移后初始化。主人在自己的交互终端输入独立长密码。已存在的云档案不会被覆盖。云端从版本 1 开始，保持档案编号。旧服务停止写入，后续只维护云端这一份。两套数据库没有自动双向复制。

```sh
python3 cloud/manage.py init /private/path/approved.json --approve
python3 cloud/manage.py status
```

- 将 new-deploy 作为独立 Vercel 项目根目录，使用 Other、public 输出目录和自带 vercel.json。先确认部署目标，获准后部署。核对 Python 函数 /api/gateway、静态首页和 /visit.html。不要将私人数据放进部署包。开启平台请求限速和用量提醒，限制预览部署。不要为测试擅自关闭平台保护。
- 主人访问根地址，访客仅用 /visit.html。使用不同浏览器环境演示，避免共用已登录的主人会话。主人和访客的凭证分别存于标签页会话，服务器只留摘要，最长八小时。密码使用随机盐和 PBKDF2。每类密码连续失败六次按一分钟窗口限速。共享密码无法识别具体访客，改密会影响所有使用该密码的人。

## 同步、维护与撤回

网页修改会排队提交。等同步提示消失再关页。前台约每 15 秒或重新聚焦时检查版本，有新内容时点刷新。并发编辑会拒绝过期写入。断网、冲突、超限时先导出本页。登录失效时先重新验证，重新连接或登录后以最新版本为准，逐项合并。强制关页可能丢失未提交内容。没有离线自动合并。

```sh
python3 cloud/manage.py read --since 1
python3 cloud/manage.py backup /private/path/before-update.json
python3 cloud/manage.py update /private/path/next.json
python3 cloud/manage.py update /private/path/next.json --approve
python3 cloud/manage.py shared
python3 cloud/manage.py share /private/path/selection.json
python3 cloud/manage.py share /private/path/selection.json --approve
python3 cloud/manage.py revoke --approve
python3 cloud/manage.py passwd --approve
```

- 各命令独立执行。更新沿用本机 profile 和 base 校验，先读反馈、提出变化、批准后写回并回读。read 返回当前完整文字和最近 200 次以内的变动字段，图片省略。定期复盘需另行安排。云端没有本机 SQLite 的自动检查点，重要修改前另存备份。
- share 采用[选集格式](privacy-sharing.md)，逐项批准。密码模式重新分享即可更换访客密码。passwd 只改主人密码。revoke 立即拒绝后续访客请求，已打开页面下次复查时关闭。选集固定，删除原图时也要检查选集。下载和截图无法收回。
- Vercel 有[请求与响应大小限制](https://vercel.com/docs/functions/limitations)。本实现将紧凑主人文档限制在 3.6 MB，图片和上次恢复副本分开存储。详情见[数据边界](upgrade.md)。原图另存，避免堆积。达到限制时先备份再精简。持续打开页面会产生平台请求。
- 停用时先撤销分享、暂停写入、备份并核对。用 `python3 server/muse.py --db /private/path/new.sqlite migrate /private/path/backup.json --approve` 迁回全新私人库。备份包含当前档案，不含登录信息、选集和服务端事件日志。核对后按授权停用部署、轮换密钥、清理数据库和旧备份，说明供应商保留期。

## 上线验收

保持私人模式，在本机另设 MUSE_PUBLISHABLE_KEY 为同项目可公开密钥，设置正式 MUSE_ORIGIN 和 MUSE_SUPABASE_URL，运行 `python3 cloud/verify.py`。它只检查匿名入口、函数拒绝访问、匿名数据库权限和部分缓存头。失败时先保持关闭，检查域名、平台保护和函数日志。

随后用真实手机与电脑分别登录虚构测试站。验证收藏、手稿、重开、同时编辑、断网重试、Agent 更新、备份迁回、访客改密和撤销。核对未登录响应、媒体与部署文件。完成前不得宣称真实同步已验收。

参考 [Vercel Python](https://vercel.com/docs/functions/runtimes/python) 和 [Supabase 密钥说明](https://supabase.com/docs/guides/api/api-keys)。

## 可选 AI

基础浏览、十指试搭、反馈和同步均不依赖模型。用户自己的 Agent 可以在聊天中研究和设计，按相同更新流程交付。另有[可选设计适配器](../cloud/design_adapter.py)，供开发者在可信环境传入服务商函数。只传单独批准的简述，返回经过校验的配方提案。默认关闭，没有内置付费接口、自动出图或网页实时生成。未来接入时另行确认提供商、数据范围和费用。
