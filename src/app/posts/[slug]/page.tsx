import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArticleClient } from '@/components/ArticleClient';
import { BLOG_POSTS, getPostBySlug } from '@/data/posts';
import { parseMarkdown } from '@/lib/markdown';

interface PostPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) {
    return { title: '文章不存在' };
  }
  return {
    title: post.title,
    description: post.summary,
    keywords: post.tags,
  };
}

export default async function PostDetailPage({ params }: PostPageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) {
    notFound();
  }
  const { blocks, toc } = parseMarkdown(post.content);
  return <ArticleClient post={post} blocks={blocks} toc={toc} />;
}
