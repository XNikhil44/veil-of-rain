// Produce a portable offline edition from the same sources as index.html.
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');

const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + read('style.css') + '</style>')
  .replace(/<script src="((?:src|forge)\/[a-z]+\.js)"><\/script>/g,
    (_, file) => '<script>\n"use strict";\n' + read(file) + '\n</script>')
  .replace(/assets\/[a-z]+\.mp3/g, file =>
    'data:audio/mpeg;base64,' + fs.readFileSync(path.join(__dirname,file)).toString('base64'));
const target = path.resolve(process.argv[2] || 'Veil-of-Rain.html');
fs.writeFileSync(target, html, {flag:'wx'});
console.log('Wrote',target);
