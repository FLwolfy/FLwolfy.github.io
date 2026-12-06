---
production: solo
title: Ultimate Storage：跨维度共享仓库
description: 用原版容器菜单访问服务器共享仓库，支持实体仓储和按需合成。
categories: [游戏系统]
tags: [Minecraft, Java, Fabric]
start: '2026-09'
end: 'present'
cover: assets/cover.webp
---

![Ultimate Storage：跨维度共享仓库项目画面](assets/cover.webp)

## 项目与职责

独立开发 Fabric 服务端模组。仓库可存放在服务端的虚拟空间，也可以绑定一个或一批实体容器。分类根据运行时创造模式物品栏构建，兼容其他模组物品。

## 实现

取出数量不足时，可选的自动合成会递归展开配方，以仓库中的原材料补足缺口；改名、附魔等特殊物品单独归类。
