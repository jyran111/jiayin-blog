# JiaYin.dev — 现代前端技术博客与工程实验室

基于 **Next.js 15 (App Router) + React 19 + TypeScript + Zustand + Tailwind CSS v4 + Three.js** 构建的个人技术博客与前端工程交互展示站点。

## 核心特性

- **WebGL / Three.js 3D 动态多角度交互人脸**：纯参数化顶点位移构建的雕塑人脸（零外部重型 GLB 文件），支持鼠标/触控视线追踪与弹簧阻尼转向、360° 自由拖拽、5 档预设视角、4 种实时材质（陶瓷/全息网格/液态金属/赛博光影）以及 CSS 3D 卡片翻转名片；按需动态导入隔离 SSR，并在组件卸载时完整回收 WebGL 显存资源。
- **SSR / SSG 技术博客系统**：App Router 服务端直出文章 HTML、`generateStaticParams` 与动态 SEO `generateMetadata`、`sitemap.xml` / `robots.txt`、自动目录与 `IntersectionObserver` 滚动高亮、阅读进度条、代码块一键复制、标签筛选与防抖搜索。
- **Zustand 状态管理与持久化**：按切片精细订阅防止整树重渲染，持久化深浅双主题、文章收藏与点赞状态，配套 `Ctrl/Cmd + K` 全局命令面板。
- **前端工程实验室（`/lab`）**：
  - **万级虚拟列表**：10,000 条日志同屏仅渲染约 18 个 DOM 节点，支持任意行号跳转；
  - **大文件分片上传与断点续传**：`File.prototype.slice` 切片 + Web Crypto SHA-256 指纹 + 自定义并发池 + 暂停/继续与 Next.js BFF Route Handler `/api/upload` 联调；
  - **SSE 流式响应**：通过 `/api/stream` 返回 `ReadableStream` 增量文本流，支持 `AbortController` 随时中断。
- **工程化与容器交付**：Route Handlers 集成 `Zod` 参数校验，提供多阶段 `Dockerfile`（`output: "standalone"`），亦可直接推送至 Vercel 零配置部署。

## 本地运行

```bash
npm install
npm run dev
# 访问 http://localhost:3000
```

## 类型检查与生产构建

```bash
npm run typecheck
npm run build
npm run start
```
