import { useSeenPostsStore } from '@/stores/useSeenPostsStore';
import type { FeedTab } from '@/types/community/community.type';

import { usePostFeed } from './usePostFeed';

/**
 * 최신글·인기글 탭의 새 글 표시.
 * 마지막으로 탭을 누른 뒤에 목록에 새 글이 생기면 true 이고, markSeen 을 부르면 꺼집니다.
 * 게시판 필터와 상관없이 전체 글을 기준으로 합니다.
 */
export function useNewPostDots() {
    const latestFeed = usePostFeed({ sort: 'latest' });
    const popularFeed = usePostFeed({ sort: 'popular' });
    const { latestId, popularIds, loaded, seeLatest, seePopular } = useSeenPostsStore();

    // 서버 게시글의 id 는 새 글일수록 큽니다.
    const newestId = Math.max(0, ...(latestFeed.data?.posts.map((post) => Number(post.id)) ?? []));
    const currentPopularIds = popularFeed.data?.posts.map((post) => post.id) ?? [];

    const dots: Record<FeedTab, boolean> = {
        latest: loaded && newestId > latestId,
        popular: loaded && currentPopularIds.some((id) => !popularIds.includes(id)),
    };

    const markSeen = (tab: FeedTab) => {
        if (tab === 'latest') seeLatest(newestId);
        else seePopular(currentPopularIds);
    };

    return { dots, markSeen, popularFeed };
}
