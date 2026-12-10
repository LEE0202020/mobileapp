import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import PullToRefresh from '@/components/common/PullToRefresh';
import { BRAND_RANKS } from '@/constants/protected/community/feed';
import { usePostFeed } from '@/hooks/protected/community/usePostFeed';
import { useCommunityStore } from '@/lib/communityLocalStore';
import { backToFeed } from '@/lib/protected/community/navigation';
import { colors } from '@/styles/tokens';
import type { Post } from '@/types/community/community.type';

import CommunityLayout from './CommunityLayout';
import IconButton from './IconButton';
import PostFeed from './PostFeed';
import PostSearchInput from './PostSearchInput';
import ProductRankItem from './ProductRankItem';
import SearchPromoCard from './SearchPromoCard';
import { showComingSoon } from './Toast';

/** 띄어쓰기 차이("임신28주" / "임신 28주")는 무시하고 비교합니다. */
const normalize = (text: string) => text.replace(/\s/g, '').toLowerCase();

const matches = (post: Post, keyword: string) =>
    normalize([post.title, post.body, ...post.tags].join(' ')).includes(normalize(keyword));

const SECTION_TITLE = 'font-pretendard-bold text-[18px] leading-[24px] text-ink';

export default function CommunitySearchView() {
    const localPosts = useCommunityStore((state) => state.posts);
    const [text, setText] = useState('');
    const [keyword, setKeyword] = useState('');

    const search = (next: string) => {
        setText(next);
        // 서버 검색어는 100자까지입니다.
        setKeyword(next.trim().slice(0, 100));
    };

    const feed = usePostFeed({ q: keyword, enabled: Boolean(keyword) });
    const local = keyword ? localPosts.filter((post) => matches(post, keyword)) : [];
    const results = [...local, ...(feed.data?.posts ?? [])];
    const resultCount = local.length + (feed.data?.totalCount ?? 0);
    const half = Math.ceil(BRAND_RANKS.length / 2);
    const columns = [BRAND_RANKS.slice(0, half), BRAND_RANKS.slice(half)];

    return (
        <CommunityLayout>
            <View className="flex-row items-center pb-[8px] pl-[10px] pr-[13px] pt-[8px]">
                <IconButton label="뒤로 가기" onPress={backToFeed} className="mr-[11px]">
                    <Feather name="arrow-left" size={20} color={colors.body} />
                </IconButton>
                <PostSearchInput
                    value={text}
                    onChange={(next) => {
                        setText(next);
                        if (!next) setKeyword('');
                    }}
                    onSubmit={() => search(text)}
                    onClear={() => search('')}
                />
            </View>

            <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: 24 }}
                refreshControl={<PullToRefresh />}
            >
                {keyword ? (
                    <View className="pt-[12px]">
                        <Text className="px-[16px] pb-[6px] font-pretendard text-[12px] text-muted">
                            ‘{keyword}’ 검색 결과{feed.data ? ` ${resultCount}개` : ''}
                        </Text>
                        <PostFeed feed={feed} posts={results} emptyMessage={results.length ? undefined : '검색 결과가 없어요.'} />
                    </View>
                ) : (
                    <View className="px-[16px] pt-[16px]">
                        <Text accessibilityRole="header" className={SECTION_TITLE}>
                            지금 인기 있는 기획전
                        </Text>
                        <View className="mt-[11px]">
                            <SearchPromoCard onPress={showComingSoon} />
                        </View>

                        <Text accessibilityRole="header" className={`${SECTION_TITLE} mt-[30px]`}>
                            많이 찾는 브랜드 TOP 10
                        </Text>
                        <View className="mt-[5px] flex-row gap-[18px]">
                            {columns.map((column) => (
                                <View key={column[0].rank} className="flex-1">
                                    {column.map((brand) => (
                                        <ProductRankItem key={brand.rank} {...brand} onPress={showComingSoon} />
                                    ))}
                                </View>
                            ))}
                        </View>
                    </View>
                )}
            </ScrollView>
        </CommunityLayout>
    );
}
