/* 纯逻辑自测：node test/core.test.js */
const path = require('path');
const G = require(path.join(__dirname, '..', 'site', 'gezi-core.js'));

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓', name); }
  else { fail++; console.log('  ✗', name, extra === undefined ? '' : JSON.stringify(extra)); }
}

const sample = [
  '资料合集',
  'https://pan.baidu.com/s/1AbCdEfGhIjK 提取码: 8x2k',
  '课件 https://pan.quark.cn/s/9f8e7d6c5b4a?pwd=qr7t',
  '备份 https://www.alipan.com/s/xYz123AbC',
  '提取码: m4n6',
  'https://pan.baidu.com/s/1AbCdEfGhIjK?pwd=8x2k',
  '垃圾 https://example.com/s/123 提取码: abcd',
  'https://pan.baidu.com/s/1AbCdEfGhIjK?utm_source=wx&spm=1 提取码: 8x2k'
].join('\n');

console.log('parse');
const items = G.parse(sample);
ok('去重后 3 条', items.length === 3, items.map(i => i.url));
ok('百度识别', items[0].typeName === '百度网盘', items[0]);
ok('夸克识别', items[1].typeName === '夸克网盘', items[1]);
ok('阿里识别', items[2].typeName === '阿里云盘', items[2]);
ok('同行提取码', items[0].code === '8x2k', items[0].code);
ok('URL 里的 pwd 取到', items[1].code === 'qr7t', items[1].code);
ok('下一行提取码补上', items[2].code === 'm4n6', items[2].code);
ok('非网盘链接被丢弃', !items.some(i => i.url.includes('example.com')));

console.log('normalize');
ok('去掉 utm/spm 但保留 pwd', G.normalizeUrl('https://pan.baidu.com/s/1AbC?utm_source=wx&pwd=8x2k&spm=1')
  === 'https://pan.baidu.com/s/1AbC?pwd=8x2k', G.normalizeUrl('https://pan.baidu.com/s/1AbC?utm_source=wx&pwd=8x2k&spm=1'));
ok('去掉 hash', G.normalizeUrl('https://pan.quark.cn/s/abc#/list') === 'https://pan.quark.cn/s/abc');

console.log('输出格式');
const text = G.toText(items);
ok('toText 含提取码', text.includes('提取码: 8x2k') && text.split('\n').length === 3);
const md = G.toMarkdown(items);
ok('Markdown 有表头 + 3 行', md.startsWith('| # |') && md.trim().split('\n').length === 5);
const csv = G.toCSV(items);
ok('CSV 带 BOM 且 4 行', csv.charCodeAt(0) === 0xFEFF && csv.trim().split('\n').length === 4);
ok('统计', JSON.stringify(G.stats(items)) === JSON.stringify({ '百度网盘': 1, '夸克网盘': 1, '阿里云盘': 1 }), G.stats(items));

console.log('边界');
ok('空输入', G.parse('').length === 0);
ok('无链接文本', G.parse('今天没有链接').length === 0);
ok('重复链接只留一条且有码', G.parse('https://pan.quark.cn/s/aaa\nhttps://pan.quark.cn/s/aaa?pwd=zz9z').length === 1);
ok('未知平台不误判', G.detectType('https://example.com/x') === null);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);