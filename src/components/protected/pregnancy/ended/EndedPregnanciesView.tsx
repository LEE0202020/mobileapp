import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getMyDashboardApi } from '@/api/user/user.api';
import AppHeader from '@/components/common/AppHeader';
import ErrorComponent from '@/components/common/ErrorComponent';
import Loading from '@/components/common/Loading';
import PullToRefresh from '@/components/common/PullToRefresh';
import { kstDateKey } from '@/lib/calendar/date';
import { END_OUTCOME_LABELS } from '@/lib/protected/pregnancy/ended';
import { shouldRetry } from '@/lib/query';
import { colors, layout } from '@/styles/tokens';
import type { PregnancySummary } from '@/types/user/user.type';

const dotDate = (iso: string) => kstDateKey(iso).replaceAll('-', '.');

function EndedPregnancyCard({ item }: { item: PregnancySummary }) {
    // 종료 사유를 입력받기 전에 종료된 임신은 사유가 없습니다.
    const outcome = item.end_outcome ? END_OUTCOME_LABELS[item.end_outcome] : '종료';
    return (
        <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/pregnancies/${item.id}` as Href)}
            className="flex-row items-center gap-[12px] rounded-[16px] border border-line-strong bg-surface p-[16px] active:bg-field"
        >
            <View className="flex-1">
                <View className="flex-row items-center gap-[8px]">
                    <Text numberOfLines={1} className="shrink font-pretendard-bold text-[16px] text-ink">
                        {item.names.join(' & ') || '우리 아기'}
                    </Text>
                    <View className="rounded-full bg-field px-[9px] py-[4px]">
                        <Text className="font-pretendard-semibold text-[11px] text-body">{outcome}</Text>
                    </View>
                </View>
                <Text className="mt-[8px] font-pretendard text-[12px] text-muted">
                    종료일 {item.ended_on ? dotDate(item.ended_on) : '정보 없음'}
                </Text>
                <Text className="mt-[3px] font-pretendard text-[12px] text-muted">등록일 {dotDate(item.created_at)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
        </Pressable>
    );
}

/** 종료된 임신 모아보기: 내 임신 중 종료된 것을 최근 순으로 보여 줍니다. */
export default function EndedPregnanciesView() {
    const insets = useSafeAreaInsets();
    const dashboard = useQuery({
        queryKey: ['my-dashboard'],
        queryFn: ({ signal }) => getMyDashboardApi(signal),
        retry: shouldRetry,
    });

    function renderBody(): ReactNode {
        if (dashboard.isPending) return <Loading />;
        if (!dashboard.data) {
            return <ErrorComponent message={dashboard.error.message} onRetry={() => void dashboard.refetch()} />;
        }
        const ended = dashboard.data.pregnancies.filter((item) => !item.active);
        return (
            <ScrollView
                refreshControl={<PullToRefresh />}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 + insets.bottom }}
            >
                <Text className="font-pretendard text-[13px] text-muted">기록을 누르면 읽기 전용으로 볼 수 있어요.</Text>
                {ended.length === 0 ? (
                    <View className="items-center rounded-[16px] bg-field py-[40px]">
                        <Text className="font-pretendard text-[13px] text-muted">종료된 임신 기록이 없어요.</Text>
                    </View>
                ) : (
                    ended.map((item) => <EndedPregnancyCard key={item.id} item={item} />)
                )}
            </ScrollView>
        );
    }

    return (
        <View className="flex-1 items-center bg-white">
            <View className="flex-1 bg-white" style={{ width: '100%', maxWidth: layout.maxWidth, paddingTop: insets.top }}>
                <AppHeader title="종료된 임신" />
                {renderBody()}
            </View>
        </View>
    );
}
