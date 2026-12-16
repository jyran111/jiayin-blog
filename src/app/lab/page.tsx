import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LabClient } from '@/components/LabClient';

export const metadata: Metadata = {
  title: '前端工程实验室',
  description: '在线体验万级虚拟列表、大文件分片断点续传并发池与 ReadableStream SSE 流式响应。',
};

export default function LabPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">前端工程实验室</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          围绕大流量列表渲染、弱网大文件分片传输与服务端流式推送三个典型工程场景构建的可交互演示。
        </p>
      </div>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-[var(--surface)]" />}>
        <LabClient />
      </Suspense>
    </div>
  );
}
