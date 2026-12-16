import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { CommandPalette } from '@/components/CommandPalette';
import { Navbar } from '@/components/Navbar';
import { ThemeSync } from '@/components/ThemeSync';

export const metadata: Metadata = {
  title: {
    default: 'JiaYin.dev · 冉佳音技术博客与前端工程实验室',
    template: '%s | JiaYin.dev',
  },
  description:
    '基于 Next.js 15、React 19、TypeScript、Zustand、Tailwind CSS 与 Three.js 构建的个人技术博客与前端交互实验室，涵盖 3D 交互人脸、万级虚拟列表、大文件分片上传与 SSE 流式响应。',
  keywords: ['前端开发', 'Next.js', 'React 19', 'TypeScript', 'Three.js', 'WebGL', 'Zustand', '技术博客'],
};

const themeInitScript = `
(function(){
  try {
    var raw = localStorage.getItem('jiayin-blog-state-v1');
    var parsed = raw ? JSON.parse(raw) : null;
    var theme = parsed && parsed.state && parsed.state.theme ? parsed.state.theme : 'dark';
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen antialiased">
        <ThemeSync />
        <Navbar />
        <CommandPalette />
        <main>{children}</main>
        <footer className="mt-20 border-t border-[var(--border)] bg-[var(--surface)]/60">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-[var(--text-muted)] sm:flex-row sm:px-6">
            <span>© {new Date().getFullYear()} 冉佳音 · JiaYin.dev</span>
            <span>Next.js 15 App Router · React 19 · TypeScript · Zustand · Three.js · Tailwind CSS</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
