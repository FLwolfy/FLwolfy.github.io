---
name: add-page
description: Add an Astro route using the existing site layout and locale boundary.
---

Create a route under src/pages (under cn for Simplified Chinese), and compose SiteLayout and PageHead. Pull collection data through the existing helpers. Set navigation state and metadata; add links only when the route exists, and do not duplicate styling for translated content.
