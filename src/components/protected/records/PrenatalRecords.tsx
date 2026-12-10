import { Ionicons } from '@expo/vector-icons';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getPrenatalRecord, getPrenatalRecords, prenatalRecordKey } from '@/api/pregnancies/prenatal-record.api';
import AppHeader from '@/components/common/AppHeader';
import PullToRefresh from '@/components/common/PullToRefresh';
import HelpBanner from '@/components/protected/facilities/HelpBanner';
import GuardianReadOnlyBanner from '@/components/protected/GuardianReadOnlyBanner';
import { useGuardianView } from '@/hooks/pregnancy/useGuardianView';
import { formatDayTitle, formatIsoTime, kstDateKey } from '@/lib/calendar/date';
import { colors } from '@/styles/tokens';

const card = 'rounded-[20px] border border-outline bg-surface p-4';
const heading = 'font-pretendard-extrabold text-[20px] text-ink';
const label = 'font-pretendard text-[13px] text-muted';
const copy = 'font-pretendard text-[14px] leading-[22px] text-ink';

function Frame({ title, children, onBack }: { title: string; children: ReactNode; onBack?: () => void }) {
    const { pregnancyId } = useLocalSearchParams<{ pregnancyId: string }>();
    // 네이티브 SafeAreaView 는 탭바 표시 중 덮어쓴 하단 안전 영역(0)을 무시해 탭바 위에 흰 여백이 생기므로 훅 값을 씁니다.
    const insets = useSafeAreaInsets();
    return <View className="flex-1 bg-white" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <AppHeader title={title} onBack={onBack} />
        <ScrollView contentContainerClassName="gap-3 px-4 pb-8 pt-5" refreshControl={<PullToRefresh />}>
            <GuardianReadOnlyBanner pregnancyId={pregnancyId} />
            {children}
            <HelpBanner />
        </ScrollView>
    </View>;
}

function Action({ text, onPress, disabled = false }: { text: string; onPress: () => void; disabled?: boolean }) {
    return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
        className="min-h-[46px] items-center justify-center rounded-full bg-brand px-5 active:opacity-70 disabled:opacity-50">
        <Text className="font-pretendard-bold text-sm text-white">{text}</Text>
    </Pressable>;
}

function LoadError({ message, retry }: { message: string; retry: () => void }) {
    return <View className={`${card} gap-3`}>
        <Text accessibilityRole="alert" className={copy}>{message}</Text>
        <Action text="다시 시도" onPress={retry} />
    </View>;
}

export function PrenatalRecordsList({ pregnancyId }: { pregnancyId: string }) {
    const query = useInfiniteQuery({
        queryKey: [prenatalRecordKey, pregnancyId, 'list'],
        initialPageParam: 1,
        queryFn: ({ pageParam, signal }) => getPrenatalRecords(pregnancyId, pageParam, signal),
        getNextPageParam: (result, _, page) => result.has_more ? page + 1 : undefined,
        retry: false,
        refetchOnMount: 'always',
    });
    const items = query.data?.pages.flatMap(page => page.items) ?? [];
    const { guardian } = useGuardianView(pregnancyId);
    return <Frame title="진료 기록">
        <View className="mb-1 gap-1">
            <Text accessibilityRole="header" className={heading}>{guardian ? '산모의 진료 내역' : '나의 진료 내역'}</Text>
            <Text className={label}>의료진이 등록한 진료기록을 확인할 수 있어요.</Text>
        </View>
        {query.isPending && <Text className={label}>진료기록을 불러오는 중이에요.</Text>}
        {query.isError && <LoadError message={query.error.message} retry={() => void query.refetch()} />}
        {query.isSuccess && !items.length && <View className={`${card} items-center gap-4 py-8`}>
            <View className="size-16 items-center justify-center rounded-full bg-mint">
                <Ionicons name="clipboard-outline" size={27} color={colors['brand-deep']} />
            </View>
            <Text className="text-center font-pretendard-bold text-[16px] text-ink">아직 등록된 진료 내역이 없어요</Text>
            <Action text="주변 의료기관 찾기" onPress={() => router.push('/facilities')} />
        </View>}
        {items.map(item => <Pressable key={item.id} accessibilityRole="button"
            onPress={() => router.push({ pathname: '/pregnancies/[pregnancyId]/records/[recordId]', params: { pregnancyId, recordId: String(item.id) } })}
            className={`${card} flex-row items-center gap-3 active:bg-mint`}>
            <View className="w-[62px] shrink-0 gap-1 border-r border-line-strong pr-2">
                <Text className="font-pretendard-extrabold text-[19px] text-brand-deep">{item.visit_date.slice(5).replace('-', '.')}</Text>
                <Text className={label}>{item.visit_date.slice(0, 4)}</Text>
            </View>
            <View className="min-w-0 flex-1 gap-1">
                {!!item.hospital_name && <Text className={label}>{item.hospital_name}</Text>}
                <Text className="font-pretendard-bold text-[15px] text-ink">{item.title}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={colors.muted} />
        </Pressable>)}
        {query.hasNextPage && <Action text={query.isFetchingNextPage ? '불러오는 중…' : '이전 진료기록 더보기'}
            disabled={query.isFetchingNextPage} onPress={() => void query.fetchNextPage()} />}
    </Frame>;
}

