import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { verifyDashboard } from '../scripts/verify-dashboard.mjs';

test('both wrappers share the startup module and reject drift', () => {
  verifyDashboard();
  assert.match(readFileSync('entrypoints/home/main.ts', 'utf8'), /@\/src\/dashboard\/start/);
  for (const file of ['index.html', 'main.ts']) {
    assert.throws(() => verifyDashboard(path => path === 'entrypoints/home/' + file ? 'changed' : ''), /wrappers differ/);
  }
});

const code = ts.transpile(readFileSync('src/dashboard/start.ts', 'utf8'), {
  module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
});
for (const [page, preference, expected] of [
  ['newtab', undefined, 'address-bar'],
  ['newtab', false, 'address-bar'],
  ['newtab', 'error', 'address-bar'],
  ['newtab', 'once', 'redirect'],
  ['newtab', true, 'redirect'],
  ['home', true, 'search'],
  ['home', false, 'search'],
]) {
  test(page + ' preference ' + preference + ' yields ' + expected, async () => {
    const actions = [];
    const location = {
      pathname: '/' + page + '.html',
      href: 'chrome-extension://test/' + page + '.html',
      replace: url => actions.push(url),
    };
    runInNewContext(code, {
      location, URL, exports: {},
      require: () => ({
        takeSearchRequest: () => preference === 'once',
        STORAGE_KEYS: { searchFirst: 'focus' },
        getLocal: async (key, fallback) => {
          if (preference === 'error') throw Error('storage unavailable');
          return preference ?? fallback;
        },
        mountDashboard: ({ initialFocus }) => actions.push(initialFocus),
      }),
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(actions, [expected === 'redirect' ? 'chrome-extension://test/home.html' : expected]);
  });
}

test('repeated focus uses the native route once and clears failed requests', async () => {
  const exports = {};
  const calls = [];
  const storage = new Map();
  const update = async (id, { url }) => {
    if (id !== 5) throw Error('tab closed');
    calls.push(url);
  };
  runInNewContext(ts.transpile(readFileSync('src/dashboard/searchFocus.ts', 'utf8'), {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  }), {
    URL, exports, require: () => ({ browser: { tabs: { update } } }),
    location: { href: 'chrome-extension://test/newtab.html', replace: url => calls.push(url) },
    sessionStorage: {
      getItem: key => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
      removeItem: key => storage.delete(key),
    },
  });
  await exports.navigateToSearch(5, false);
  assert.equal(calls.pop(), 'chrome-extension://test/home.html');
  assert.equal(exports.takeSearchRequest(), false);
  for (let i = 0; i < 3; i++) {
    await exports.navigateToSearch(5, true);
    assert.equal(calls.pop(), 'chrome://newtab/');
    assert.equal(exports.takeSearchRequest(), true);
    assert.equal(exports.takeSearchRequest(), false);
  }
  await assert.rejects(exports.navigateToSearch(6, true), /tab closed/);
  assert.equal(exports.takeSearchRequest(), false);
});
