'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bookmark, FlaskConical, Home, Moon, Search, Sparkles, Sun, BookOpen } from '@/components/Icons';
import { useBlogStore } from '@/store/useBlogStore';

const NAV_ITEMS = [
  { href: '/', label: '首页', icon: Home },
  { href: '/posts', label: '技术文章', icon: BookOpen },
  { href: '/lab', label: '工程实验室', icon: FlaskConical },
];

export function Navbar() {
  const pathname = usePathname();
  const theme = useBlogStore((state) => state.theme);
  const toggleTheme = useBlogStore((state) => state.toggleTheme);
  const setCommandOpen = useBlogStore((state) => state.setCommandOpen);
  const bookmarkCount = useBlogStore((state) => state.bookmarks.length);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="text-base">
            JiaYin<span className="text-[var(--accent)]">.dev</span>
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="hidden items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] transition hover:border-[var(--accent)] hover:text-[var(--text)] sm:flex"
            aria-label="打开全站搜索"
          >
            <Search className="h-3.5 w-3.5" />
            <span>搜索文章 / 演示</span>
            <kbd className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[10px]">Ctrl K</kbd>
          </button>

          <Link
            href="/posts?saved=1"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--accent)] hover:text-[var(--text)]"
            title="已收藏文章"
          >
            <Bookmark className="h-4 w-4" />
            {bookmarkCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-white">
                {bookmarkCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--accent)] hover:text-[var(--text)]"
            aria-label="切换深浅主题"
            title="切换深浅主题"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
