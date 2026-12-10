import { Feather } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';

import PullToRefresh from '@/components/common/PullToRefresh';
import { getBoard } from '@/constants/protected/community/feed';
import { useIsLoggedIn } from '@/hooks/use-is-logged-in';
import { useNewPostDots } from '@/hooks/protected/community/useNewPostDots';
import { usePostFeed } from '@/hooks/protected/community/usePostFeed';
import { useCommunityStore } from '@/lib/communityLocalStore';
import type { BoardId, FeedTab } from '@/types/community/community.type';

import CategoryList from './CategoryList';
import CommunityHeader from './CommunityHeader';
import CommunityLayout from './CommunityLayout';
import DailyQuoteCard from './DailyQuoteCard';
import JoinPromoBanner from './JoinPromoBanner';
import PopularPosts from './PopularPosts';
import PostFeed from './PostFeed';
import PostList from './PostList';
import ShopPopularProducts from './ShopPopularProducts';
import SortTabs from './SortTabs';
import { showToast } from './Toast';
import WritePostButton from './WritePostButton';

/** 이 거리 이상 스크롤하면 맨 위로 버튼을 보여줍니다. */
const SCROLL_TOP_THRESHOLD = 160;
/** 전체 피드에서 배너·인기글 위에 먼저 보여주는 글 수 */
const LEAD_POST_COUNT = 2;
/** 홈의 인기글 카드 수 */
const POPULAR_CARD_COUNT = 5;

export default function CommunityPage() {
    const localPosts = useCommunityStore((state) => state.posts);
    const likedIds = useCommunityStore((state) => state.likedIds);
    const joined = useCommunityStore((state) => state.joined);
    const join = useCommunityStore((state) => state.join);
    const loggedIn = useIsLoggedIn();
    // 로그인한 회원은 이미 가입했으니 가입 안내를 보여 주지 않습니다. 확인 중에도 숨겨 깜빡이지 않게 합니다.
    const showJoinPromo = !joined && loggedIn === false;
    const [tab, setTab] = useState<FeedTab>('latest');
    const [boardId, setBoardId] = useState<BoardId>('all');
    const [scrolled, setScrolled] = useState(false);
    const scrollRef = useRef<ScrollViewInstance>(null);

    const isHome = tab === 'latest' && boardId === 'all';
    const feed = usePostFeed({ category: boardId, sort: tab });
    const { dots, markSeen, popularFeed } = useNewPostDots();
    // 이 기기에서 작성한 글은 인기순을 알 수 없어 인기글 탭에는 넣지 않습니다.
    const local =
        tab === 'popular' ? [] : localPosts.filter((post) => boardId === 'all' || post.boardId === boardId);
    const posts = [...local, ...(feed.data?.posts ?? [])];
    const totalCount = local.length + (feed.data?.totalCount ?? 0);
    const popular = popularFeed.data?.posts.slice(0, POPULAR_CARD_COUNT) ?? [];
    const emptyMessage = posts.length === 0 ? '아직 이야기가 없어요. 첫 글을 남겨보세요.' : undefined;
    const scopeLabel = getBoard(boardId).label;

    const scrollToTop = () => scrollRef.current?.scrollTo({ y: 0, animated: true });

    const changeTab = (next: FeedTab) => {
        markSeen(next);
        setTab(next);
        scrollToTop();
    };

    return (
        <CommunityLayout>
            <CommunityHeader title="커뮤니티" showSearch />
            <SortTabs value={tab} dots={dots} onChange={changeTab} />
            <CategoryList selectedId={boardId} onSelect={setBoardId} />

            <View className="flex-1">
                <ScrollView
                    ref={scrollRef}
                    scrollEventThrottle={64}
                    onScroll={({ nativeEvent }) => setScrolled(nativeEvent.contentOffset.y > SCROLL_TOP_THRESHOLD)}
                    contentContainerStyle={{ paddingBottom: 14 }}
                    refreshControl={<PullToRefresh />}
                >
                    <View className="px-[16px] pt-[17px]">
                        <Text
                            accessibilityRole="header"
                            className="font-pretendard-bold text-[20px] leading-[28px] text-ink"
                        >
                            우리의 이야기가 모이는 곳 ✨
                        </Text>
                        <Text className="mt-[3px] font-pretendard text-[12px] leading-[18px] text-faint">
                            임신과 육아의 순간을 나누고, 서로의 하루를 응원해요!
                        </Text>
                        <Text className="mb-[6px] mt-[16px] font-pretendard text-[10px] leading-[14px] text-faint">
                            {scopeLabel}
                            {feed.data ? ` · 이야기 ${totalCount}개` : ''}
                        </Text>
                    </View>

                    {isHome ? (
                        <>
                            <PostList posts={posts.slice(0, LEAD_POST_COUNT)} />
                            {/* 가입 전에만 보이는 안내 카드 */}
                            {showJoinPromo && (
                                <View className="gap-[11px] pt-[12px]">
                                    <DailyQuoteCard />
                                    <JoinPromoBanner
                                        onJoin={() => {
                                            join();
                                            showToast('커뮤니티에 가입했어요.');
                                        }}
                                    />
                                </View>
                            )}
                            <View className={showJoinPromo ? 'pt-[17px]' : 'pt-[13px]'}>
                                <ShopPopularProducts />
                            </View>
                            {popular.length > 0 && (
                                <PopularPosts posts={popular} likedIds={likedIds} onMore={() => changeTab('popular')} />
                            )}
                            <PostFeed
                                feed={feed}
                                posts={posts.slice(LEAD_POST_COUNT)}
                                emptyMessage={emptyMessage}
                            />
                        </>
                    ) : (
                        <PostFeed feed={feed} posts={posts} emptyMessage={emptyMessage} />
                    )}
                </ScrollView>

                <View pointerEvents="box-none" className="absolute bottom-[12px] right-[17px] items-center gap-[10px]">
                    {scrolled && (
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="맨 위로"
                            onPress={scrollToTop}
                            className="h-[42px] w-[42px] items-center justify-center rounded-full bg-faint active:opacity-80"
                        >
                            <Feather name="arrow-up" size={19} color="#FFFFFF" />
                        </Pressable>
                    )}
                    <WritePostButton />
                </View>
            </View>
        </CommunityLayout>
    );
}
