# v0.7.0 测试版 成品验收

另有跨版本验收。运行 python3 tests/upgrade.py /可信的旧版解压目录/nail-muse，使用 v0.6.2 创建虚构库并验证续接、更新和回退。详见[验证范围](../docs/validation-07.md)。

推荐在解压目录运行 `python3 tests/run.py`。使用本机 Chrome、Python 3.9+ 和 Node，验收环境使用 Playwright 1.65.0。测试依赖可单独安装到仓库外，设置 NODE_PATH 指向其 node_modules。普通用户无需安装浏览器测试工具。设置 OUT 为独立临时目录可保留虚构截图。共 12 组（重启测试使用 macOS 或 Linux）测试，包含学习、容量、锁屏和交接。以下是单项运行方式。

先运行 `python3 tests/check.py` 和 `python3 tests/local.py`。浏览器测试另需 Playwright 和 Chrome。启动独立静态预览后，在项目根目录执行下列命令。

```sh
export CHROME=1
node tests/journal.cjs http://127.0.0.1:8850/ /tmp/nail-editions
node tests/owner.cjs
node tests/privacy.cjs /tmp/nail-access
node tests/history.cjs http://127.0.0.1:8850/
node tests/isolation.cjs http://127.0.0.1:8850/
node tests/site.cjs http://127.0.0.1:8850/ chromium /tmp/nail-site
```

journal.cjs 用虚构 Iris 提案实际建立隔离数据库、启动服务、核对反馈，并对照两个静态成品。检查首屏、五页、无建档入口、两种尺寸、色盘、图片解码和横向溢出。检查生成截图后再交付。其余测试覆盖旧档、冲突、试搭、恢复与数据隔离。仅使用虚构测试资料。真实 Agent 理解力、外部部署、真机和通知需另外验证。

## 云端适配

运行 `python3 tests/adapter.py` 和 `CHROME=1 node tests/cloud.cjs`。后者生成独立部署目录，用实际页面、Python 函数、两个主人浏览器会话和独立访客验证。PostgREST 由本机替身模拟，不覆盖 PostgreSQL、RLS、真实 HTTPS、Vercel 路由或真机网络。上线另按[云端验收](../docs/cloud.md)执行。
