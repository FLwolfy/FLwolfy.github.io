---
production: solo
title: InnoEngine：跨平台游戏引擎
sticky: true
description: 用同一套资产、场景和脚本机制，支撑可替换后端和不同平台的编辑器及运行时。
categories: [引擎开发]
tags: [C#, .NET, 插件架构]
start: '2025-01'
end: 'present'
cover: assets/cover.webp
---

![InnoEngine：跨平台游戏引擎项目画面](assets/cover.webp)

## 项目与职责

独立开发。引擎把序列化、事件和资源生命周期放在下层，渲染、输入、音频与平台接口则通过适配器接入。这样更换后端时，不必重写游戏的场景和资产逻辑。

## 实现

编辑器提供场景视图、游戏视图、层级、属性检查和节点式着色器编辑器。场景快照也用于编辑模式与运行模式之间的切换。

[查看项目](https://github.com/Wolfiora/InnoEngine)
