'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bookmark, Check, Copy, Heart } from '@/components/Icons';
import type { BlogPost } from '@/data/posts';
import type { MarkdownBlock, TocItem } from '@/lib/markdown';
import { useBlogStore } from '@/store/useBlogStore';

interface ArticleClientProps {
  post: BlogPost;
  blocks: MarkdownBlock[];
  toc: TocItem[];
}

function renderInline(text: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, index) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      return (
        <strong key={index} className="font-semibold text-[var(--text)]">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return (
        <code
          key={index}
          className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[0.85em] text-[var(--accent)]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <span key={index}>{token}</span>;
  });
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback silently ignored in insecure contexts
    }
  };

  return (
    <div className="my-5 overflow-hidden rounded-xl border border-[var(--border)] bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-xs text-slate-400">
        <span className="font-mono uppercase">{lang}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-300 transition hover:bg-slate-800"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? '已复制' : '复制代码'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function ArticleClient({ post, blocks, toc }: ArticleClientProps) {
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState(toc[0]?.id ?? '');

  const bookmarks = useBlogStore((state) => state.bookmarks);
  const likedSlugs = useBlogStore((state) => state.likedSlugs);
  const likeCounts = useBlogStore((state) => state.likeCounts);
  const toggleBookmark = useBlogStore((state) => state.toggleBookmark);
  const toggleLike = useBlogStore((state) => state.toggleLike);

  const isSaved = bookmarks.includes(post.slug);
  const isLiked = likedSlugs.includes(post.slug);
  const likes = likeCounts[post.slug] ?? post.likes;

  useEffect(() => {
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100)) : 0;
      setProgress(ratio);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const headings = toc
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible?.target.id) {
          setActiveId(visible.target.id);
        }
      },
      { rootMargin: '-80px 0px -65% 0px', threshold: 0.1 }
    );

    headings.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [toc]);

  return (
    <>
      <div className="fixed left-0 top-16 z-30 h-0.5 w-full bg-transparent">
        <div
          className="h-full bg-[var(--accent)] transition-[width] duration-100"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_240px]">
        <article className="min-w-0">
          <Link
            href="/posts"
            className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] transition hover:text-[var(--accent)]"
          >
            <ArrowLeft className="h-4 w-4" />
            返回文章列表
          </Link>

          <header className="mt-5 border-b border-[var(--border)] pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
              <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-0.5 font-medium text-[var(--accent)]">
                {post.category}
              </span>
              <span>{post.date}</span>
              <span>·</span>
              <span>约 {post.readMinutes} 分钟阅读</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{post.title}</h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">{post.summary}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-[var(--surface-muted)] px-2.5 py-0.5 text-xs text-[var(--text-muted)]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleLike(post.slug, post.likes)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    isLiked
                      ? 'border-rose-500/40 bg-rose-500/10 text-rose-500'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  <Heart className="h-3.5 w-3.5" fill={isLiked ? 'currentColor' : 'none'} />
                  <span>{likes}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleBookmark(post.slug)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    isSaved
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                  <span>{isSaved ? '已收藏' : '收藏'}</span>
                </button>
              </div>
            </div>
          </header>

          <div className="mt-8 space-y-4 text-[15px] leading-8 text-[var(--text-muted)]">
            {blocks.map((block, index) => {
              if (block.type === 'h2') {
                return (
                  <h2
                    key={index}
                    id={block.id}
                    className="scroll-mt-24 pt-4 text-xl font-bold text-[var(--text)]"
                  >
                    {block.text}
                  </h2>
                );
              }
              if (block.type === 'h3') {
                return (
                  <h3
                    key={index}
                    id={block.id}
                    className="scroll-mt-24 pt-2 text-lg font-semibold text-[var(--text)]"
                  >
                    {block.text}
                  </h3>
                );
              }
              if (block.type === 'code') {
                return <CodeBlock key={index} lang={block.lang ?? 'text'} code={block.text ?? ''} />;
              }
              if (block.type === 'ul') {
                return (
                  <ul key={index} className="list-disc space-y-1.5 pl-5">
                    {block.items?.map((item, idx) => (
                      <li key={idx}>{renderInline(item)}</li>
                    ))}
                  </ul>
                );
              }
              if (block.type === 'ol') {
                return (
                  <ol key={index} className="list-decimal space-y-1.5 pl-5">
                    {block.items?.map((item, idx) => (
                      <li key={idx}>{renderInline(item)}</li>
                    ))}
                  </ol>
                );
              }
              return <p key={index}>{renderInline(block.text ?? '')}</p>;
            })}
          </div>
        </article>

        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">目录导航</div>
            <nav className="mt-3 space-y-1.5">
              {toc.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`block truncate text-xs transition ${
                    item.level === 3 ? 'pl-3' : ''
                  } ${
                    activeId === item.id
                      ? 'font-semibold text-[var(--accent)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {item.text}
                </a>
              ))}
            </nav>
          </div>
        </aside>
      </div>
    </>
  );
}
