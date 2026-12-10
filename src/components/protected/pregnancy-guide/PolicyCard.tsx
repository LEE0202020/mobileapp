import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import Loading from '@/components/common/Loading';
import PolicyTags from '@/components/protected/pregnancy-guide/PolicyTags';
import { useSupportPolicy } from '@/hooks/protected/pregnancy-guide/useSupportPolicies';
import { colors } from '@/styles/tokens';
import type { SupportPolicyItem } from '@/types/support/support.type';

interface PolicyCardProps {
    policy: SupportPolicyItem;
    open: boolean;
    onToggle: () => void;
}

function Cell({ title, content }: { title: string; content: string }) {
    return (
        <View>
            <Text className="font-pretendard-bold text-[12px] text-brand-deep">{title}</Text>
            <Text numberOfLines={5} className="mt-[6px] font-pretendard text-[13px] leading-[20px] text-body">{content}</Text>
        </View>
    );
}

/** 지원 정책 1건. 누르면 지원 내용·지원 대상이 펼쳐지고, "자세히 보기"로 상세 화면에 갑니다. */
export default function PolicyCard({ policy, open, onToggle }: PolicyCardProps) {
    // 지원 대상은 상세 응답에만 있어 펼쳤을 때 불러옵니다.
    const detail = useSupportPolicy(policy.id, open);
    const content = detail.data?.content ?? detail.data?.summary;

    return (
        <View className="py-[18px]">
            <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                onPress={onToggle}
                className="active:opacity-70"
            >
                <PolicyTags policy={policy} />
                <View className="mt-[10px] flex-row items-center gap-[10px]">
                    <View className="min-w-0 flex-1">
                        <Text numberOfLines={2} className="font-pretendard-bold text-[15px] leading-[21px] text-ink">{policy.title}</Text>
                        {policy.summary && (
                            <Text numberOfLines={2} className="mt-[6px] font-pretendard text-[12.5px] leading-[19px] text-muted">{policy.summary}</Text>
                        )}
                    </View>
                    <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={open ? colors.brand : colors.faint} />
                </View>
            </Pressable>

            {open && (
                <View>
                    <View className="mt-[14px] gap-[14px] rounded-[14px] bg-canvas p-[16px]">
                        {detail.isPending && <Loading />}
                        {detail.isError && (
                            <Pressable accessibilityRole="button" onPress={() => void detail.refetch()}>
                                <Text className="font-pretendard text-[13px] text-muted">{detail.error.message} 다시 시도</Text>
                            </Pressable>
                        )}
                        {detail.data && (
                            <>
                                <Cell title="지원 내용" content={content || '공식 안내에서 확인해 주세요.'} />
                                <Cell title="지원 대상" content={detail.data.target || '공식 안내에서 확인해 주세요.'} />
                            </>
                        )}
                    </View>
                    <Pressable
                        accessibilityRole="link"
                        onPress={() => router.push(`/pregnancy-guide/support/${policy.id}` as Href)}
                        className="mt-[14px] h-[42px] flex-row items-center justify-center gap-[6px] rounded-[12px] border border-brand active:bg-mint"
                    >
                        <Text className="font-pretendard-bold text-[13px] text-brand-deep">자세히 보기</Text>
                        <Ionicons name="chevron-forward" size={13} color={colors['brand-deep']} />
                    </Pressable>
                </View>
            )}
        </View>
    );
}
