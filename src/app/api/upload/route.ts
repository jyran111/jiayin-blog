import { NextResponse } from 'next/server';
import { z } from 'zod';

const chunkMetaSchema = z.object({
  fileHash: z.string().min(8).max(128),
  fileName: z.string().min(1).max(200),
  chunkIndex: z.coerce.number().int().min(0),
  totalChunks: z.coerce.number().int().min(1).max(500),
});

const mergeSchema = z.object({
  action: z.literal('merge'),
  fileHash: z.string().min(8).max(128),
  fileName: z.string().min(1).max(200),
  totalChunks: z.number().int().min(1).max(500),
});

// 内存模拟上传状态（用于本地开发与在线演示断点续传）
const uploadedChunks = new Map<string, Set<number>>();

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const fileHash = searchParams.get('fileHash');
  if (!fileHash || fileHash.length < 8) {
    return NextResponse.json({ error: '缺少有效文件指纹' }, { status: 400 });
  }
  const existing = Array.from(uploadedChunks.get(fileHash) ?? []).sort((a, b) => a - b);
  return NextResponse.json({ fileHash, uploaded: existing });
}

export async function POST(request: Request) {
  const contentType = request.headers.get('content-type') ?? '';

  if (contentType.includes('application/json')) {
    const body = await request.json();
    const parsed = mergeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: '合并参数非法' }, { status: 400 });
    }
    const { fileHash, fileName, totalChunks } = parsed.data;
    const received = uploadedChunks.get(fileHash)?.size ?? 0;
    if (received < totalChunks) {
      return NextResponse.json(
        { error: `分片不完整：已收 ${received}/${totalChunks}` },
        { status: 409 }
      );
    }
    return NextResponse.json({
      status: 'merged',
      fileHash,
      fileName,
      totalChunks,
      mergedAt: new Date().toISOString(),
    });
  }

  const formData = await request.formData();
  const parsed = chunkMetaSchema.safeParse({
    fileHash: formData.get('fileHash'),
    fileName: formData.get('fileName'),
    chunkIndex: formData.get('chunkIndex'),
    totalChunks: formData.get('totalChunks'),
  });

  if (!parsed.success) {
    return NextResponse.json({ error: '分片元数据校验失败' }, { status: 400 });
  }

  const chunk = formData.get('chunk');
  const size = chunk instanceof Blob ? chunk.size : 0;
  const { fileHash, chunkIndex, totalChunks } = parsed.data;

  const set = uploadedChunks.get(fileHash) ?? new Set<number>();
  set.add(chunkIndex);
  uploadedChunks.set(fileHash, set);

  return NextResponse.json({
    status: 'ok',
    chunkIndex,
    receivedCount: set.size,
    totalChunks,
    bytes: size,
  });
}
