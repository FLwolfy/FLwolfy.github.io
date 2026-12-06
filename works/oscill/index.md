---
production: team
title: Oscill：多普勒效应平台解谜
description: 用角色移动改变波的频率，打破不同类型的石块。
categories: [游戏开发]
tags: [Unity, C#, Game Jam]
duration: 6 天（Game Jam）
cover: assets/cover.webp
---

![Oscill 游戏主菜单](assets/cover.webp)

## 项目与职责

Oscill 是团队在六天 Game Jam 中用 Unity 制作的 2D 平台解谜游戏。我参与核心概念和玩法设计，负责角色操控、波形破石判定和平台跳跃机制。

## 实现

角色靠近或远离石块时，同一个发波动作会产生不同的频率变化；两种石块分别只响应频率上升或下降的波。玩家可以通过观察波纹压缩或拉伸学习规则，不必先读物理公式。

跳跃、二段跳、冲刺和发波由独立状态管理，便于在短周期内调整手感。关卡可直接配置移动平台的多节点路径，将移动、跳跃和发波组合成谜题。
