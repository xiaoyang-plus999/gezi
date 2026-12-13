/* gezi-core.js —— 网盘链接解析内核（浏览器 + Node 通用） */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GeziCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var NETDISKS = [
    { id: 'baidu',  name: '百度网盘',  hosts: ['pan.baidu.com', 'yun.baidu.com', 'eyun.baidu.com'], color: '#4e6ef2' },
    { id: 'quark',  name: '夸克网盘',  hosts: ['pan.quark.cn'], color: '#5b8cff' },
    { id: 'ali',    name: '阿里云盘',  hosts: ['www.alipan.com', 'alipan.com', 'www.aliyundrive.com', 'aliyundrive.com'], color: '#ff6a00' },
    { id: '115',    name: '115',      hosts: ['115.com', '115cdn.com', 'anxia.com'], color: '#2f7bff' },
    { id: '189',    name: '天翼云盘',  hosts: ['cloud.189.cn'], color: '#0a7cff' },
    { id: '123',    name: '123云盘',   hosts: ['www.123pan.com', '123pan.com', 'www.123684.com', 'www.123865.com'], color: '#3d7fff' },
    { id: 'lanzou', name: '蓝奏云',    hosts: ['lanzou.com', 'lanzoui.com', 'lanzoux.com', 'lanzouy.com', 'lanzouw.com', 'lanzn.com'], color: '#00a0ff' },
    { id: 'xunlei', name: '迅雷云盘',  hosts: ['pan.xunlei.com'], color: '#1a8cff' },
    { id: 'uc',     name: 'UC 网盘',   hosts: ['drive.uc.cn'], color: '#ff7a1a' },
    { id: '139',    name: '移动云盘',  hosts: ['yun.139.com'], color: '#00a6a6' },
    { id: 'weiyun', name: '腾讯微云',  hosts: ['share.weiyun.com'], color: '#2b7cff' },
    { id: 'ctfile', name: '城通网盘',  hosts: ['545c.com', 'ctfile.com', 'url85.ctfile.com'], color: '#f5a623' },
    { id: 'cow',    name: '奶牛快传',  hosts: ['cowtransfer.com'], color: '#22c55e' },
    { id: 'wss',    name: '文叔叔',    hosts: ['wenshushu.cn'], color: '#f97316' },
    { id: 'jianguo',name: '坚果云',    hosts: ['www.jianguoyun.com', 'jianguoyun.com'], color: '#16a34a' },
    { id: 'onedrive',name:'OneDrive', hosts: ['1drv.ms', 'onedrive.live.com'], color: '#0078d4' },
    { id: 'gdrive', name: 'Google Drive', hosts: ['drive.google.com'], color: '#1a73e8' },
    { id: 'mega',   name: 'MEGA',     hosts: ['mega.nz', 'mega.co.nz'], color: '#d9272e' }
  ];

  var HOST_MAP = {};
  NETDISKS.forEach(function (d) { d.hosts.forEach(function (h) { HOST_MAP[h] = d; }); });

  // 这些查询参数是跟踪/无意义的，保留 pwd、code 之类
  var KEEP_PARAMS = ['pwd', 'passcode', 'code', 'password', 'sharekey', 'surl', 's'];
  var URL_RE = /https?:\/\/[^\s<>"'）)】\]，,；;]+/g;
  var CODE_PATTERNS = [
    /(?:提取码|访问码|密码|口令|提取密码|分享密码)\s*[:：=]?\s*([a-zA-Z0-9]{4,8})/,
    /[?&](?:pwd|passcode|code|password)=([a-zA-Z0-9]{4,8})/i
  ];

  function hostOf(url) {
    try { return new URL(url).hostname.toLowerCase(); } catch (e) { return ''; }
  }

  function detectType(url) {
    var h = hostOf(url);
    if (!h) return null;
    var hit = HOST_MAP[h];
    if (hit) return hit;
    // 子域/别名兜底
    for (var i = 0; i < NETDISKS.length; i++) {
      for (var j = 0; j < NETDISKS[i].hosts.length; j++) {
        var base = NETDISKS[i].hosts[j];
        if (h === base || h.endsWith('.' + base)) return NETDISKS[i];
      }
    }
    return null;
  }

  function normalizeUrl(raw) {
    var u;
    try { u = new URL(raw); } catch (e) { return raw; }
    u.hash = '';
    var kept = new URLSearchParams();
    u.searchParams.forEach(function (v, k) {
      if (KEEP_PARAMS.indexOf(k.toLowerCase()) !== -1) kept.append(k, v);
    });
    var q = kept.toString();
    return u.origin + u.pathname + (q ? '?' + q : '');
  }

  function cleanCode(code) {
    if (!code) return '';
    var c = String(code).trim();
    if (/^[0-9a-zA-Z]{4,8}$/.test(c)) return c;
    return '';
  }

  /** 解析一段文本：链接 + 提取码（同行优先，其次下一行） */
  function parseText(text) {
    if (!text) return [];
    var lines = String(text).replace(/\r/g, '').split('\n');
    var items = [];
    var pending = null; // 上一行的条目，允许下一行补提取码

    lines.forEach(function (line) {
      var urls = line.match(URL_RE) || [];
      var lineCode = '';
      CODE_PATTERNS.forEach(function (re) {
        if (lineCode) return;
        var m = line.match(re);
        if (m) lineCode = cleanCode(m[1]);
      });

      if (!urls.length) {
        // 纯提取码行，补给上一条
        var sole = line.match(/^\s*(?:提取码|访问码|密码|口令)?\s*[:：=]?\s*([a-zA-Z0-9]{4,8})\s*$/);
        if (sole && pending && !pending.code) pending.code = cleanCode(sole[1]);
        return;
      }

      urls.forEach(function (raw, idx) {
        var type = detectType(raw);
        if (!type) return; // 只收网盘链接，普通网址丢弃
        var url = normalizeUrl(raw);
        var m2 = raw.match(/[?&](?:pwd|passcode|code|password)=([a-zA-Z0-9]{4,8})/i);
        var code = lineCode || (m2 ? cleanCode(m2[1]) : '');
        var item = {
          url: url,
          raw: raw,
          code: code,
          typeId: type ? type.id : 'other',
          typeName: type ? type.name : '其他',
          color: type ? type.color : '#64748b',
          name: ''
        };
        items.push(item);
        pending = item;
      });
    });

    return items;
  }

  function dedupe(items) {
    var seen = {}, out = [];
    (items || []).forEach(function (it) {
      var urlKey = it.url.split('?')[0];
      if (seen[urlKey]) {
        if (!seen[urlKey].code && it.code) seen[urlKey].code = it.code;
        return;
      }
      seen[urlKey] = it;
      out.push(it);
    });
    return out;
  }

  function parse(text) { return dedupe(parseText(text)); }

  function formatLine(it, withName) {
    var s = it.url;
    if (it.code) s += ' 提取码: ' + it.code;
    if (withName && it.name) s = it.name + '  ' + s;
    return s;
  }

  function toText(items, opts) {
    opts = opts || {};
    return items.map(function (it) { return formatLine(it, opts.withName); }).join('\n');
  }

  function toMarkdown(items) {
    var head = '| # | 平台 | 链接 | 提取码 |\n|---|------|------|--------|\n';
    return head + items.map(function (it, i) {
      return '| ' + (i + 1) + ' | ' + it.typeName + ' | ' + it.url + ' | ' + (it.code || '—') + ' |';
    }).join('\n') + '\n';
  }

  function toCSV(items) {
    var esc = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var rows = [['序号', '平台', '链接', '提取码'].join(',')];
    items.forEach(function (it, i) {
      rows.push([i + 1, esc(it.typeName), esc(it.url), esc(it.code)].join(','));
    });
    return '\ufeff' + rows.join('\n');
  }

  function stats(items) {
    var m = {};
    items.forEach(function (it) { m[it.typeName] = (m[it.typeName] || 0) + 1; });
    return m;
  }

  return {
    NETDISKS: NETDISKS, detectType: detectType, normalizeUrl: normalizeUrl,
    parseText: parseText, parse: parse, dedupe: dedupe,
    toText: toText, toMarkdown: toMarkdown, toCSV: toCSV, stats: stats, formatLine: formatLine
  };
});