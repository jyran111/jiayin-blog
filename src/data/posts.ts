export interface BlogPost {
  slug: string;
  title: string;
  summary: string;
  date: string;
  readMinutes: number;
  category: '工程化' | '图形与动效' | '架构设计' | '跨端实战';
  tags: string[];
  likes: number;
  featured?: boolean;
  content: string;
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'threejs-webgl-3d-face-performance',
    title: 'WebGL / Three.js 3D 交互人脸实现与显存治理笔记',
    summary: '记录如何在 Next.js App Router 中零外部重型模型构建多角度可交互 3D 人脸、实现鼠标视线追踪与弹簧阻尼转向，以及避免 WebGL 显存泄漏的工程细节。',
    date: '2026-12-10',
    readMinutes: 7,
    category: '图形与动效',
    tags: ['Three.js', 'WebGL', 'React 19', '性能优化'],
    likes: 42,
    featured: true,
    content: `## 为什么要关注 WebGL 的按需加载与资源释放

在个人博客或产品官网里嵌入 3D 交互模块，最容易踩的两个坑是**首屏打包体积暴涨**和**路由切换后 WebGL 上下文泄漏**。

Three.js 本身体积接近 160KB gzip，如果直接同步引入进首页服务端组件，不仅会触发 SSR 阶段的 \`window is not defined\` 报错，还会明显拖慢首屏 LCP。

### 1. 动态导入隔离客户端渲染

在 Next.js App Router 中，应通过 \`next/dynamic\` 并关闭 \`ssr\`，同时提供一个轻量骨架占位，让页面主体文字和导航在 200ms 内先渲染出来，再异步挂起 WebGL 画布。

\`\`\`tsx
const Face3DStage = dynamic(() => import('@/components/Face3DStage'), {
  ssr: false,
  loading: () => <div className="h-[420px] animate-pulse rounded-2xl bg-slate-800/40" />,
});
\`\`\`

### 2. 弹簧阻尼插值让多角度转动更自然

如果直接把鼠标坐标赋给 \`head.rotation.y\`，画面会显得生硬抖动。更稳妥的做法是在帧循环里用指数阻尼公式做平滑追赶，同时为左右眼球额外分配更灵敏的追踪权重，形成“先转眼、后转头”的自然观感：

\`\`\`ts
const damping = 1 - Math.exp(-8 * delta);
currentYaw += (targetYaw - currentYaw) * damping;
currentPitch += (targetPitch - currentPitch) * damping;
headGroup.rotation.set(currentPitch, currentYaw, 0);
\`\`\`

### 3. 组件卸载时的资源回收清单

浏览器对单个标签页活跃的 WebGL 上下文数量有硬上限（通常 8~16 个）。在 \`useEffect\` 的清理函数里必须依次完成：

- 取消正在排队的 \`requestAnimationFrame\`；
- 解绑 \`ResizeObserver\` 与指针监听；
- 遍历场景对每个 Mesh 调用 \`geometry.dispose()\` 与 \`material.dispose()\`；
- 调用 \`renderer.dispose()\` 并移除画布 DOM。

做好这一步，反复在博客首页、文章详情页和实验室之间切换也不会出现黑屏或掉帧。`,
  },
  {
    slug: 'token-silent-refresh-concurrency-queue',
    title: '前端请求拦截与 Token 无感刷新并发队列设计',
    summary: '多请求并发触发 401 时如何防止重复刷新登录态？结合小程序与中后台实战，拆解单一数据源、刷新锁与失败请求重放队列的完整落地。',
    date: '2026-11-24',
    readMinutes: 6,
    category: '架构设计',
    tags: ['TypeScript', '网络请求', '状态管理', '小程序'],
    likes: 36,
    featured: true,
    content: `## 问题场景：为什么页面明明登录了却被拦回登录页

早期在维护微信小程序时，本地缓存同时存了访问凭证和独立的布尔登录标记。当凭证过期触发拦截器静默换新时，部分路径漏掉了更新布尔标记，导致接口全通、前端路由守卫却误判未登录。

### 1. 收敛为单一数据源

判断用户是否处于登录态，只认本地访问凭证是否存在；凭证是否真正有效交给服务端 401 状态码裁决，不再维护多份容易漂移的冗余标记。

### 2. 并发 401 的刷新锁与重放队列

当首屏同时发出 5 个业务接口且全部返回 401 时，如果每个回调都各自去调刷新接口，会造成服务端并发签发与互相踢下线。标准解法是维护一个刷新状态锁和等待队列：

\`\`\`ts
let refreshing = false;
let pendingQueue: Array<(token: string) => void> = [];

async function handleUnauthorized(retry: (token: string) => Promise<Response>) {
  if (refreshing) {
    return new Promise((resolve) => {
      pendingQueue.push((newToken) => resolve(retry(newToken)));
    });
  }
  refreshing = true;
  try {
    const newToken = await silentRefreshToken();
    pendingQueue.forEach((cb) => cb(newToken));
    pendingQueue = [];
    return retry(newToken);
  } finally {
    refreshing = false;
  }
}
\`\`\`

### 3. 精准清理而非一锅端

当刷新彻底失败需要登出时，切忌直接调用全量清空本地存储，否则会把用户的门店偏好、主题设置和引导标记全部清掉，应当按白名单仅移除身份相关键。`,
  },
  {
    slug: 'miniapp-canvas-compression-and-subpackages',
    title: '小程序包体积治理与 Canvas 前端分级图片压缩实践',
    summary: '从微信小程序 2MB 主包红线出发，总结主分包拆分策略、打包前静态巡检以及面对硬件接口体积限制时的客户端 Canvas 压缩与并发竞态处理。',
    date: '2026-11-08',
    readMinutes: 5,
    category: '跨端实战',
    tags: ['小程序', 'Canvas', '工程化', '性能优化'],
    likes: 29,
    content: `## 控制主包体积与发版前自动拦截

微信小程序主包严格限制在 2MB 以内。实操上只保留高频底部导航页在主包，将选座、支付、卡券、核销等二级流程整体迁入分包，并启用组件按需自动引入，避免未使用的基础组件打进主包。

此外，通过 Node.js 编写构建前静态巡检脚本，在打包前校验模板语法、样式括号配平、路由注册以及本地静态图片是否存在，把常见的线上白屏和破图风险挡在发布前。

## Canvas 分级压缩的四个关键细节

面对硬件门禁对照片格式和体积的严格限制，纯靠后端压缩不仅浪费弱网带宽，还容易触发网关超时。客户端基于 Canvas 预处理需要处理好四点：

1. **等比缩放**：按最大边长约束计算缩放比例，避免人像拉伸变形。
2. **透明通道兜底**：透明 PNG 转 JPEG 前先在画布铺一层纯白底色，防止边缘发黑。
3. **质量梯度尝试**：不同机型成片体积差异很大，按高到低多档压缩质量循环导出，直到体积满足上限。
4. **超时与竞态取消**：给压缩流程套上超时兜底，并在用户连续重选图片时作废旧任务、在 \`finally\` 中清理临时文件。`,
  },
  {
    slug: 'nextjs-app-router-ssr-and-zustand',
    title: 'Next.js App Router 服务端组件与 Zustand 精准订阅实践',
    summary: '梳理 RSC 与客户端组件边界划分、动态 SEO 元数据生成，以及如何通过 Zustand Selector 避免高频交互下的整树无效重渲染。',
    date: '2026-10-19',
    readMinutes: 6,
    category: '架构设计',
    tags: ['Next.js', 'React 19', 'Zustand', 'SSR'],
    likes: 31,
    content: `## 划分服务端组件与客户端岛屿

Next.js App Router 默认将组件作为服务端组件（RSC）执行。合理做法是把静态内容、文章列表渲染与 SEO 元数据（\`generateMetadata\`、\`generateStaticParams\`）留在服务端直出 HTML，只在确实需要浏览器事件、本地状态或 WebGL 画布的叶子节点声明 \`'use client'\`。

这样做既减少了发往浏览器的 JavaScript 体积，又能让搜索引擎直接抓取完整的文章正文。

## Zustand 避免无效重渲染的习惯

使用全局状态管理时，最常见的性能隐患是直接解构整个 Store，导致任意字段变化都触发当前组件重渲染：

\`\`\`tsx
// 推荐：仅订阅当前组件真正依赖的切片
const theme = useBlogStore((state) => state.theme);
const toggleTheme = useBlogStore((state) => state.toggleTheme);
\`\`\`

配合 \`persist\` 中间件的 \`partialize\` 配置，只把主题、书签和点赞等需要长期保存的字段写入本地存储，避免把弹窗开关或临时搜索词持久化造成下次打开页面状态错乱。`,
  },
  {
    slug: 'virtual-list-and-chunked-upload-engineering',
    title: '高频前端工程难题拆解：万级虚拟列表与大文件分片上传',
    summary: '对应本站前端实验室的两个可交互 Demo，拆解定高虚拟滚动视口计算、文件指纹计算、并发池调度与断点续传状态机设计。',
    date: '2026-09-28',
    readMinutes: 8,
    category: '工程化',
    tags: ['性能优化', 'TypeScript', '前端工程化', '浏览器原理'],
    likes: 47,
    content: `## 虚拟列表：用不到 20 个 DOM 节点承载 10,000 条数据

一次性向页面插入上万条 DOM 会直接阻塞主线程布局和绘制。虚拟列表的核心思想非常朴素：**撑起总高度的占位容器 + 仅渲染可视区及上下缓冲区的少量元素**。

\`\`\`ts
const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
const visibleCount = Math.ceil(viewportHeight / itemHeight) + overscan * 2;
const endIndex = Math.min(totalCount, startIndex + visibleCount);
const offsetY = startIndex * itemHeight;
\`\`\`

滚动时通过 \`transform: translateY(offsetY)\` 偏移可见区块，避免触发布局重排，在普通设备上也能保持 60fps。

## 大文件分片上传与并发控制

直接单请求上传几百 MB 文件一旦断网就得重头再来。拆解为四个标准步骤：

- **切片**：使用 \`File.prototype.slice\` 按固定大小（如 256KB / 2MB）切分；
- **指纹**：借助浏览器原生 Web Crypto API 计算文件摘要，用于服务端识别秒传和断点续传；
- **并发池调度**：限制同时在途的请求数（例如 3~4 路），既打满带宽又不阻塞浏览器同域名连接上限；
- **暂停与重试**：记录每个分片的状态（待上传、上传中、已完成、失败），暂停后继续时自动跳过已完成分片。

你可以在本站的「前端实验室」页面直接选一个本地文件体验这套真实的前后端分片上传流程。`,
  },
];

export function getPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}

export function getAllTags(): string[] {
  const set = new Set<string>();
  BLOG_POSTS.forEach((post) => post.tags.forEach((tag) => set.add(tag)));
  return ['全部', ...Array.from(set)];
}
