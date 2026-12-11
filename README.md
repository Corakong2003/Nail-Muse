![Nail Muse · Your taste, your nails, your AI.](docs/previews/cover.webp)

# 让你的 Agent 做你的私人美甲设计师

把做过的美甲、最近的收藏，或一句「我只喜欢无名指上的那条银线」发给你的 Agent。它会和你确认审美，为你设计下一副美甲，搭好一个能逐指试搭、保存手稿、记录上手感受的私人网站。

[复制启动词](README.md#把这段话发给你的-agent) · [第一次使用](docs/start.md) · [已有个人站](docs/access.md) · [隐私](PRIVACY.md) · [English](README.en.md)

![同一个 Agent，两种私人工作室。Rose Archive 用蓝白格纹、瓷器和雾蓝杏仁甲，Amber Hours 用琥珀摄影、酒红色和短方圆甲。](docs/previews/worlds.webp)

*Rose Archive 是匿名改编的展示稿。Amber Hours 来自随项目提供的 Iris 示例站。你可以让 Agent 重新设计整套视觉，沿用试搭、收藏和反馈功能。*

## 把这段话发给你的 Agent

把 [Nail Muse 仓库链接](https://github.com/Corakong2003/Nail-Muse)交给能读写文件、运行本机命令的 Agent。它打不开链接时，点 GitHub 的 **Code → Download ZIP**，解压后让它打开含有 `AGENTS.md` 的文件夹。

```text
请读项目里的 AGENTS.md 和 docs/agent-first.md，做我的私人美甲设计师。

从我发来的照片和描述开始，分清做过、想做、只欣赏和网页风格参考。告诉我你看懂了什么、依据是什么、哪里还不确定。缺什么再问，不要让我重复填表。

请提出网站风格和第一期美甲方案，说明你的能力和资料保存范围。每次等我回复 1 批准当前方案再动手。

批准后请直接建好并检查网站，给我能打开的入口和下次重开的方法。已有档案就接着用。以后先读我的反馈，再提下一期。

默认本机私人使用。登录账号、向其他服务发送资料、付费、设置定时任务或公开之前，分别征得我同意。
```

### 从一张图开始

可以一次发几张，也可以只聊上回做完的感受。下面这些话都能直接用。

| 你手边有什么 | 可以这样告诉 Agent |
| --- | --- |
| 做过的美甲 | 这副戴了三周还很喜欢，下次想短一点。 |
| 最近想做的款 | 喜欢这张的银点，想再小一点，底色还没想好。 |
| 网站风格参考 | 喜欢这张杂志的字体和留白，配色只用于网页。 |
| 小红书、抖音收藏 | 这是我整理的截图和摘要。先找共同点，告诉我哪些判断还拿不准。 |

无需提供社交账号或密码，也不用在网站重填资料。想让 Agent 查看更多收藏，可以另行限定平台、范围和期限，只读，不点赞、不关注、不评论。平台能否访问取决于实际权限。

## 打开网站以后

**看它懂了你多少。** 「我的审美」用甲型、色盘和局部细节展示判断。首页告诉你这期为什么选这副。你可以从当季趋势、特别场合和个人风格里挑一个方向，也可以三个都试。

**把喜欢的细节拼成一副。** 在灵感馆挑参考，到设计室逐指调整，保存手稿，把十指搭配和做法带给美甲师。

**戴过再告诉它。** 比如「银点很喜欢，但这次太凸了，勾头发」。下次复盘，Agent 可以保留银色和疏密，改成平面的银漆点。只针对这副的意见，就留在这副记录里。

保存反馈后，等你主动找 Agent 复盘，或按另行约定并已启用的计划处理。下次可以直接发这句。

```text
请读上次复盘之后的新反馈。告诉我哪些判断变了、哪些只适用于上一副。
结合近期趋势，给我下一期方案，附上来源和日期。等我回复 1 后更新网站。
```

## 选择适合你的用法

- **只在电脑上用**　默认本机私人。让 Agent 检查 Python 3.9+，交付可打开的地址和下次重开的入口。使用的 Agent 如何处理对话和图片，请单独核对。
- **也想在手机上用**　可选[跨设备同步](docs/cloud.md)。先确认上传范围、账号和费用，再部署自己的 Vercel 和 Supabase。两端用主人入口登录。
- **想给朋友看**　只分享你选定的款式和图片。[访客选集](docs/privacy-sharing.md)可设密码或免密。保留主人入口自用，撤回链接无法收回已下载的副本。
- **想用 AI 出图**　基础试搭无需另接模型 API。可让有绘图能力的 Agent 经授权制作效果图。自接模型有开发接口，当前网页尚未内置实时生图。

想先逛逛？下载并解压，在浏览器打开 [Mira 的咖啡馆](website/index.html) 或 [Iris 的琥珀摄影集](website/iris.html)。两者使用虚构档案。正式建站后，请使用 Agent 交给你的个人入口。

## 使用指南与项目状态

**v0.7.0-beta.1 · [下载测试版](https://github.com/Corakong2003/Nail-Muse/releases/tag/v0.7.0-beta.1)** · [已验证的范围](docs/validation-07.md) · [升级与备份](docs/upgrade.md) · [发布检查](docs/release.md)

- [第一次建站](docs/agent-first.md) · [完整示例](examples/local/iris.md) · [中英文启动词](prompts/getting-started.md)
- [整理收藏](workflows/collection.md) · [理解审美](workflows/learning.md) · [反馈如何影响推荐](docs/learning-contract.md)
- [趋势研究](workflows/trends.md) · [原创设计](workflows/design.md) · [维护与回访](workflows/maintenance.md)
- [Agent 工作约定](AGENTS.md) · [换 Agent 或续接](docs/operations.md) · [隐私](docs/privacy.md) · [视觉与发布](workflows/publishing.md)
- [本机接口](docs/local-interface.md) · [旧版手记](docs/journal.md) · [验收测试](tests/README.md)

原创代码、文档与提示词采用 [MIT](LICENSE)。示例图片可用于个人建站和非商业演示，详见[图片及品牌使用范围](ASSETS.md)。
