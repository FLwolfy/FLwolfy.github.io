---
production: team
title: PlanetX：国家发展与外交策略模拟
description: 在 Unity 策略模拟中实现事件周期、延迟生效机制与数据导入工具。
categories: [游戏开发]
tags: [Unity, C#, Python]
start: '2023'
end: '2023'
cover: assets/cover.webp
---

![世界地图与国家发展指标](assets/cover.webp)

## 项目与职责

PlanetX 是一款团队制作的策略模拟游戏。玩家在发展国内经济、分配自然资源和争取国际支持之间做取舍。「世界大会」开启新的事件周期，而政策的结果可能在数轮后才生效。

## 系统与工具

我参与玩法与数据结构设计，负责科技树和事件数据的加载与反序列化，以及事件周期推进。科技节点的先决条件以邻接表组织；待生效的事件后果和科技进度进入临时池，由后续周期结算或移除。

我与队友共同开发了 Python 工具 JSONGenerator，将策划人员维护的 Excel 表格按模板转换成嵌套 JSON。我实现了自定义列映射、类型转换和导出前预览。
