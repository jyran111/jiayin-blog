'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  Cpu,
  Layers,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Square,
  UploadCloud,
} from '@/components/Icons';

type LabTab = 'virtual' | 'upload' | 'stream';

interface LogRow {
  id: number;
  level: 'INFO' | 'PERF' | 'WARN';
  module: string;
  latencyMs: number;
  message: string;
}

const TOTAL_ROWS = 10_000;
const ROW_HEIGHT = 48;
const VIEWPORT_HEIGHT = 420;
const OVERSCAN = 5;

function generateRows(): LogRow[] {
  const modules = ['WebGL-Stage', 'SSR-Router', 'Zustand-Store', 'Upload-Pool', 'Edge-BFF'];
  const levels: LogRow['level'][] = ['INFO', 'PERF', 'WARN'];
  return Array.from({ length: TOTAL_ROWS }, (_, index) => {
    const mod = modules[index % modules.length];
    const level = levels[index % 11 === 0 ? 2 : index % 3 === 0 ? 1 : 0];
    return {
      id: index + 1,
      level,
      module: mod,
      latencyMs: 4 + ((index * 17) % 68),
      message: `事件 #${String(index + 1).padStart(5, '0')} · ${mod} 完成增量渲染与状态同步`,
    };
  });
}

function VirtualListDemo() {
  const rows = useMemo(() => generateRows(), []);
  const [scrollTop, setScrollTop] = useState(0);
  const [jumpTarget, setJumpTarget] = useState('5000');
  const containerRef = useRef<HTMLDivElement | null>(null);

  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const visibleCount = Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + OVERSCAN * 2;
  const endIndex = Math.min(rows.length, startIndex + visibleCount);
  const visibleRows = rows.slice(startIndex, endIndex);
  const offsetY = startIndex * ROW_HEIGHT;

  const handleJump = () => {
    const idx = Math.max(1, Math.min(TOTAL_ROWS, Number.parseInt(jumpTarget, 10) || 1)) - 1;
    if (containerRef.current) {
      containerRef.current.scrollTop = idx * ROW_HEIGHT;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span>
            数据总量：<strong className="text-[var(--text)]">{TOTAL_ROWS.toLocaleString()} 条</strong>
          </span>
          <span>
            实际挂载 DOM：<strong className="text-[var(--accent)]">{visibleRows.length} 个</strong>
          </span>
          <span>
            可视区索引：<strong className="text-[var(--text)]">#{startIndex + 1} – #{endIndex}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="number"
            min={1}
            max={TOTAL_ROWS}
            value={jumpTarget}
            onChange={(event) => setJumpTarget(event.target.value)}
            className="w-24 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs outline-none focus:border-[var(--accent)]"
          />
          <button
            type="button"
            onClick={handleJump}
            className="rounded-lg bg-[var(--accent)] px-3 py-1 font-medium text-white transition hover:opacity-90"
          >
            定位行号
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
        style={{ height: VIEWPORT_HEIGHT }}
        className="overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--bg)]"
      >
        <div style={{ height: rows.length * ROW_HEIGHT, position: 'relative' }}>
          <div style={{ transform: `translateY(${offsetY}px)` }}>
            {visibleRows.map((row) => (
              <div
                key={row.id}
                style={{ height: ROW_HEIGHT }}
                className="flex items-center justify-between border-b border-[var(--border)]/60 px-4 text-xs"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-12 shrink-0 font-mono text-[var(--text-muted)]">#{row.id}</span>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                      row.level === 'WARN'
                        ? 'bg-amber-500/15 text-amber-500'
                        : row.level === 'PERF'
                        ? 'bg-teal-500/15 text-teal-500'
                        : 'bg-sky-500/15 text-sky-500'
                    }`}
                  >
                    {row.level}
                  </span>
                  <span className="truncate text-[var(--text)]">{row.message}</span>
                </div>
                <span className="ml-3 shrink-0 font-mono text-[var(--text-muted)]">{row.latencyMs}ms</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

type ChunkStatus = 'pending' | 'uploading' | 'done' | 'error';

async function computeFileHash(file: File): Promise<string> {
  const sample = file.slice(0, Math.min(file.size, 2 * 1024 * 1024));
  const buffer = await sample.arrayBuffer();
  if (globalThis.crypto?.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 24);
  }
  return `fallback-${file.name.length}-${file.size}-${file.lastModified}`;
}

function ChunkedUploadDemo() {
  const CHUNK_SIZE = 256 * 1024;
  const [file, setFile] = useState<File | null>(null);
  const [fileHash, setFileHash] = useState('');
  const [statuses, setStatuses] = useState<ChunkStatus[]>([]);
  const [concurrency, setConcurrency] = useState(3);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [statusMessage, setStatusMessage] = useState('选择任意本地文件（或生成 2MB 模拟文件）体验真实分片上传与断点续传');
  const pausedRef = useRef(false);

  const prepareFile = useCallback(async (picked: File) => {
    pausedRef.current = false;
    setPaused(false);
    setRunning(false);
    setFile(picked);
    setStatusMessage('正在计算文件 SHA-256 指纹...');
    const hash = await computeFileHash(picked);
    setFileHash(hash);
    const total = Math.max(1, Math.ceil(picked.size / CHUNK_SIZE));
    const initial: ChunkStatus[] = Array(total).fill('pending');

    try {
      const res = await fetch(`/api/upload?fileHash=${encodeURIComponent(hash)}`);
      if (res.ok) {
        const data: { uploaded: number[] } = await res.json();
        data.uploaded.forEach((idx) => {
          if (idx < initial.length) initial[idx] = 'done';
        });
        if (data.uploaded.length > 0) {
          setStatusMessage(`命中断点续传：服务端已有 ${data.uploaded.length}/${total} 个分片，将自动跳过`);
        } else {
          setStatusMessage(`已就绪：共切分 ${total} 个分片（每片 256KB），点击开始上传`);
        }
      }
    } catch {
      setStatusMessage(`已切分 ${total} 个分片，点击开始上传`);
    }
    setStatuses(initial);
  }, [CHUNK_SIZE]);

  const handleGenerateMockFile = () => {
    const bytes = new Uint8Array(2 * 1024 * 1024);
    for (let i = 0; i < bytes.length; i += 4096) {
      bytes[i] = (i / 4096) % 255;
    }
    const mockFile = new File([bytes], `demo-bundle-${Date.now().toString(36)}.bin`, {
      type: 'application/octet-stream',
    });
    void prepareFile(mockFile);
  };

  const runUpload = async () => {
    if (!file || !fileHash || statuses.length === 0) return;
    pausedRef.current = false;
    setPaused(false);
    setRunning(true);
    setStatusMessage(`并发池启动（最大并发 ${concurrency} 路）...`);

    const nextStatuses = [...statuses];
    const queue = nextStatuses
      .map((st, idx) => (st === 'done' ? -1 : idx))
      .filter((idx) => idx >= 0);

    let cursor = 0;
    const worker = async () => {
      while (cursor < queue.length) {
        if (pausedRef.current) return;
        const chunkIndex = queue[cursor++];
        nextStatuses[chunkIndex] = 'uploading';
        setStatuses([...nextStatuses]);

        const start = chunkIndex * CHUNK_SIZE;
        const end = Math.min(file.size, start + CHUNK_SIZE);
        const form = new FormData();
        form.append('fileHash', fileHash);
        form.append('fileName', file.name);
        form.append('chunkIndex', String(chunkIndex));
        form.append('totalChunks', String(nextStatuses.length));
        form.append('chunk', file.slice(start, end));

        try {
          const response = await fetch('/api/upload', { method: 'POST', body: form });
          if (!response.ok) throw new Error('chunk failed');
          await new Promise((resolve) => setTimeout(resolve, 90));
          nextStatuses[chunkIndex] = 'done';
        } catch {
          nextStatuses[chunkIndex] = 'error';
        }
        setStatuses([...nextStatuses]);
      }
    };

    await Promise.all(Array.from({ length: Math.min(concurrency, queue.length || 1) }, () => worker()));

    if (pausedRef.current) {
      setRunning(false);
      setStatusMessage('已暂停，点击「继续上传」将自动跳过已完成分片');
      return;
    }

    const doneCount = nextStatuses.filter((st) => st === 'done').length;
    if (doneCount === nextStatuses.length) {
      const mergeRes = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'merge',
          fileHash,
          fileName: file.name,
          totalChunks: nextStatuses.length,
        }),
      });
      setStatusMessage(
        mergeRes.ok
          ? `全部 ${nextStatuses.length} 个分片上传并校验合并完成（指纹 ${fileHash.slice(0, 12)}…）`
          : '分片已完成，但合并校验返回异常'
      );
    } else {
      setStatusMessage(`部分分片失败（已完成 ${doneCount}/${nextStatuses.length}），可点击继续重试失败分片`);
    }
    setRunning(false);
  };

  const doneCount = statuses.filter((st) => st === 'done').length;
  const percent = statuses.length > 0 ? Math.round((doneCount / statuses.length) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium transition hover:border-[var(--accent)]">
            <UploadCloud className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>选择本地文件</span>
            <input
              type="file"
              className="hidden"
              onChange={(event) => {
                const picked = event.target.files?.[0];
                if (picked) void prepareFile(picked);
              }}
            />
          </label>
          <button
            type="button"
            onClick={handleGenerateMockFile}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition hover:border-[var(--accent)] hover:text-[var(--text)]"
          >
            生成 2MB 演示文件
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5 text-[var(--text-muted)]">
            并发路数
            <select
              value={concurrency}
              disabled={running}
              onChange={(event) => setConcurrency(Number(event.target.value))}
              className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[var(--text)]"
            >
              {[1, 2, 3, 4, 6].map((n) => (
                <option key={n} value={n}>
                  {n} 路
                </option>
              ))}
            </select>
          </label>

          {!running ? (
            <button
              type="button"
              disabled={!file}
              onClick={() => void runUpload()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 font-medium text-white disabled:opacity-40"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{paused ? '继续上传' : '开始上传'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                pausedRef.current = true;
                setPaused(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 font-medium text-white"
            >
              <Pause className="h-3.5 w-3.5" />
              <span>暂停</span>
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[var(--text)]">{statusMessage}</span>
          <span className="font-mono font-semibold text-[var(--accent)]">{percent}%</span>
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
            style={{ width: `${percent}%` }}
          />
        </div>

        {statuses.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
              <span>分片状态矩阵（共 {statuses.length} 片 · 指纹 {fileHash}）</span>
              <span>已完成 {doneCount} 片</span>
            </div>
            <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-12">
              {statuses.map((st, idx) => (
                <div
                  key={idx}
                  className={`flex h-7 items-center justify-center rounded text-[10px] font-mono ${
                    st === 'done'
                      ? 'bg-emerald-500/20 text-emerald-500'
                      : st === 'uploading'
                      ? 'animate-pulse bg-sky-500/25 text-sky-400'
                      : st === 'error'
                      ? 'bg-rose-500/20 text-rose-500'
                      : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                  }`}
                >
                  #{idx + 1}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SseStreamDemo() {
  const [topic, setTopic] = useState<'performance' | 'architecture' | 'webgl'>('performance');
  const [output, setOutput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [aborted, setAborted] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);

  const startStream = async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setOutput('');
    setAborted(false);
    setStreaming(true);

    try {
      const response = await fetch('/api/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic }),
        signal: controller.signal,
      });
      if (!response.body) throw new Error('ReadableStream unavailable');
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';
        for (const chunk of events) {
          const line = chunk.trim();
          if (!line.startsWith('data:')) continue;
          const payload = JSON.parse(line.slice(5).trim()) as { delta?: string; done?: boolean };
          if (payload.delta) {
            setOutput((prev) => prev + payload.delta);
          }
        }
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        setAborted(true);
      }
    } finally {
      setStreaming(false);
    }
  };

  useEffect(() => {
    return () => controllerRef.current?.abort();
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-xs">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['performance', '前端性能清单'],
              ['architecture', '全栈分层架构'],
              ['webgl', 'WebGL 工程要点'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTopic(key)}
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                topic === key
                  ? 'bg-[var(--accent)] text-white'
                  : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {!streaming ? (
            <button
              type="button"
              onClick={() => void startStream()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 font-medium text-white"
            >
              <Radio className="h-3.5 w-3.5" />
              <span>发起 SSE 流式请求</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => controllerRef.current?.abort()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3.5 py-1.5 font-medium text-white"
            >
              <Square className="h-3.5 w-3.5" />
              <span>AbortController 中断</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              controllerRef.current?.abort();
              setOutput('');
              setAborted(false);
            }}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text)]"
            title="清空输出"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="min-h-[240px] rounded-xl border border-[var(--border)] bg-slate-950 p-5 font-mono text-xs leading-7 text-slate-100">
        {output ? (
          <pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-slate-100">
            {output}
            {streaming && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-teal-400 align-middle" />}
          </pre>
        ) : (
          <div className="flex h-44 items-center justify-center text-slate-400">
            点击上方「发起 SSE 流式请求」，通过 Next.js Route Handler + ReadableStream 实时接收增量文本
          </div>
        )}
        {aborted && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-amber-500/15 px-2.5 py-1 text-[11px] text-amber-300">
            已由 AbortController 主动中止流式连接
          </div>
        )}
        {!streaming && output && !aborted && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-emerald-500/15 px-2.5 py-1 text-[11px] text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            SSE 传输完成
          </div>
        )}
      </div>
    </div>
  );
}

export function LabClient() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as LabTab | null) ?? 'virtual';
  const [tab, setTab] = useState<LabTab>(
    initialTab === 'upload' || initialTab === 'stream' ? initialTab : 'virtual'
  );

  useEffect(() => {
    const param = searchParams.get('tab');
    if (param === 'virtual' || param === 'upload' || param === 'stream') {
      setTab(param);
    }
  }, [searchParams]);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {(
          [
            {
              id: 'virtual' as const,
              title: '万级虚拟列表',
              desc: '10,000 行数据仅渲染 ~18 个 DOM',
              icon: Layers,
            },
            {
              id: 'upload' as const,
              title: '大文件分片上传',
              desc: 'SHA-256 指纹 + 并发池 + 断点续传',
              icon: UploadCloud,
            },
            {
              id: 'stream' as const,
              title: 'SSE 流式响应',
              desc: 'ReadableStream + AbortController 中断',
              icon: Cpu,
            },
          ] as const
        ).map(({ id, title, desc, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-2xl border p-4 text-left transition ${
              tab === id
                ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/50'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
              <Icon className="h-4 w-4 text-[var(--accent)]" />
              <span>{title}</span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{desc}</p>
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        {tab === 'virtual' && <VirtualListDemo />}
        {tab === 'upload' && <ChunkedUploadDemo />}
        {tab === 'stream' && <SseStreamDemo />}
      </div>
    </div>
  );
}
