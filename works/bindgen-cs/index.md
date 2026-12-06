---
production: solo
title: BindGen-CS：C/C++ 绑定生成器
description: 把原生头文件和目标平台配置转成 C# 绑定、桥接源码及诊断信息。
categories: [开发工具]
tags: [C#, C++, 工具链]
start: '2026-04'
end: 'present'
cover: assets/cover.webp
---

![BindGen-CS：C/C++ 绑定生成器项目画面](assets/cover.webp)

## 项目与职责

独立开发。最初为 InnoEngine 接入 SDL3、bgfx 等原生库，后来把重复的绑定工作整理为独立的 CLI 和可嵌入的 C# API。作品集将这项引擎绑定工作追溯到 2025 年；此处起始月按独立公开仓库记录。

## 实现

工具将解析、语义处理和源码生成分开，输出清单方便检查 ABI 和生成结果。需要原生桥接时，由使用它的项目将桥接源码与本地库一起编译。

[查看项目](https://github.com/FLwolfy/BindGen-CS)
