import { readFileSync } from 'node:fs';

// Run as WXT loads its config so direct builds and package scripts both
// reject page-specific markup, scripts or CSS imports. Ignore Windows EOLs.
export function verifyDashboard(read = path => readFileSync(path, 'utf8')) {
  for (const file of ['index.html', 'main.ts']) {
    const wrapper = page => read('entrypoints/' + page + '/' + file).replace(/\r\n/g, '\n');
    if (wrapper('home') !== wrapper('newtab')) {
      throw new Error('OpenDial dashboard wrappers differ: ' + file + '. Edit src/dashboard instead.');
    }
  }
}
