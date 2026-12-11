import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Loading from '@/components/common/Loading';
import PullToRefresh from '@/components/common/PullToRefresh';
import ArticleBlock from '@/components/protected/pregnancy-guide/ArticleList';
import FilterSheet from '@/components/protected/pregnancy-guide/FilterSheet';
import PolicyCard from '@/components/protected/pregnancy-guide/PolicyCard';
import { usePolicyFeed } from '@/hooks/protected/pregnancy-guide/useSupportPolicies';
import { filterArticles } from '@/lib/protected/pregnancy-guide/article-search';
import { EMPTY_FILTERS, toPolicyParams } from '@/lib/protected/pregnancy-guide/policy-search';
import { colors } from '@/styles/tokens';
import type { SupportSort } from '@/types/support/support.type';

/** 임신 준비·임신 생활·출산 준비 안내 글과 지원 혜택(정책)을 함께 보여 주고, 상세정보로 걸러 봅니다. */
export default function GuideList() {
    const insets = useSafeAreaInsets();
    const [text, setText] = useState('');
    const [keyword, setKeyword] = useState('');
    const [filters, setFilters] = useState(EMPTY_FILTERS);
    const [sort, setSort] = useState<SupportSort>('LATEST');
    const [sheetOpen, setSheetOpen] = useState(false);
    const [openId, setOpenId] = useState<number | null>(null);
    const [openArticleId, setOpenArticleId] = useState<string | null>(null);

    // 입력이 멈춘 뒤에 검색합니다. (글자마다 서버를 부르지 않도록)
    useEffect(() => {
        const timer = setTimeout(() => setKeyword(text), 300);
        return () => clearTimeout(timer);
    }, [text]);

    const search = toPolicyParams(filters, keyword);
    const feed = usePolicyFeed(search ? { ...search, sort } : null);
    const policies = search ? (feed.data?.policies ?? []) : [];
    const total = search ? feed.data?.totalCount : 0;
    const articles = filterArticles(filters, keyword);
    const filterCount = (filters.stage ? 1 : 0) + filters.interests.length + (filters.sido && filters.sigungu ? 1 : 0);

    const empty = search && feed.isPending ? (
        <Loading />
    ) : search && feed.isError ? (
        <Pressable accessibilityRole="button" onPress={() => void feed.refetch()} className="items-center py-[48px]">
            <Text className="text-center font-pretendard text-[13px] text-muted">{feed.error.message} 다시 시도</Text>
        </Pressable>
    ) : articles.length > 0 ? undefined : (
        <Text className="py-[48px] text-center font-pretendard text-[13px] text-muted">조건에 맞는 정보가 없어요.</Text>
    );

    return (
        <View className="flex-1">
            <View className="flex-row gap-[8px] px-[16px] pt-[10px]">
                <View className="h-[42px] flex-1 flex-row items-center gap-[8px] rounded-[12px] bg-field px-[12px]">
                    <Ionicons name="search-outline" size={17} color={colors.muted} />
                    <TextInput
                        accessibilityLabel="지원 정보 검색"
                        value={text}
                        onChangeText={setText}
                        placeholder="정책 이름, 기관 검색"
                        placeholderTextColor={colors.placeholder}
                        returnKeyType="search"
                        maxLength={50}
                        className="flex-1 p-0 font-pretendard text-[13px] text-ink"
                    />
                </View>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={filterCount ? `상세정보, ${filterCount}개 적용됨` : '상세정보'}
                    onPress={() => setSheetOpen(true)}
                    className="h-[42px] flex-row items-center gap-[6px] rounded-[12px] bg-mint px-[14px] active:opacity-70"
                >
                    <Ionicons name="options-outline" size={16} color={colors['brand-deep']} />
                    <Text className="font-pretendard-bold text-[13px] text-brand-deep">상세정보</Text>
                    {filterCount > 0 && (
                        <View className="h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-[4px]">
                            <Text className="font-pretendard-bold text-[10.5px] text-white">{filterCount}</Text>
                        </View>
                    )}
                </Pressable>
            </View>

            <FlatList
                data={policies}
                keyExtractor={(policy) => String(policy.id)}
                extraData={openId}
                keyboardShouldPersistTaps="handled"
                refreshControl={<PullToRefresh />}
                contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 + insets.bottom }}
                // 항목들이 흰 상자 하나로 이어져 보이도록 처음과 끝만 둥글게 합니다.
                renderItem={({ item, index }) => (
                    <View
                        className={`bg-surface px-[16px] ${index === 0 ? 'rounded-t-[20px]' : ''} ${index === policies.length - 1 ? 'rounded-b-[20px]' : ''}`}
                    >
                        <View className={index ? 'border-t border-line-strong' : ''}>
                            <PolicyCard
                                policy={item}
                                open={openId === item.id}
                                onToggle={() => setOpenId(openId === item.id ? null : item.id)}
                            />
                        </View>
                    </View>
                )}
                ListHeaderComponent={
                    <View>
                        {articles.length > 0 && (
                            <View className="mb-[20px]">
                                <ArticleBlock articles={articles} openId={openArticleId} onToggle={(id) => setOpenArticleId(openArticleId === id ? null : id)} />
                            </View>
                        )}
                        {search && (
                            <View className="flex-row items-center justify-between px-[4px] pb-[12px] pt-[4px]">
                                <Text className="font-pretendard-bold text-[15px] text-ink">
                                    지원 혜택 <Text className="text-brand-deep">{total?.toLocaleString('ko-KR') ?? '-'}</Text>
                                </Text>
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="정렬 바꾸기"
                                    hitSlop={10}
                                    onPress={() => setSort(sort === 'LATEST' ? 'DEADLINE' : 'LATEST')}
                                >
                                    <Text className="font-pretendard text-[12.5px] text-body">{sort === 'LATEST' ? '최신순' : '마감 임박순'}</Text>
                                </Pressable>
                            </View>
                        )}
                    </View>
                }
                ListEmptyComponent={empty}
                ListFooterComponent={
                    feed.isFetchingNextPage ? <Loading />
                    : feed.isFetchNextPageError ? (
                        <Pressable accessibilityRole="button" onPress={() => void feed.fetchNextPage()} className="items-center py-[20px]">
                            <Text className="font-pretendard text-[13px] text-muted">더 불러오지 못했어요. 다시 시도</Text>
                        </Pressable>
                    ) : undefined
                }
                onEndReachedThreshold={0.4}
                onEndReached={() => {
                    if (feed.hasNextPage && !feed.isFetchingNextPage && !feed.isFetchNextPageError) void feed.fetchNextPage();
                }}
            />

            {sheetOpen && (
                <FilterSheet
                    filters={filters}
                    keyword={text}
                    onClose={() => setSheetOpen(false)}
                    onSearch={(next) => {
                        setFilters(next);
                        setKeyword(text);
                        setOpenId(null);
                        setOpenArticleId(null);
                        setSheetOpen(false);
                    }}
                />
            )}
        </View>
    );
}
