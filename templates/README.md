# 私人档案格式 v1

复制到仓库外的私人目录。Agent 负责维护，用户用自然语言即可。UTF-8，日期用 YYYY-MM-DD，未知留空或 JSON null。时区由用户指定。编号稳定，不随排序变化。示例见 [Mira](../examples/mira/README.md)。

| 文件 | 写入规则 |
|---|---|
| profile.json | 当前判断的摘要。site 单独存网页偏好。每条判断含 id、dimension、scope、claim、status、support、counter、next、updated。support 和 counter 为证据编号数组 |
| collection.csv | 每个来源作品一行 C 编号。files 用竖线分隔相对路径。coverage 可用 full、partial、title、unseen、description。描述来自本人时用 description。related 关联同源编号 |
| wear-history.csv | 每副实际佩戴一行 W 编号，日期和回访分开。满意与复做用 yes、no、mixed 或空。历史参考图不计实做 |
| recent-intent.csv | I 编号，近期想试的对象、场合、有效期、状态和依据。到期复核，保留历史 |
| feedback.json | 按顺序追加 E 事件。字段见下方。跨用户不合并 |
| design.md | 每版另存 D 编号，保留预测，关联实做与修改 |
| trend-report.md | 每期另存 T 编号。保留出处和样本限制 |
| maintenance.json | 只记录已确认的维护范围、时区、任务编号、核验状态及最后成功时间。空数组表示未记录任务 |
| change-log.md | 每轮记录旧判断、触发依据、新判断、下一次具体变化和实际生效位置 |

反馈事件字段如下。

- id、date、kind、object、dimension、scope、value、quote、target、test。object 可指 C、W、D、I 或明确的网页元素。quote 是原话，转述须注明。
- kind 可为 admire、want、reject、correct、wore、satisfaction、repeat、undo。value 可直接写自然语言。撤回事件的 target 指向较早的非测试、非撤回事件，其余为 null。测试记录 test 为 true，永不进入画像。撤回错误时另记一条新反馈。
- 同对象、维度、范围和同一问题按最后有效记录解释。相互独立的信号可以并存。更新后检查所有引用，包括被撤回证据影响的派生结论。
- 维护任务建议记录 kind、timezone、schedule、channel、scope、expires、external_id、verified_at、next_run、last_success、status。外部调度器回读成功才能标为 active。保存文件本身不会创建提醒。

多设备修改先比较版本。使用同目录临时文件，校验后替换，保留可恢复的上一版。若用户只授权聊天，不写这些文件。

没有长期存储时可用[交接摘要](handoff.md)。无需每次重复发送整套资料。
