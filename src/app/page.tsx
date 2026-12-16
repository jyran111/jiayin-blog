import Link from 'next/link';
import { ArrowRight, BookOpen, Cpu, FlaskConical, Layers, ShieldCheck, Sparkles, UploadCloud } from '@/components/Icons';
import { HeroFaceWrapper } from '@/components/HeroFaceWrapper';
import { BLOG_POSTS } from '@/data/posts';

const TECH_PANORAMA = [
  {
    group: '框架与渲染',
    items: ['Next.js 15 App Router (SSR/SSG)', 'React 19 Server/Client Islands', 'TypeScript 严格模式'],
  },
  {
    group: '图形与交互',
    items: ['Three.js / WebGL 参数化 3D 人脸', '弹簧阻尼视线追踪与 360° 旋转', 'CSS 3D 卡片翻转与双主题换肤'],
  },
  {
    group: '工程与性能',
    items: ['Zustand 切片订阅与持久化', '万级数据虚拟滚动列表', '大文件 SHA-256 分片并发上传'],
  },
  {
    group: 'BFF 与交付',
    items: ['Next.js Route Handlers + Zod 校验', 'ReadableStream SSE 流式响应', 'Docker 多阶段 Standalone 构建'],
  },
];

export default function HomePage() {
  const featured = BLOG_POSTS.slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl space-y-16 px-4 py-10 sm:px-6 sm:py-14">
      <section className="grid items-center gap-8 lg:grid-cols-[1.02fr_1fr]">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent)]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Next.js 15 · React 19 · Three.js · 交互式技术博客</span>
          </div>

          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-[42px]">
            你好，我是冉佳音
            <span className="mt-1.5 block text-[var(--accent)]">专注现代前端工程与交互体验</span>
          </h1>

          <p className="max-w-xl text-sm leading-7 text-[var(--text-muted)] sm:text-[15px]">
            这里收录了我在 React / Next.js、Vue / 微信小程序、WebGL 3D 交互以及性能优化方向的实践笔记。
            右侧是一个基于 Three.js + GLB / KTX2 / Meshopt 解码加载的真实 3D 人脸模型，内置 52 组 ARKit 面部表情形变，支持 360° 自由拖拽、实时眨眼与视线追踪、材质切换及 180° 名片翻转。
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/posts"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:opacity-90"
            >
              <BookOpen className="h-4 w-4" />
              <span>浏览技术文章</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/lab"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-sm font-medium text-[var(--text)] transition hover:border-[var(--accent)]"
            >
              <FlaskConical className="h-4 w-4 text-[var(--accent)]" />
              <span>进入工程实验室</span>
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              { label: '技术专栏文章', value: `${BLOG_POSTS.length} 篇` },
              { label: '可交互工程 Demo', value: '4 个模块' },
              { label: '首屏渲染策略', value: 'RSC + 动态导入' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3"
              >
                <div className="text-base font-bold text-[var(--text)]">{stat.value}</div>
                <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <HeroFaceWrapper />
        </div>
      </section>

      <section className="space-y-5">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight">精选技术笔记</h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">服务端直出 SEO 正文，支持目录滚动高亮与本地收藏</p>
          </div>
          <Link href="/posts" className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)]">
            全部文章
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {featured.map((post) => (
            <Link
              key={post.slug}
              href={`/posts/${post.slug}`}
              className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:-translate-y-0.5 hover:border-[var(--accent)]/60 hover:shadow-lg"
            >
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[var(--accent)]">
                  {post.category}
                </span>
                <span>{post.date}</span>
              </div>
              <h3 className="mt-3 text-base font-semibold leading-snug text-[var(--text)] transition group-hover:text-[var(--accent)]">
                {post.title}
              </h3>
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">{post.summary}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight">前端工程实验室</h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">把高频前端面试与生产场景做成可直接点开体验的真实模块</p>
          </div>
          <Link href="/lab" className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)]">
            打开实验室
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              href: '/lab?tab=virtual',
              title: '万级数据虚拟列表',
              desc: '10,000 行日志同屏仅渲染约 18 个 DOM 节点，支持任意行号秒级跳转与 60fps 流畅滚动。',
              icon: Layers,
            },
            {
              href: '/lab?tab=upload',
              title: '大文件分片与断点续传',
              desc: 'Web Crypto 计算文件指纹、自定义并发池调度、随时暂停续传并与 Next.js BFF 接口真实交互。',
              icon: UploadCloud,
            },
            {
              href: '/lab?tab=stream',
              title: 'SSE 流式响应与中断',
              desc: '基于 ReadableStream 实时消费服务端增量流，支持 AbortController 随时主动断开连接。',
              icon: Cpu,
            },
          ].map(({ href, title, desc, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:border-[var(--accent)]/60 hover:shadow-md"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">
                {title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">{desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent)]">
          <ShieldCheck className="h-4 w-4" />
          <span>本站工程技术全景</span>
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TECH_PANORAMA.map((col) => (
            <div key={col.group} className="space-y-2.5">
              <h3 className="text-sm font-semibold text-[var(--text)]">{col.group}</h3>
              <ul className="space-y-1.5 text-xs text-[var(--text-muted)]">
                {col.items.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
