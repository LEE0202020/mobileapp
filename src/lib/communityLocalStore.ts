import { create } from 'zustand';

import type { NewPost, Post } from '@/types/community/community.type';

/**
 * 글 작성 API 를 연동하기 전까지, 이 기기에서 작성한 글을 담는 메모리 저장소.
 * 앱을 다시 시작하면 초기화됩니다. 서버 글은 hooks/protected/community 에서 조회합니다.
 */
interface CommunityState {
    posts: Post[];
    likedIds: string[];
    joined: boolean;
    addPost: (draft: NewPost) => string;
    updatePost: (postId: string, draft: NewPost) => void;
    deletePost: (postId: string) => void;
    addComment: (postId: string, body: string) => void;
    toggleLike: (postId: string) => void;
    join: () => void;
}

const ME = { nickname: '나', emoji: '🌱' };

const LOCAL_ID_PREFIX = 'local-';

export const isLocalPostId = (id: string) => id.startsWith(LOCAL_ID_PREFIX);

export const useCommunityStore = create<CommunityState>()((set) => ({
    posts: [],
    likedIds: [],
    joined: false,
    addPost: (draft) => {
        const id = `${LOCAL_ID_PREFIX}${Date.now()}`;
        const post: Post = {
            ...draft,
            id,
            author: ME,
            isMine: true,
            tags: [],
            createdAt: new Date().toISOString(),
            viewCount: 0,
            likeCount: 0,
            comments: [],
        };
        set((state) => ({ posts: [post, ...state.posts] }));
        return id;
    },
    updatePost: (postId, draft) =>
        set((state) => ({
            // 첨부하지 않은 항목은 undefined 로 덮어써서 지운 투표·장소가 남지 않게 합니다.
            posts: state.posts.map((post) => (post.id === postId ? { ...post, ...draft } : post)),
        })),
    deletePost: (postId) =>
        set((state) => ({
            posts: state.posts.filter((post) => post.id !== postId),
            likedIds: state.likedIds.filter((id) => id !== postId),
        })),
    addComment: (postId, body) => {
        const comment = { id: `${postId}-${Date.now()}`, author: ME, body, createdAt: new Date().toISOString() };
        set((state) => ({
            posts: state.posts.map((post) =>
                post.id === postId ? { ...post, comments: [comment, ...post.comments] } : post,
            ),
        }));
    },
    toggleLike: (postId) =>
        set((state) => ({
            likedIds: state.likedIds.includes(postId)
                ? state.likedIds.filter((id) => id !== postId)
                : [...state.likedIds, postId],
        })),
    join: () => set({ joined: true }),
}));
