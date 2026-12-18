import assert from 'node:assert/strict';
import test from 'node:test';
import { readFavorites, toggleFavorite } from '../src/lib/favorites.js';

test('signed-out favorites survive the rename and an emptied list stays empty', (t) => {
  const movie = { _id: 'm1', title: 'Film' };
  const saved = new Map([['nitro_favorites', JSON.stringify([movie])]]);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  } });
  globalThis.window = new EventTarget();
  t.after(() => {
    delete globalThis.localStorage;
    delete globalThis.window;
  });

  assert.deepEqual(readFavorites(), [movie]);
  assert.equal(toggleFavorite(movie), false);
  assert.equal(saved.get('showlatch_favorites'), '[]');
  assert.deepEqual(readFavorites(), []);
  assert.equal(toggleFavorite(movie), true);
  assert.deepEqual(readFavorites(), [movie]);
});
