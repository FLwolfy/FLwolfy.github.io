---
title: Building an infinite wheel
path: building-an-infinite-wheel
summary: What an osu!-inspired menu teaches about input, motion, and rendering.
date: 2025-05-22
topic: Interface design
tone: rose
sample: true
---
An interface can respond instantly to input without jumping straight to its final position. The original BlogX wheel uses a target offset to track what the user asked for, and a visual offset to track what has been drawn.

## Keep the moving parts small

A wheel only needs to draw what is visible. The BlogX version recycles a small set of on-screen slots rather than laying out the entire archive in an arc. This site also keeps the regular article index outside the wheel, so browsing never depends on an animation.

## Give input a clear endpoint

When scrolling stops, the wheel settles on the closest entry. Buttons and arrow keys move a full entry at a time; reduced-motion mode skips interpolation.
