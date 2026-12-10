import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { decideGuardianApi, getMyDashboardApi, type GuardianAction } from '@/api/user/user.api';
import AppHeader from '@/components/common/AppHeader';
import ErrorComponent from '@/components/common/ErrorComponent';
import Loading from '@/components/common/Loading';
import PullToRefresh from '@/components/common/PullToRefresh';
import HelpBanner from '@/components/protected/facilities/HelpBanner';
import Toast, { showToast } from '@/components/protected/community/Toast';
import { shouldRetry } from '@/lib/query';
import { colors, layout } from '@/styles/tokens';
import type { MyDashboard } from '@/types/user/user.type';

const DASHBOARD_KEY = ['my-dashboard'];
/** "더보기" 전에 보여 줄 항목 수 */
const PREVIEW_COUNT = 2;

type Guardian = MyDashboard['guardians'][number];

const formatDate = (value: string | null) => (value ? value.slice(0, 10).replaceAll('-', '.') : '');

function subText(guardian: Guardian, suffix: string): string {
    const date = formatDate(guardian.approved_at);
    return [guardian.names.join(', '), date && `${date} ${suffix}`].filter(Boolean).join(' · ');
}

function Section({ title, badge, description, children }: { title: string; badge: string; description: string; children: ReactNode }) {
    return (
        <View className="rounded-[16px] border border-line-strong bg-surface px-[16px] pb-[16px] pt-[20px]">
            <View className="flex-row items-center justify-between">
                <Text className="font-pretendard-bold text-[17px] text-ink">{title}</Text>
                <View className="rounded-[12px] bg-mint px-[9px] py-[5px]">
                    <Text className="font-pretendard-bold text-[12px] text-brand-deep">{badge}</Text>
                </View>
            </View>
            <Text className="mt-[5px] font-pretendard text-[12px] text-body">{description}</Text>
            <View className="mt-[12px] gap-[10px]">{children}</View>
        </View>
    );
}

function Avatar({ name, pending }: { name: string; pending?: boolean }) {
    return (
        <View
            className={`h-[32px] w-[32px] items-center justify-center rounded-full ${pending ? 'bg-[#FFF1CC]' : 'bg-mint'}`}
        >
            <Text className={`font-pretendard-bold text-[13px] ${pending ? 'text-[#D39400]' : 'text-brand-deep'}`}>
                {name.charAt(0)}
            </Text>
        </View>
    );
}

function Empty({ children, dashed }: { children: string; dashed?: boolean }) {
    return (
        <View
            className={`items-center rounded-[12px] py-[22px] ${dashed ? 'border border-dashed border-outline' : 'bg-field'}`}
        >
            <Text className="font-pretendard text-[13px] text-muted">{children}</Text>
        </View>
    );
}

function MoreButton({ open, onPress }: { open: boolean; onPress: () => void }) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            onPress={onPress}
            className="h-[40px] flex-row items-center justify-center gap-[4px] rounded-[12px] border border-outline bg-surface active:bg-field"
        >
            <Text className="font-pretendard text-[12px] text-body">{open ? '접기' : '더보기'}</Text>
            <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={12} color={colors.body} />
        </Pressable>
    );
}

