'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark';

interface BlogState {
  theme: ThemeMode;
  commandOpen: boolean;
  bookmarks: string[];
  likedSlugs: string[];
  likeCounts: Record<string, number>;
  selectedTag: string;
  searchQuery: string;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setCommandOpen: (open: boolean) => void;
  toggleBookmark: (slug: string) => void;
  toggleLike: (slug: string, baseCount: number) => void;
  setSelectedTag: (tag: string) => void;
  setSearchQuery: (query: string) => void;
}

export const useBlogStore = create<BlogState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      commandOpen: false,
      bookmarks: [],
      likedSlugs: [],
      likeCounts: {},
      selectedTag: '全部',
      searchQuery: '',

      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set({ theme: get().theme === 'dark' ? 'light' : 'dark' }),
      setCommandOpen: (commandOpen) => set({ commandOpen }),

      toggleBookmark: (slug) => {
        const current = get().bookmarks;
        const exists = current.includes(slug);
        set({
          bookmarks: exists ? current.filter((item) => item !== slug) : [...current, slug],
        });
      },

      toggleLike: (slug, baseCount) => {
        const liked = get().likedSlugs.includes(slug);
        const currentCount = get().likeCounts[slug] ?? baseCount;
        set({
          likedSlugs: liked
            ? get().likedSlugs.filter((item) => item !== slug)
            : [...get().likedSlugs, slug],
          likeCounts: {
            ...get().likeCounts,
            [slug]: liked ? Math.max(0, currentCount - 1) : currentCount + 1,
          },
        });
      },

      setSelectedTag: (selectedTag) => set({ selectedTag }),
      setSearchQuery: (searchQuery) => set({ searchQuery }),
    }),
    {
      name: 'jiayin-blog-state-v1',
      partialize: (state) => ({
        theme: state.theme,
        bookmarks: state.bookmarks,
        likedSlugs: state.likedSlugs,
        likeCounts: state.likeCounts,
      }),
    }
  )
);
