// ==UserScript==
// @name         gezi 网盘助手
// @namespace    https://xiaoyang-plus999.github.io/gezi/
// @version      1.1.0
// @description  一键收集当前页面上的网盘分享链接与提取码，复制成整齐清单
// @author       xiaoyang-plus999
// @match        *://*/*
// @grant        GM_setClipboard
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  var HOSTS = [
    'pan.baidu.com', 'yun.baidu.com', 'pan.quark.cn', 'alipan.com', 'aliyundrive.com',
    '115.com', '115cdn.com', 'cloud.189.cn', '123pan.com', '123684.com', '123865.com',
    'lanzou.com', 'lanzoui.com', 'lanzoux.com', 'lanzouy.com', 'lanzouw.com',
    'pan.xunlei.com', 'drive.uc.cn', 'yun.139.com', 'share.weiyun.com',
    '545c.com', 'ctfile.com', 'cowtransfer.com', 'wenshushu.cn', 'jianguoyun.com',
    '1drv.ms', 'onedrive.live.com', 'drive.google.com', 'mega.nz'
  ];
  var URL_RE = /https?:\/\/[^\s<>"'）)】\]，,；;]+/g;
  var CODE_RE = /(?:提取码|访问码|密码|口令)\s*[:：=]?\s*([a-zA-Z0-9]{4,8})/;

  function hostOf(u) { try { return new URL(u).hostname.toLowerCase(); } catch (e) { return ''; } }
  function isNetdisk(u) {
    var h = hostOf(u);
    return HOSTS.some(function (b) { return h === b || h.endsWith('.' + b); });
  }

  function collect() {
    var text = document.body ? document.body.innerText : '';
    // 同时扫 DOM 属性，纯文本里被截断的链接也能抓到
    var attrUrls = [];
    document.querySelectorAll('a[href]').forEach(function (a) { attrUrls.push(a.href); });

    var found = [];
    var push = function (u) { if (u && isNetdisk(u) && found.indexOf(u) === -1) found.push(u); };
    (text.match(URL_RE) || []).forEach(push);
    attrUrls.forEach(push);

    var lines = text.split('\n');
    return found.map(function (u) {
      var idx = text.indexOf(u);
      var around = idx >= 0 ? text.slice(idx, idx + u.length + 40) : '';
      var line = lines.find(function (l) { return l.indexOf(u) !== -1; }) || around;
      var m = (u.match(/[?&](?:pwd|passcode|code|password)=([a-zA-Z0-9]{4,8})/i) || line.match(CODE_RE) || []);
      var code = m[1] || '';
      var next = line === (lines.find(function (l) { return l.indexOf(u) !== -1; })) ? lines[lines.indexOf(line) + 1] : '';
      if (!code && next) { var m2 = next.match(CODE_RE); if (m2) code = m2[1]; }
      return { url: u, code: code };
    });
  }

  function copyAll() {
    var items = collect();
    if (!items.length) { alert('当前页面没有识别到网盘链接'); return; }
    var out = items.map(function (it, i) {
      return (i + 1) + '. ' + it.url + (it.code ? '  提取码: ' + it.code : '');
    }).join('\n');
    if (typeof GM_setClipboard === 'function') GM_setClipboard(out, 'text');
    else navigator.clipboard.writeText(out);
    alert('已复制 ' + items.length + ' 条网盘链接到剪贴板');
  }

  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('收集本页网盘链接并复制', copyAll);
  }
})();