/** 보호자 관리: 연결된 보호자, 등록 요청, 초대 코드 */
export default function MyGuardiansView() {
    const insets = useSafeAreaInsets();
    const queryClient = useQueryClient();
    const [expanded, setExpanded] = useState({ approved: false, pending: false });
    const [removing, setRemoving] = useState<Guardian | null>(null);

    const dashboard = useQuery({
        queryKey: DASHBOARD_KEY,
        queryFn: ({ signal }) => getMyDashboardApi(signal),
        retry: shouldRetry,
    });

    const decision = useMutation({
        mutationFn: ({ id, action }: { id: number; action: GuardianAction }) => decideGuardianApi(id, action),
        onSuccess: async (_, { action }) => {
            await queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY });
            showToast(
                action === 'accept' ? '보호자와 연결되었어요' : action === 'reject' ? '요청을 거절했어요' : '보호자를 제거했어요',
            );
        },
        onError: (error) => showToast(error.message),
    });

    async function shareCode(code: string) {
        try {
            await Share.share({ message: code });
        } catch {
            showToast('코드를 공유하지 못했어요.');
        }
    }

    function renderBody(): ReactNode {
        if (dashboard.isPending) return <Loading />;
        if (dashboard.isError || !dashboard.data) {
            return (
                <ErrorComponent
                    message={dashboard.error?.message ?? '보호자 정보를 불러오지 못했어요.'}
                    onRetry={() => void dashboard.refetch()}
                />
            );
        }

        const { guardians, profile } = dashboard.data;
        const approved = guardians.filter((item) => item.approved);
        const pending = guardians.filter((item) => !item.approved);
        const shownApproved = expanded.approved ? approved : approved.slice(0, PREVIEW_COUNT);
        const shownPending = expanded.pending ? pending : pending.slice(0, PREVIEW_COUNT);
        const busy = decision.isPending;

        return (
            <ScrollView
                refreshControl={<PullToRefresh />}
                contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 + insets.bottom }}
                showsVerticalScrollIndicator={false}
            >
                <Section
                    title="보호자 전체 보기"
                    badge={`연결됨 ${approved.length}`}
                    description="나와 연결된 보호자를 한눈에 확인할 수 있어요."
                >
                    {shownApproved.map((item) => (
                        <View key={item.id} className="h-[62px] flex-row items-center gap-[12px] rounded-[12px] bg-field pl-[10px] pr-[8px]">
                            <Avatar name={item.name} />
                            <View className="flex-1">
                                <Text numberOfLines={1} className="font-pretendard-bold text-[14px] text-ink">{item.name}</Text>
                                <Text numberOfLines={1} className="mt-[3px] font-pretendard text-[11px] text-muted">
                                    {subText(item, '연결')}
                                </Text>
                            </View>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`${item.name} 제거`}
                                disabled={busy}
                                onPress={() => setRemoving(item)}
                                className="h-[32px] justify-center rounded-full border border-[#F3C1C1] bg-surface px-[13px] active:bg-[#FFF2F2]"
                            >
                                <Text className="font-pretendard-semibold text-[12px] text-[#E2453D]">제거</Text>
                            </Pressable>
                        </View>
                    ))}
                    {approved.length === 0 && <Empty>연결된 보호자가 없어요.</Empty>}
                    {approved.length > PREVIEW_COUNT && (
                        <MoreButton open={expanded.approved} onPress={() => setExpanded((s) => ({ ...s, approved: !s.approved }))} />
                    )}
                </Section>

                <Section
                    title="보호자 등록 요청"
                    badge={`새 요청 ${pending.length}`}
                    description="수락하면 보호자가 임신 기록을 함께 볼 수 있어요."
                >
                    {shownPending.map((item) => (
                        <View key={item.id} className="h-[64px] flex-row items-center gap-[12px] rounded-[12px] border border-line-strong bg-surface pl-[7px] pr-[8px]">
                            <Avatar name={item.name} pending />
                            <View className="flex-1">
                                <Text numberOfLines={1} className="font-pretendard-bold text-[14px] text-ink">{item.name}</Text>
                                <Text numberOfLines={1} className="mt-[3px] font-pretendard text-[11px] text-muted">
                                    {item.names.join(', ') || '연결 요청'}
                                </Text>
                            </View>
                            <View className="flex-row gap-[6px]">
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel={`${item.name} 거절`}
                                    disabled={busy}
                                    onPress={() => decision.mutate({ id: item.id, action: 'reject' })}
                                    className="h-[32px] justify-center rounded-full border border-outline bg-surface px-[12px] active:bg-field"
                                >
                                    <Text className="font-pretendard-semibold text-[12px] text-ink">거절</Text>
                                </Pressable>
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel={`${item.name} 수락`}
                                    disabled={busy}
                                    onPress={() => decision.mutate({ id: item.id, action: 'accept' })}
                                    className="h-[32px] justify-center rounded-full bg-brand px-[12px] active:opacity-80"
                                >
                                    <Text className="font-pretendard-bold text-[12px] text-white">수락</Text>
                                </Pressable>
                            </View>
                        </View>
                    ))}
                    {pending.length === 0 && <Empty dashed>새로운 요청이 없어요.</Empty>}
                    {pending.length > PREVIEW_COUNT && (
                        <MoreButton open={expanded.pending} onPress={() => setExpanded((s) => ({ ...s, pending: !s.pending }))} />
                    )}
                </Section>

                <View className="rounded-[16px] border border-line-strong bg-surface px-[16px] pb-[14px] pt-[20px]">
                    <Text className="font-pretendard-bold text-[17px] text-ink">보호자 초대 코드</Text>
                    <Text className="mt-[6px] font-pretendard text-[12px] text-body">
                        이 코드를 보호자에게 공유하면 나와 연결할 수 있어요.
                    </Text>
                    <View className="mt-[14px] h-[86px] items-center justify-center gap-[6px] rounded-[12px] border-[1.5px] border-dashed border-[#34C9A2] bg-mint-soft">
                        <Text className="font-pretendard-medium text-[11px] text-brand-deep">나의 초대 코드</Text>
                        <Text selectable className="font-pretendard-extrabold text-[26px] tracking-[2px] text-ink">
                            {profile.user_code}
                        </Text>
                    </View>
                    <View className="mt-[12px] flex-row gap-[8px]">
                        <Pressable
                            accessibilityRole="button"
                            onPress={() => void shareCode(profile.user_code)}
                            className="h-[42px] flex-1 items-center justify-center rounded-full border-[1.5px] border-[#D6D9DD] bg-surface active:bg-field"
                        >
                            <Text className="font-pretendard-bold text-[13px] text-ink">코드 공유</Text>
                        </Pressable>
                        <Pressable
                            accessibilityRole="button"
                            // 서버에 초대 코드 재발급 API 가 아직 없습니다.
                            onPress={() => showToast('초대 코드 재발급은 준비 중이에요.')}
                            className="h-[42px] flex-1 items-center justify-center rounded-full bg-brand-deep active:opacity-80"
                        >
                            <Text className="font-pretendard-bold text-[13px] text-white">코드 재발급</Text>
                        </Pressable>
                    </View>
                </View>

                <HelpBanner />
            </ScrollView>
        );
    }

    return (
        <View className="flex-1 items-center bg-white">
            <View
                className="flex-1 bg-white"
                style={{ width: '100%', maxWidth: layout.maxWidth, paddingTop: insets.top }}
            >
                <AppHeader title="보호자 관리" />
                {renderBody()}
                <Toast />
            </View>

            <Modal transparent animationType="fade" visible={removing !== null} onRequestClose={() => setRemoving(null)}>
                <Pressable onPress={() => setRemoving(null)} className="flex-1 items-center justify-center bg-scrim">
                    <Pressable className="w-[296px] rounded-[18px] bg-surface px-[20px] pb-[16px] pt-[24px]">
                        <Text className="text-center font-pretendard-bold text-[17px] text-ink">
                            {removing?.name}님을 제거할까요?
                        </Text>
                        <Text className="mt-[8px] text-center font-pretendard text-[13px] leading-[20px] text-body">
                            제거하면 더 이상 임신 기록을 함께 볼 수 없어요.
                        </Text>
                        <View className="mt-[20px] flex-row gap-[8px]">
                            <Pressable
                                accessibilityRole="button"
                                onPress={() => setRemoving(null)}
                                className="h-[44px] flex-1 items-center justify-center rounded-[12px] bg-field"
                            >
                                <Text className="font-pretendard-semibold text-[14px] text-ink">취소</Text>
                            </Pressable>
                            <Pressable
                                accessibilityRole="button"
                                onPress={() => {
                                    if (removing) decision.mutate({ id: removing.id, action: 'remove' });
                                    setRemoving(null);
                                }}
                                className="h-[44px] flex-1 items-center justify-center rounded-[12px] bg-[#E2453D]"
                            >
                                <Text className="font-pretendard-bold text-[14px] text-white">제거</Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>
        </View>
    );
}
