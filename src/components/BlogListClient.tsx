'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowUpRight, Bookmark, Clock, Heart, Search } from '@/components/Icons';
import type { BlogPost } from '@/data/posts';
import { useBlogStore } from '@/store/useBlogStore';

interface BlogListClientProps {
  posts: BlogPost[];
  tags: string[];
}

export function BlogListClient({ posts, tags }: BlogListClientProps) {
  const searchParams = useSearchParams();
  const savedOnlyParam = searchParams.get('saved') === '1';

  const selectedTag = useBlogStore((state) => state.selectedTag);
  const setSelectedTag = useBlogStore((state) => state.setSelectedTag);
  const bookmarks = useBlogStore((state) => state.bookmarks);
  const toggleBookmark = useBlogStore((state) => state.toggleBookmark);
  const likeCounts = useBlogStore((state) => state.likeCounts);

  const [rawQuery, setRawQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [savedOnly, setSavedOnly] = useState(savedOnlyParam);

  useEffect(() => {
    setSavedOnly(savedOnlyParam);
  }, [savedOnlyParam]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(rawQuery.trim().toLowerCase()), 180);
    return () => window.clearTimeout(timer);
  }, [rawQuery]);

  const filtered = useMemo(() => {
    return posts.filter((post) => {
      if (savedOnly && !bookmarks.includes(post.slug)) return false;
      if (selectedTag !== '全部' && !post.tags.includes(selectedTag)) return false;
      if (!debouncedQuery) return true;
      return (
        post.title.toLowerCase().includes(debouncedQuery) ||
        post.summary.toLowerCase().includes(debouncedQuery) ||
        post.tags.some((tag) => tag.toLowerCase().includes(debouncedQuery))
      );
    });
  }, [posts, savedOnly, bookmarks, selectedTag, debouncedQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={rawQuery}
            onChange={(event) => setRawQuery(event.target.value)}
            placeholder="防抖搜索文章标题、摘要或技术关键词..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2 pl-9 pr-3 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <button
          type="button"
          onClick={() => setSavedOnly((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
            savedOnly
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]'
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" />
          <span>只看已收藏（{bookmarks.length}）</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => setSelectedTag(tag)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              selectedTag === tag
                ? 'bg-[var(--accent)] text-white'
                : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--text)]'
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((post) => {
          const isSaved = bookmarks.includes(post.slug);
          const likes = likeCounts[post.slug] ?? post.likes;
          return (
            <article
              key={post.slug}
              className="group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:-translate-y-0.5 hover:border-[var(--accent)]/60 hover:shadow-lg"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                  <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[var(--accent)]">
                    {post.category}
                  </span>
                  <div className="flex items-center gap-3">
                    <span>{post.date}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {post.readMinutes} 分钟
                    </span>
                  </div>
                </div>

                <Link href={`/posts/${post.slug}`} className="mt-3 block">
                  <h2 className="text-lg font-semibold leading-snug text-[var(--text)] transition group-hover:text-[var(--accent)]">
                    {post.title}
                  </h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--text-muted)]">
                    {post.summary}
                  </p>
                </Link>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-3.5">
                <div className="flex flex-wrap gap-1.5">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                    <Heart className="h-3.5 w-3.5" />
                    {likes}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(post.slug)}
                    className={`rounded-lg p-1.5 transition ${
                      isSaved
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)]'
                    }`}
                    title={isSaved ? '取消收藏' : '收藏文章'}
                  >
                    <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
                  </button>
                  <Link
                    href={`/posts/${post.slug}`}
                    className="inline-flex items-center gap-0.5 text-xs font-medium text-[var(--accent)]"
                  >
                    阅读
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[var(--border)] p-12 text-center text-sm text-[var(--text-muted)]">
          当前筛选条件下暂无文章，试试切换标签或清空搜索词。
        </div>
      )}
    </div>
  );
}
