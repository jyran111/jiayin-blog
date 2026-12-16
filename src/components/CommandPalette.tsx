'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, FlaskConical, Search, X } from '@/components/Icons';
import { BLOG_POSTS } from '@/data/posts';
import { useBlogStore } from '@/store/useBlogStore';

const QUICK_ROUTES = [
  { title: '工程实验室 · 万级虚拟列表', subtitle: '10,000 条数据 60fps 滚动演示', href: '/lab?tab=virtual' },
  { title: '工程实验室 · 大文件分片上传', subtitle: 'SHA-256 指纹 + 并发池 + 暂停续传', href: '/lab?tab=upload' },
  { title: '工程实验室 · SSE 流式输出', subtitle: 'ReadableStream + AbortController 中断', href: '/lab?tab=stream' },
];

export function CommandPalette() {
  const router = useRouter();
  const open = useBlogStore((state) => state.commandOpen);
  const setOpen = useBlogStore((state) => state.setCommandOpen);
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(!open);
      } else if (event.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  const matchedPosts = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return BLOG_POSTS;
    return BLOG_POSTS.filter(
      (post) =>
        post.title.toLowerCase().includes(q) ||
        post.summary.toLowerCase().includes(q) ||
        post.tags.some((tag) => tag.toLowerCase().includes(q))
    );
  }, [keyword]);

  if (!open) return null;

  const navigate = (href: string) => {
    setOpen(false);
    setKeyword('');
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-20 backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--text-muted)]" />
          <input
            autoFocus
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="输入关键词搜索文章、技术栈标签或交互实验..."
            className="w-full bg-transparent text-sm text-[var(--text)] outline-none placeholder:text-[var(--text-muted)]"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-3">
          <div className="mb-2 px-2 text-xs font-medium text-[var(--text-muted)]">文章（{matchedPosts.length}）</div>
          <div className="space-y-1">
            {matchedPosts.map((post) => (
              <button
                key={post.slug}
                type="button"
                onClick={() => navigate(`/posts/${post.slug}`)}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-[var(--surface-muted)]"
              >
                <div className="min-w-0 pr-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-[var(--text)]">
                    <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                    <span className="truncate">{post.title}</span>
                  </div>
                  <div className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{post.tags.join(' · ')}</div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              </button>
            ))}
            {matchedPosts.length === 0 && (
              <div className="rounded-xl px-3 py-6 text-center text-xs text-[var(--text-muted)]">
                没有匹配的技术文章，换个关键词试试
              </div>
            )}
          </div>

          <div className="mb-2 mt-4 px-2 text-xs font-medium text-[var(--text-muted)]">工程实验室直达</div>
          <div className="space-y-1">
            {QUICK_ROUTES.map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => navigate(item.href)}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-[var(--surface-muted)]"
              >
                <div>
                  <div className="flex items-center gap-2 text-sm font-medium text-[var(--text)]">
                    <FlaskConical className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>{item.title}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--text-muted)]">{item.subtitle}</div>
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--text-muted)]" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
