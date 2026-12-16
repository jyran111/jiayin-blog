import { NextResponse } from 'next/server';
import { z } from 'zod';
import { BLOG_POSTS } from '@/data/posts';

const querySchema = z.object({
  tag: z.string().max(40).optional(),
  q: z.string().max(80).optional(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    tag: searchParams.get('tag') ?? undefined,
    q: searchParams.get('q') ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: '查询参数不合法', issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { tag, q } = parsed.data;
  const keyword = q?.trim().toLowerCase();

  const items = BLOG_POSTS.filter((post) => {
    if (tag && tag !== '全部' && !post.tags.includes(tag)) return false;
    if (!keyword) return true;
    return (
      post.title.toLowerCase().includes(keyword) ||
      post.summary.toLowerCase().includes(keyword) ||
      post.tags.some((item) => item.toLowerCase().includes(keyword))
    );
  }).map(({ content: _content, ...meta }) => meta);

  return NextResponse.json({
    total: items.length,
    items,
  });
}
