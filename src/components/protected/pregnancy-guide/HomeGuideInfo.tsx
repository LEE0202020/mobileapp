import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import Loading from '@/components/common/Loading';
import PolicyCard from '@/components/protected/pregnancy-guide/PolicyCard';
import { useLatestPolicies } from '@/hooks/protected/pregnancy-guide/useSupportPolicies';

const HOME_COUNT = 3;

/** 홈의 "새로 올라온 임신·지원 정보". 가장 최근 정책 3건을 보여 줍니다. */
export default function HomeGuideInfo() {
    const latest = useLatestPolicies(HOME_COUNT);
    const [openId, setOpenId] = useState<number | null>(null);
    const policies = latest.data?.items ?? [];

    return (
        <View className="rounded-[20px] bg-surface px-[16px] pb-[6px] pt-[24px]">
            <View className="flex-row items-center justify-between">
                <Text className="font-pretendard-bold text-[17px] text-ink">새로 올라온 임신·지원 정보</Text>
                <Pressable accessibilityRole="link" hitSlop={8} onPress={() => router.push('/pregnancy-guide' as Href)}>
                    <Text className="font-pretendard-bold text-[12px] text-brand-deep">전체 보기 ›</Text>
                </Pressable>
            </View>
            <Text className="mt-[6px] font-pretendard text-[12px] text-muted">최근 업데이트된 정보와 혜택을 모았어요</Text>

            {latest.isPending && <Loading />}
            {latest.isError && !latest.data && (
                <Pressable accessibilityRole="button" onPress={() => void latest.refetch()} className="items-center py-[28px]">
                    <Text className="text-center font-pretendard text-[13px] text-muted">{latest.error.message} 다시 시도</Text>
                </Pressable>
            )}
            {latest.data && policies.length === 0 && (
                <Text className="py-[28px] text-center font-pretendard text-[13px] text-muted">아직 올라온 정보가 없어요.</Text>
            )}
            {policies.map((policy, index) => (
                <View key={policy.id} className={index ? 'border-t border-line-strong' : ''}>
                    <PolicyCard
                        policy={policy}
                        open={openId === policy.id}
                        onToggle={() => setOpenId(openId === policy.id ? null : policy.id)}
                    />
                </View>
            ))}
        </View>
    );
}
