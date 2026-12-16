'use client';

import dynamic from 'next/dynamic';

const Face3DStage = dynamic(() => import('./Face3DStage'), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[430px] flex-col items-center justify-center rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
      <div className="h-12 w-12 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--accent)]" />
      <p className="mt-4 text-xs text-[var(--text-muted)]">正在按需初始化 WebGL 3D 交互场景...</p>
    </div>
  ),
});

export function HeroFaceWrapper() {
  return <Face3DStage />;
}
