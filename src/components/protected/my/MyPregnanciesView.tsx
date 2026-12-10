import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getMyDashboardApi, requestGuardianApi } from '@/api/user/user.api';
import AppHeader from '@/components/common/AppHeader';
import ErrorComponent from '@/components/common/ErrorComponent';
import Loading from '@/components/common/Loading';
import PullToRefresh from '@/components/common/PullToRefresh';
import Toast, { showToast } from '@/components/protected/community/Toast';
import HelpBanner from '@/components/protected/facilities/HelpBanner';
import { useDefaultMother } from '@/hooks/pregnancy/useDefaultMother';
import { shouldRetry } from '@/lib/query';
import { colors, layout } from '@/styles/tokens';
import type { MyDashboard } from '@/types/user/user.type';

const DASHBOARD_KEY = ['my-dashboard'];
/** "더보기" 전에 보여 줄 항목 수 */
const PREVIEW_COUNT = 2;
const CODE_MAX_LENGTH = 20;

type Linked = MyDashboard['linked'][number];

/** 이번 화면에서 보낸 연결 요청. 서버가 보낸 요청 목록을 내려 주지 않아 화면에서만 보관합니다. */
interface SentRequest {
    code: string;
    requestedAt: string;
}

const formatDate = (value: string | null) => (value ? value.slice(0, 10).replaceAll('-', '.') : '');
const today = () => new Date().toISOString().slice(0, 10).replaceAll('-', '.');
const motherTitle = (item: Linked) => (item.pregnancy.names[0] ? `${item.pregnancy.names[0]} 엄마` : `${item.name}님`);

function Section({
    title,
    badge,
    badgeTone = 'mint',
    description,
    children,
}: {
    title: string;
    badge: string;
    badgeTone?: 'mint' | 'amber';
    description: string;
    children: ReactNode;
}) {
    return (
        <View className="rounded-[16px] border border-line-strong bg-surface px-[16px] pb-[16px] pt-[20px]">
            <View className="flex-row items-center justify-between">
                <Text className="font-pretendard-bold text-[17px] text-ink">{title}</Text>
                <View className={`rounded-[12px] px-[9px] py-[5px] ${badgeTone === 'amber' ? 'bg-[#FFF1CC]' : 'bg-mint'}`}>
                    <Text
                        className={`font-pretendard-bold text-[12px] ${badgeTone === 'amber' ? 'text-[#D39400]' : 'text-brand-deep'}`}
                    >
                        {badge}
                    </Text>
                </View>
            </View>
            <Text className="mt-[5px] font-pretendard text-[12px] text-body">{description}</Text>
            <View className="mt-[12px] gap-[10px]">{children}</View>
        </View>
    );
}

