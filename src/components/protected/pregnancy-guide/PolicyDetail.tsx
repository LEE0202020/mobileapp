import { Ionicons } from '@expo/vector-icons';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/api/client';
import Loading from '@/components/common/Loading';
import PullToRefresh from '@/components/common/PullToRefresh';
import PolicyTags from '@/components/protected/pregnancy-guide/PolicyTags';
import { useSupportPolicy } from '@/hooks/protected/pregnancy-guide/useSupportPolicies';
import { periodText } from '@/lib/protected/pregnancy-guide/support-format';
import { colors } from '@/styles/tokens';

// 외부에서 받은 주소라 웹 주소만 엽니다.
const isWebUrl = (url: string | null): url is string => url !== null && /^https?:\/\//i.test(url);

function open(url: string) {
    Linking.openURL(url).catch(() => Alert.alert('안내', '링크를 열지 못했어요.'));
}

/** 지원 정책 상세 내용과 하단 링크 버튼 */
export default function PolicyDetail({ policyId }: { policyId: number }) {
    const insets = useSafeAreaInsets();
    const valid = Number.isInteger(policyId) && policyId > 0;
    const { data: policy, error, isPending, refetch } = useSupportPolicy(policyId, valid);

    if (valid && isPending) return <Loading />;
    if (!policy) {
        const notFound = !valid || (error instanceof ApiError && error.status === 404);
        return (
            <View className="items-center px-[24px] py-[48px]">
                <Text className="text-center font-pretendard text-[14px] text-muted">
                    {notFound ? '종료되었거나 없는 지원 정책이에요.' : error?.message}
                </Text>
                {!notFound && (
                    <Pressable accessibilityRole="button" onPress={() => void refetch()} className="mt-[16px] rounded-full bg-brand px-[24px] py-[10px]">
                        <Text className="font-pretendard-bold text-[13px] text-white">다시 시도</Text>
                    </Pressable>
                )}
            </View>
        );
    }

    // 값이 없는 항목은 보여 주지 않습니다.
    const sections = [
        ['지원 내용', policy.content ?? policy.summary],
        ['지원 대상', policy.target],
        ['선정 기준', policy.eligibility],
        ['신청 방법', policy.applyMethod],
    ].filter((row): row is [string, string] => Boolean(row[1]));
    const rows = [
        ['신청 기간', periodText(policy)],
        ['담당 기관', policy.agency],
        ['문의처', policy.contact],
    ].filter((row): row is [string, string] => Boolean(row[1]));
    const { sourceUrl, applyUrl } = policy;
    const hasSource = isWebUrl(sourceUrl);
    const hasApply = isWebUrl(applyUrl);

    return (
        <View className="flex-1">
            <ScrollView refreshControl={<PullToRefresh />} contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
                <View className="px-[4px]">
                    <PolicyTags policy={policy} />
                    <Text className="mt-[12px] font-pretendard-bold text-[21px] leading-[29px] text-ink">{policy.title}</Text>
                    {policy.summary && <Text className="mt-[8px] font-pretendard text-[13px] leading-[20px] text-muted">{policy.summary}</Text>}
                </View>

                <View className="mt-[16px] flex-row items-center gap-[8px] rounded-[14px] bg-surface px-[16px] py-[14px]">
                    <Ionicons name="calendar-outline" size={15} color={colors.brand} />
                    <Text className="font-pretendard text-[12.5px] text-muted">신청 기간</Text>
                    <Text numberOfLines={1} className="flex-1 font-pretendard-bold text-[12.5px] text-ink">{periodText(policy)}</Text>
                </View>

                <View className="mt-[24px] gap-[12px]">
                    {sections.map(([title, content]) => (
                        <View key={title} className="rounded-[16px] bg-surface p-[18px]">
                            <Text className="font-pretendard-bold text-[12px] text-brand-deep">{title}</Text>
                            <Text selectable className="mt-[8px] font-pretendard text-[14px] leading-[23px] text-ink">{content}</Text>
                        </View>
                    ))}
                </View>

                <View className="mt-[20px] gap-[18px] px-[18px]">
                    {rows.map(([title, content]) => (
                        <View key={title} className="flex-row">
                            <Text className="w-[72px] font-pretendard text-[13px] leading-[20px] text-muted">{title}</Text>
                            <Text selectable className="flex-1 font-pretendard text-[13px] leading-[20px] text-ink">{content}</Text>
                        </View>
                    ))}
                </View>

                <Text className="mt-[24px] px-[4px] font-pretendard text-[11.5px] leading-[18px] text-faint">
                    수집 자료를 바탕으로 정리한 정보입니다. 지원 조건과 최신 내용은 원문에서 확인해 주세요.
                </Text>
            </ScrollView>

            {(hasSource || hasApply) && (
                <View
                    className="flex-row gap-[8px] border-t border-line-strong bg-surface px-[16px] pt-[12px]"
                    style={{ paddingBottom: 12 + insets.bottom }}
                >
                    {hasSource && (
                        <Pressable
                            accessibilityRole="link"
                            onPress={() => open(sourceUrl)}
                            className={`h-[52px] items-center justify-center rounded-[14px] bg-field px-[30px] active:opacity-70 ${hasApply ? '' : 'flex-1'}`}
                        >
                            <Text className="font-pretendard-bold text-[14px] text-body">원문 보기</Text>
                        </Pressable>
                    )}
                    {hasApply && (
                        <Pressable
                            accessibilityRole="link"
                            onPress={() => open(applyUrl)}
                            className="h-[52px] flex-1 items-center justify-center rounded-[14px] bg-brand active:opacity-80"
                        >
                            <Text className="font-pretendard-bold text-[15px] text-white">공식 신청 사이트</Text>
                        </Pressable>
                    )}
                </View>
            )}
        </View>
    );
}
