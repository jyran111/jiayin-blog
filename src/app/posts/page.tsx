import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BlogListClient } from '@/components/BlogListClient';
import { BLOG_POSTS, getAllTags } from '@/data/posts';

export const metadata: Metadata = {
  title: '技术文章',
  description: '前端工程化、Three.js 3D 交互、Next.js SSR、小程序性能优化与状态管理实战笔记。',
};

export default function PostsPage() {
  const tags = getAllTags();

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">技术文章</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          结合真实生产项目的工程复盘，支持标签过滤、防抖搜索与 Zustand 本地收藏持久化。
        </p>
      </div>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-[var(--surface)]" />}>
        <BlogListClient posts={BLOG_POSTS} tags={tags} />
      </Suspense>
    </div>
  );
}
