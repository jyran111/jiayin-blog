import type { MetadataRoute } from 'next';
import { BLOG_POSTS } from '@/data/posts';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://jiayin.dev';
  return [
    { url: base, lastModified: new Date() },
    { url: `${base}/posts`, lastModified: new Date() },
    { url: `${base}/lab`, lastModified: new Date() },
    ...BLOG_POSTS.map((post) => ({
      url: `${base}/posts/${post.slug}`,
      lastModified: new Date(post.date),
    })),
  ];
}