export function PrenatalRecordScreen({ pregnancyId, recordId }: { pregnancyId: string; recordId: string }) {
    const query = useQuery({
        queryKey: [prenatalRecordKey, pregnancyId, 'detail', recordId],
        queryFn: ({ signal }) => getPrenatalRecord(pregnancyId, recordId, signal),
        retry: false,
        refetchOnMount: 'always',
    });
    const record = query.data;
    const notes = record?.notes?.trim();
    const results = record?.test_results?.trim();
    const visit = record?.next_visit;
    const openList = () => router.replace({ pathname: '/pregnancies/[pregnancyId]/records', params: { pregnancyId } });
    return <Frame title="진료 상세" onBack={() => router.canGoBack() ? router.back() : openList()}>
        {query.isPending && <Text className={label}>진료기록을 불러오는 중이에요.</Text>}
        {query.isError && <LoadError message={query.error.message} retry={() => void query.refetch()} />}
        {record && <>
            <View className={`${card} gap-3`}>
                <Text accessibilityRole="header" className={heading}>{record.title}</Text>
                <Text className={label}>{record.visit_date.slice(0, 4)}년 {formatDayTitle(record.visit_date)}</Text>
                {([['진료기관', record.hospital_name], ['의료진', record.doctor_name], ['진료 과목', record.department]])
                    .filter(([, value]) => value?.trim()).map(([field, value]) =>
                        <View key={field} className="flex-row items-start gap-3 rounded-xl bg-mint px-3 py-2.5">
                            <Text className={`w-[74px] ${label}`}>{field}</Text>
                            <Text className="flex-1 font-pretendard-bold text-[14px] text-ink">{value}</Text>
                        </View>)}
            </View>
            {!!record.measurements.length && <View className={card}>
                <Text accessibilityRole="header" className={heading}>검사 수치</Text>
                {record.measurements.map(({ key, label: field, value, unit }) =>
                    <View key={key} className="mt-3 flex-row items-start gap-3 border-t border-line-strong pt-3">
                        <Text className={`flex-1 ${label}`}>{field}</Text>
                        <Text className="flex-1 text-right font-pretendard-bold text-[14px] text-ink">
                            {value}{unit ? <Text className={label}> {unit}</Text> : null}
                        </Text>
                    </View>)}
            </View>}
            {(notes || results) && <View className={`${card} gap-4`}>
                {notes && <View className="gap-2"><Text accessibilityRole="header" className={heading}>검진 내용</Text><Text className={copy}>{notes}</Text></View>}
                {results && <View className={notes ? 'gap-2 border-t border-line-strong pt-4' : 'gap-2'}>
                    <Text accessibilityRole="header" className={heading}>검사 결과</Text><Text className={copy}>{results}</Text>
                </View>}
            </View>}
            {visit && <View className={`${card} gap-3`}>
                <Text accessibilityRole="header" className={heading}>다음 진료 일정</Text>
                <Text className={copy}>{visit.title}</Text>
                <Text className={label}>{formatDayTitle(kstDateKey(visit.scheduled_at))} · {formatIsoTime(visit.scheduled_at)}</Text>
                <Action text="캘린더에서 보기" onPress={() => router.push({
                    pathname: '/pregnancies/[pregnancyId]/calendar', params: { pregnancyId, date: kstDateKey(visit.scheduled_at) },
                })} />
            </View>}
            <Action text="전체 진료기록 보기" onPress={openList} />
        </>}
    </Frame>;
}
