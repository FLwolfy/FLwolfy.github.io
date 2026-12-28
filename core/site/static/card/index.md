---
title: FLwolfy · Digital business card
layout: false
engine: html
---
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Download FLwolfy's digital business card with a random quote from the archive.">
  <title>FLwolfy · Digital business card</title>
  <link rel="stylesheet" href="./card.css">
  <script type="module" src="./card.mjs"></script>
</head>
<body>
  <main>
    <header>
      <a href="/">← Homepage</a>
      <h1>Digital business card</h1>
      <p>FLwolfy · A new quote from the archive on each visit</p>
    </header>
    <div class="actions">
      <a id="download" class="primary" download="FLwolfy-card.png" hidden>Download PNG</a>
      <button id="randomize" type="button" disabled>Randomize Quote</button>
      <div role="group" aria-label="Card color theme">
        <button type="button" data-theme="light" aria-pressed="false" disabled>Light</button>
        <button type="button" data-theme="dark" aria-pressed="false" disabled>Dark</button>
      </div>
    </div>
    <p id="status" role="status">Preparing your PNG…</p>
    <noscript><p>JavaScript is required to assemble the PNG in your browser.</p></noscript>
    <img id="preview" width="1400" height="860" alt="Preview of FLwolfy's digital business card" hidden>
    <p id="quote"></p>
  </main>
</body>
</html>
