---
title: Finding the boundaries of a binding
path: finding-the-boundaries-of-a-binding
summary: A short note on keeping generated interop and handwritten code separate.
date: 2025-04-18
topic: Tooling
tone: mint
sample: true
---
Generated declarations and application code change for different reasons. A separate generated directory makes it clear what can be recreated from native headers and what needs human maintenance.

## Validate the boundary

Simple smoke tests that cross the native and managed boundary can catch mistakes a text comparison will miss, especially around layouts and calling conventions.
