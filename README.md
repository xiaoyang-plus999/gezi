# gezi · 网盘助手

把散落在聊天记录、网页、文档里的网盘分享链接整理成干净清单：自动识别平台、规范化链接、提取提取码、去重、导出。

在线使用：**https://xiaoyang-plus999.github.io/gezi/**
备用域名：https://xiaoyang-plus999.github.io/geizi/

## 能干什么

- 一次粘贴一整段文本，自动挑出里面的网盘链接（百度、夸克、阿里、115、天翼、123、蓝奏、迅雷、UC、微云、城通、奶牛、文叔叔、坚果云、OneDrive、Google Drive、MEGA 等 18 个平台）
- 提取码自动识别：链接参数 `?pwd=`、同一行的「提取码: xxxx」、下一行单独一行的码
- 链接规范化：去掉 `utm_*`、`spm` 等跟踪参数和 `#` 锚点，只保留 `pwd` 这类有效参数
- 去重：同一分享链接出现多次只留一条，并补齐缺失的提取码
- 导出：复制全部、复制 Markdown 表格、导出 CSV（Excel 可直接打开）、导出 JSON
- 按平台筛选、统计各平台数量
- 附带油猴脚本 `gezi.user.js`：在任意页面收集网盘链接并一键复制

全部在前端完成，没有后端、没有统计、链接不会离开本机。

## 目录

```
site/
├─ index.html      界面
├─ app.js          交互逻辑（复制/导出/筛选/历史）
├─ gezi-core.js    解析内核（浏览器 + Node 通用，纯函数）
└─ gezi.user.js    油猴脚本
test/core.test.js  18 条单元测试
```

## 开发

```powershell
node test\core.test.js     # 18 passed, 0 failed
```

改完 `site/` 直接推：

```powershell
git add -A; git commit -m "update"; git push
```

push 后 GitHub Actions 自动部署到 Pages（工作流：`.github/workflows/pages.yml`）。

## 解析规则摘要

| 场景 | 处理 |
|---|---|
| `https://pan.baidu.com/s/1AbC 提取码: 8x2k` | 取到链接 + 码 |
| `https://pan.quark.cn/s/abc?pwd=qr7t` | 从参数取码，URL 保留 pwd |
| 链接在上一行、`提取码: m4n6` 单独一行 | 补给上一条 |
| `...?utm_source=wx&spm=1` | 参数清掉 |
| 同一链接出现两次 | 合并为一条，码取到的那次 |
| 非网盘链接 | 丢弃 |