function Avatar({ name }: { name: string }) {
    return (
        <View className="h-[32px] w-[32px] items-center justify-center rounded-full bg-mint">
            <Text className="font-pretendard-bold text-[13px] text-brand-deep">{name.charAt(0)}</Text>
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

function StatusChip({ approved }: { approved: boolean }) {
    return (
        <View className={`flex-row items-center gap-[5px] rounded-full px-[11px] py-[6px] ${approved ? 'bg-mint' : 'bg-[#FFF1CC]'}`}>
            <View className={`h-[5px] w-[5px] rounded-full ${approved ? 'bg-brand-deep' : 'bg-[#D39400]'}`} />
            <Text className={`font-pretendard-bold text-[12px] ${approved ? 'text-brand-deep' : 'text-[#D39400]'}`}>
                {approved ? '승인' : '대기 중'}
            </Text>
        </View>
    );
}

/** 산모 관리: 연결된 산모, 내가 보낸 연결 요청, 산모 코드 입력 */
export default function MyPregnanciesView() {
    const insets = useSafeAreaInsets();
    const queryClient = useQueryClient();
    const [expanded, setExpanded] = useState({ linked: false, sent: false });
    const [code, setCode] = useState('');
    const [sent, setSent] = useState<SentRequest[]>([]);

    const dashboard = useQuery({
        queryKey: DASHBOARD_KEY,
        queryFn: ({ signal }) => getMyDashboardApi(signal),
        retry: shouldRetry,
    });

    const request = useMutation({
        mutationFn: (inviteCode: string) => requestGuardianApi(inviteCode),
        onSuccess: async (_, inviteCode) => {
            setSent((list) => [{ code: inviteCode, requestedAt: today() }, ...list]);
            setCode('');
            await queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY });
            showToast('산모에게 연결 요청을 보냈어요');
        },
        onError: (error) => showToast(error.message),
    });

    const { defaultPregnancyId, setDefaultMother } = useDefaultMother();
    const chooseDefault = (item: Linked) =>
        setDefaultMother(item.pregnancy.id)
            .then(() => showToast(`${motherTitle(item)}, 기본 산모로 설정했어요`))
            .catch(() => showToast('기본 산모를 저장하지 못했어요.'));

    const trimmed = code.trim();
    const canSubmit = trimmed.length > 0 && !request.isPending;

    function renderBody(): ReactNode {
        if (dashboard.isPending) return <Loading />;
        if (dashboard.isError || !dashboard.data) {
            return (
                <ErrorComponent
                    message={dashboard.error?.message ?? '산모 정보를 불러오지 못했어요.'}
                    onRetry={() => void dashboard.refetch()}
                />
            );
        }

        const { linked } = dashboard.data;
        const shownLinked = expanded.linked ? linked : linked.slice(0, PREVIEW_COUNT);
        const shownSent = expanded.sent ? sent : sent.slice(0, PREVIEW_COUNT);

        return (
            <ScrollView
                refreshControl={<PullToRefresh />}
                contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 + insets.bottom }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <Section
                    title="산모 전체 보기"
                    badge={`연결됨 ${linked.length}`}
                    description="나와 연결된 산모를 한눈에 확인할 수 있어요."
                >
                    {shownLinked.map((item) => (
                        <View key={item.id} className="h-[62px] flex-row items-center gap-[8px] rounded-[12px] bg-field pr-[8px]">
                            {/* 카드를 누르면 기록을 봅니다. 기본 설정 버튼은 버튼끼리 겹치지 않게 옆에 둡니다. */}
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`${motherTitle(item)} 기록 보기`}
                                onPress={() => router.push(`/pregnancies/${item.pregnancy.id}` as Href)}
                                className="flex-1 flex-row items-center gap-[12px] self-stretch pl-[10px] active:opacity-60"
                            >
                                <Avatar name={motherTitle(item)} />
                                <View className="flex-1">
                                    <Text numberOfLines={1} className="font-pretendard-bold text-[14px] text-ink">
                                        {motherTitle(item)}
                                    </Text>
                                    <Text numberOfLines={1} className="mt-[3px] font-pretendard text-[11px] text-muted">
                                        {[item.name, formatDate(item.approved_at) && `${formatDate(item.approved_at)} 연결`]
                                            .filter(Boolean)
                                            .join(' · ')}
                                    </Text>
                                </View>
                            </Pressable>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`${motherTitle(item)} 기본 산모로 설정`}
                                accessibilityState={{ selected: item.pregnancy.id === defaultPregnancyId }}
                                disabled={item.pregnancy.id === defaultPregnancyId}
                                onPress={() => void chooseDefault(item)}
                                className={`h-[32px] justify-center rounded-full border-[1.5px] px-[11px] active:opacity-70 ${item.pregnancy.id === defaultPregnancyId ? 'border-brand-deep bg-brand-deep' : 'border-outline bg-surface'}`}
                            >
                                <Text
                                    className={`font-pretendard-bold text-[12px] ${item.pregnancy.id === defaultPregnancyId ? 'text-white' : 'text-body'}`}
                                >
                                    {item.pregnancy.id === defaultPregnancyId ? '★ 기본' : '기본 설정'}
                                </Text>
                            </Pressable>
                        </View>
                    ))}
                    {linked.length === 0 && <Empty>연결된 산모가 없어요.</Empty>}
                    {linked.length > PREVIEW_COUNT && (
                        <MoreButton open={expanded.linked} onPress={() => setExpanded((s) => ({ ...s, linked: !s.linked }))} />
                    )}
                </Section>

                <Section
                    title="내가 보낸 연결 요청"
                    badge={`대기 중 ${sent.length}`}
                    badgeTone="amber"
                    description="산모가 수락하면 임신 기록을 함께 볼 수 있어요."
                >
                    {shownSent.map((item) => (
                        <View
                            key={`${item.code}-${item.requestedAt}`}
                            className="h-[64px] flex-row items-center gap-[12px] rounded-[12px] border border-line-strong bg-surface pl-[10px] pr-[10px]"
                        >
                            <Avatar name="산" />
                            <View className="flex-1">
                                <Text numberOfLines={1} className="font-pretendard-bold text-[14px] text-ink">
                                    산모 코드 {item.code}
                                </Text>
                                <Text numberOfLines={1} className="mt-[3px] font-pretendard text-[11px] text-muted">
                                    {item.requestedAt} 요청
                                </Text>
                            </View>
                            <StatusChip approved={false} />
                        </View>
                    ))}
                    {sent.length === 0 && <Empty dashed>대기 중인 요청이 없어요.</Empty>}
                    {sent.length > PREVIEW_COUNT && (
                        <MoreButton open={expanded.sent} onPress={() => setExpanded((s) => ({ ...s, sent: !s.sent }))} />
                    )}
                </Section>

                <View className="rounded-[16px] border border-line-strong bg-surface px-[16px] pb-[16px] pt-[20px]">
                    <Text className="font-pretendard-bold text-[17px] text-ink">산모 코드 입력</Text>
                    <Text className="mt-[6px] font-pretendard text-[12px] text-body">
                        산모에게 받은 코드를 입력하면 연결 요청이 전송돼요.
                    </Text>
                    <View className="mt-[16px] flex-row items-center gap-[3px]">
                        <Text className="font-pretendard-bold text-[14px] text-ink">산모 코드</Text>
                        <Text className="font-pretendard-bold text-[14px] text-brand-deep">*</Text>
                    </View>
                    <View className="mt-[10px] h-[48px] flex-row items-center rounded-[12px] border border-outline bg-field px-[14px]">
                        <TextInput
                            value={code}
                            onChangeText={(text) => setCode(text.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                            placeholder="예) A1B2C3-D4E5F6"
                            placeholderTextColor={colors.placeholder}
                            maxLength={CODE_MAX_LENGTH}
                            autoCapitalize="characters"
                            autoCorrect={false}
                            returnKeyType="send"
                            onSubmitEditing={() => canSubmit && request.mutate(trimmed)}
                            className="flex-1 font-pretendard text-[14px] text-ink"
                        />
                        <Text className="font-pretendard text-[12px] text-faint">
                            {code.length}/{CODE_MAX_LENGTH}
                        </Text>
                    </View>
                    <Text className="mt-[8px] font-pretendard text-[11px] text-body">영문 대문자와 숫자로 된 코드를 입력해 주세요.</Text>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ disabled: !canSubmit }}
                        disabled={!canSubmit}
                        onPress={() => request.mutate(trimmed)}
                        className={`mt-[14px] h-[48px] items-center justify-center rounded-full ${canSubmit ? 'bg-brand-deep active:opacity-80' : 'bg-disabled'}`}
                    >
                        <Text className="font-pretendard-bold text-[14px] text-white">
                            {request.isPending ? '요청 중…' : '연결 요청 보내기'}
                        </Text>
                    </Pressable>
                </View>

                <HelpBanner />
            </ScrollView>
        );
    }

    return (
        <View className="flex-1 items-center bg-white">
            <View className="flex-1 bg-white" style={{ width: '100%', maxWidth: layout.maxWidth, paddingTop: insets.top }}>
                <AppHeader title="연결된 산모" />
                {renderBody()}
                <Toast />
            </View>
        </View>
    );
}
