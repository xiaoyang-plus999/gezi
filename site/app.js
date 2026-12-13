/* gezi 网盘助手 —— 页面逻辑 */
(function () {
  'use strict';
  var G = window.GeziCore;
  var $ = function (id) { return document.getElementById(id); };
  var state = { items: [], filter: 'all' };
  var HISTORY_KEY = 'gezi.history.v1';

  var input = $('input'), output = $('output'), emptyEl = $('empty'), statEl = $('stat'), chipsEl = $('chips');

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove('show'); }, 1600);
  }

  function copy(text, label) {
    if (!text) return;
    var done = function () { toast((label || '已复制') + ' · ' + text.length + ' 字符'); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('复制失败'); }
      document.body.removeChild(ta);
    }
  }

  function render() {
    var items = state.items.filter(function (it) {
      return state.filter === 'all' ? true : it.typeId === state.filter;
    });

    // 统计
    var st = G.stats(state.items);
    statEl.textContent = state.items.length
      ? '共 ' + state.items.length + ' 条 · ' + Object.keys(st).map(function (k) { return k + ' ' + st[k]; }).join(' · ')
      : '等待解析';

    // 平台筛选
    chipsEl.innerHTML = '';
    var all = document.createElement('button');
    all.className = 'chip' + (state.filter === 'all' ? ' on' : '');
    all.textContent = '全部 ' + state.items.length;
    all.onclick = function () { state.filter = 'all'; render(); };
    chipsEl.appendChild(all);
    Object.keys(st).forEach(function (name) {
      var id = state.items.filter(function (i) { return i.typeName === name; })[0].typeId;
      var b = document.createElement('button');
      b.className = 'chip' + (state.filter === id ? ' on' : '');
      b.textContent = name + ' ' + st[name];
      b.onclick = function () { state.filter = id; render(); };
      chipsEl.appendChild(b);
    });

    // 列表
    if (!items.length) {
      emptyEl.style.display = 'block';
      output.innerHTML = '';
      output.appendChild(emptyEl);
      return;
    }
    emptyEl.style.display = 'none';
    output.innerHTML = '';
    items.forEach(function (it, i) {
      var row = document.createElement('div');
      row.className = 'row';
      row.innerHTML =
        '<span class="idx">' + (i + 1) + '</span>' +
        '<span class="badge" style="--c:' + it.color + '">' + it.typeName + '</span>' +
        '<a class="url" href="' + it.url + '" target="_blank" rel="noreferrer noopener">' + it.url + '</a>' +
        (it.code ? '<span class="code" title="点击复制提取码">' + it.code + '</span>' : '<span class="code none">无码</span>') +
        '<button class="mini" title="复制这一条">复制</button>';
      row.querySelector('.mini').onclick = function () { copy(G.formatLine(it), '已复制该条'); };
      var codeEl = row.querySelector('.code');
      if (codeEl && it.code) codeEl.onclick = function () { copy(it.code, '已复制提取码'); };
      output.appendChild(row);
    });
  }

  function analyze() {
    var items = G.parse(input.value);
    state.items = items;
    state.filter = 'all';
    render();
    if (items.length) {
      try {
        var hist = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
        hist.unshift({ at: Date.now(), n: items.length, text: input.value.slice(0, 20000) });
        localStorage.setItem(HISTORY_KEY, JSON.stringify(hist.slice(0, 20)));
      } catch (e) { /* 忽略配额错误 */ }
      toast('解析完成 · ' + items.length + ' 条');
    } else {
      toast('没识别到网盘链接');
    }
  }

  function download(name, content, type) {
    var blob = new Blob([content], { type: type || 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
  }

  $('btnParse').onclick = analyze;
  $('btnDemo').onclick = function () {
    input.value = '资料合集\nhttps://pan.baidu.com/s/1AbCdEfGhIjK 提取码: 8x2k\n' +
      '课件 https://pan.quark.cn/s/9f8e7d6c5b4a?pwd=qr7t\n' +
      '备份 https://www.alipan.com/s/xYz123AbC\n提取码: m4n6\n' +
      'https://pan.baidu.com/s/1AbCdEfGhIjK?pwd=8x2k';
    analyze();
  };
  $('btnClear').onclick = function () { input.value = ''; state.items = []; render(); };

  $('btnCopyAll').onclick = function () { copy(G.toText(state.items), '已复制全部'); };
  $('btnCopyMd').onclick = function () { copy(G.toMarkdown(state.items), '已复制 Markdown 表格'); };
  $('btnCsv').onclick = function () { download('gezi-links.csv', G.toCSV(state.items), 'text/csv;charset=utf-8'); };
  $('btnJson').onclick = function () { download('gezi-links.json', JSON.stringify(state.items, null, 2), 'application/json'); };

  $('btnHistory').onclick = function () {
    var hist = [];
    try { hist = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch (e) {}
    if (!hist.length) return toast('还没有历史记录');
    input.value = hist[0].text;
    analyze();
    toast('已载入上一次解析内容');
  };

  // 粘贴即解析
  input.addEventListener('paste', function () { setTimeout(analyze, 30); });

  // Ctrl/Cmd + Enter 解析
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); analyze(); }
  });

  render();
})();