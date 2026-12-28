import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chooseQuote, parseHistory, selectTheme, wrapText } from '../site/static/card/card.mjs';

test('reads archive sections, multiline quotes and authors without reweighting repeated entries', () => {
  const history = [
    '##### [12/28/26] LATEST QUOTES UPDATE TIME #####',
    '## QUOTE 1', '"One &', 'two."', '--- Author A',
    '################################################',
    '------------------------------------------------',
    '## QUOTE 1', '"One & two."', '--- Author A',
    '[QUOTE 2]', '# A comment', '"Three."',
  ].join('\r\n');
  assert.deepEqual(parseHistory(history), [
    { text: 'One & two.', author: 'Author A' },
    { text: 'Three.', author: '' },
  ]);
});

test('rejects an empty quote archive but allows rerendering its only quote', () => {
  const empty = parseHistory('## QUOTE 1\n--- No body\n------------------------------------------------');
  assert.deepEqual(empty, []);
  assert.throws(() => chooseQuote(empty), /No quotes/);
  const single = { text: 'One quote', author: '' };
  assert.equal(chooseQuote([single], single), single);
});

test('samples the archive and skips the current quote when randomizing', () => {
  const quotes = parseHistory('[QUOTE 1]\nOne\n[QUOTE 2]\nTwo\n[QUOTE 3]\nThree');
  assert.equal(chooseQuote(quotes, undefined, () => .99), quotes[2]);
  assert.equal(chooseQuote(quotes, quotes[0], () => 0), quotes[1]);
});

test('supports theme overrides and falls back to the system theme', () => {
  assert.equal(selectTheme('dark', false), 'dark');
  assert.equal(selectTheme('light', true), 'light');
  assert.equal(selectTheme('invalid', true), 'dark');
  assert.equal(selectTheme(null, false), 'light');
});

test('wraps between words and breaks oversized tokens without splitting surrogate pairs', () => {
  const measure = value => [...value].length;
  assert.deepEqual(wrapText('one two', 4, measure), ['one', 'two']);
  assert.deepEqual(wrapText('大𠀀中文', 2, measure), ['大𠀀', '中文']);
  assert.deepEqual(wrapText('', 2, measure), []);
});
