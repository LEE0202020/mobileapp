import { Ionicons } from '@expo/vector-icons';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { getSymptomListApi, getSymptomSummaryApi } from '@/api/symptoms/symptom.api';
import HelpBanner from '@/components/protected/facilities/HelpBanner';
import { useGuardianView } from '@/hooks/pregnancy/useGuardianView';
import {
    DEFAULT_PERIOD_VALUE, LIST_PAGE_SIZE, PERIOD_OPTIONS, SYMPTOM_OPTIONS,
    getCurrentMonth, getTodayKey, symptomDetailHref, symptomTodayHref,
} from '@/lib/protected/symptom/symptom';
import { shouldRetry } from '@/lib/query';
import type { SymptomType } from '@/types/symptom/symptom.type';

import PeriodSelect from './PeriodSelect';
import SymptomChip from './SymptomChip';
import SymptomEmptyState from './SymptomEmptyState';
import SymptomMonthSummary from './SymptomMonthSummary';
import SymptomRecordCard from './SymptomRecordCard';
import SymptomScreenFrame, { SymptomStatus } from './SymptomScreenFrame';
import { common, fonts, palette } from './symptomStyles';

/** 증상 목록 화면: 증상·기간 필터, 날짜별 기록, 월 증상 요약 */
export default function SymptomListScreen() {
    const { pregnancyId } = useLocalSearchParams<{ pregnancyId: string }>();
    const [pickedPeriod, setPeriod] = useState<string | null>(null);
    const [selected, setSelected] = useState<SymptomType[]>([]);
    const { guardian, ended, canWrite } = useGuardianView(pregnancyId);
    // 종료된 임신은 최근 기록이 없으므로, 고르기 전에는 전체 기간을 보여 줍니다.
    const period = pickedPeriod ?? (ended ? 'all' : DEFAULT_PERIOD_VALUE);
    const periodDays = PERIOD_OPTIONS.find((option) => option.value === period)?.days ?? null;
    const baseKey = ['symptom', pregnancyId] as const;

    // 필터가 적용된 목록. "이전 기록 더보기"는 다음 페이지를 이어 붙입니다.
    const list = useInfiniteQuery({
        queryKey: [...baseKey, 'list', periodDays, selected],
        queryFn: ({ pageParam, signal }) =>
            getSymptomListApi(
                pregnancyId,
                { periodDays, symptoms: selected, offset: pageParam, limit: LIST_PAGE_SIZE },
                signal,
            ),
        initialPageParam: 0,
        getNextPageParam: (last) => (last.has_more ? last.offset + last.limit : undefined),
        retry: shouldRetry,
    });
    // 필터와 상관없이 기록이 하나라도 있는지 확인합니다. (없을 때만 빈 화면)
    const any = useQuery({
        queryKey: [...baseKey, 'any'],
        queryFn: ({ signal }) =>
            getSymptomListApi(pregnancyId, { periodDays: null, symptoms: [], offset: 0, limit: 1 }, signal),
        retry: shouldRetry,
    });
    // 종료된 임신은 이번 달 기록이 없으므로, 마지막으로 기록한 달을 요약합니다.
    const lastKey = ended ? any.data?.items[0]?.record_date : undefined;
    const [lastYear, lastMonth] = lastKey?.split('-').map(Number) ?? [];
    const summary = useQuery({
        queryKey: [...baseKey, 'summary', ...(lastKey ? [lastYear, lastMonth] : [])],
        queryFn: ({ signal }) =>
            getSymptomSummaryApi(pregnancyId, signal, lastKey ? { year: lastYear, month: lastMonth } : undefined),
        retry: shouldRetry,
    });

    const retry = () => Promise.all([list.refetch(), any.refetch(), summary.refetch()]);

    // 처음 불러오는 중이거나 실패하면 안내 화면을 보여 줍니다.
    if (!any.data) return <SymptomStatus error={any.error} onRetry={retry} />;

    const toggle = (symptom: SymptomType) =>
        setSelected((current) =>
            current.includes(symptom) ? current.filter((item) => item !== symptom) : [...current, symptom],
        );
    const record = canWrite ? () => router.push(symptomTodayHref(pregnancyId)) : undefined;
    const items = list.data?.pages.flatMap((page) => page.items) ?? [];
    const hasAny = any.data.total_count > 0;
    const todayKey = getTodayKey();
    const errorMessage = list.error?.message ?? summary.error?.message;

    return (
        // 하단바는 (protected)/_layout.tsx 의 공통 MainTabBar 가 그립니다. 여기서 따로 그리지 않습니다.
        <SymptomScreenFrame>
            <View style={styles.titleRow}>
                <Text accessibilityRole="header" style={styles.title}>{guardian ? '산모의 증상 일지' : '나의 증상 일지'}</Text>
                <PeriodSelect value={period} onChange={setPeriod} />
            </View>
            <Text style={common.caption}>날짜별로 기록한 컨디션과 증상을 한눈에 확인해요</Text>
            {/* 종료된 임신에 기록이 하나도 없으면 요약할 달이 없습니다. */}
            {!ended || lastKey ? (
                <SymptomMonthSummary
                    month={lastKey ? lastMonth : (summary.data?.month ?? getCurrentMonth())}
                    summary={summary.data}
                    caption={lastKey ? `${lastYear}년 ${lastMonth}월, 마지막으로 기록한 달이에요` : undefined}
                    onRecord={record}
                />
            ) : null}
            {errorMessage ? <Text accessibilityRole="alert" style={styles.error}>{errorMessage}</Text> : null}

            {!hasAny ? (
                <SymptomEmptyState onRecord={record} />
            ) : (
                <View style={[common.card, styles.list]}>
                    <View style={common.chipWrap}>
                        {SYMPTOM_OPTIONS.map((option) => (
                            <SymptomChip
                                key={option.value}
                                label={option.label}
                                selected={selected.includes(option.value)}
                                onPress={() => toggle(option.value)}
                            />
                        ))}
                    </View>
                    {list.isPending ? <ActivityIndicator color={palette.mint} /> : null}
                    {!list.isPending && !list.error && items.length === 0 ? (
                        <Text style={styles.noMatch}>선택한 조건에 맞는 증상 기록이 없어요.</Text>
                    ) : null}
                    {items.map((item) => (
                        <SymptomRecordCard
                            key={item.id}
                            item={item}
                            isToday={item.record_date === todayKey}
                            onPress={() => router.push(symptomDetailHref(pregnancyId, item.id))}
                        />
                    ))}
                    {list.hasNextPage ? (
                        <Pressable
                            accessibilityRole="button"
                            disabled={list.isFetchingNextPage}
                            onPress={() => list.fetchNextPage()}
                            style={styles.more}
                        >
                            <Text style={styles.moreLabel}>
                                {list.isFetchingNextPage ? '불러오고 있어요' : '이전 기록 더보기'}
                            </Text>
                            <Ionicons name="arrow-down" size={14} color={palette.mintDeep} />
                        </Pressable>
                    ) : null}
                </View>
            )}
            <HelpBanner />
        </SymptomScreenFrame>
    );
}

const styles = StyleSheet.create({
    titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { fontFamily: fonts.bold, fontSize: 21, color: palette.navy },
    error: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.danger },
    list: { gap: 10 },
    noMatch: {
        paddingVertical: 24,
        textAlign: 'center',
        fontFamily: fonts.regular,
        fontSize: 12.5,
        color: palette.faint,
    },
    more: { height: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    moreLabel: { fontFamily: fonts.bold, fontSize: 13, color: palette.mintDeep },
});
