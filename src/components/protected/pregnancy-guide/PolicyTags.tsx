import { Text, View } from 'react-native';

import { CATEGORY_TAG, deadlineBadge, isNewPolicy } from '@/lib/protected/pregnancy-guide/support-format';
import type { SupportPolicyItem } from '@/types/support/support.type';

/** 분류 태그, 담당 기관, NEW·마감 임박 표시 한 줄 */
export default function PolicyTags({ policy }: { policy: SupportPolicyItem }) {
    const tag = CATEGORY_TAG[policy.category];
    const deadline = deadlineBadge(policy.applyEndDate);

    return (
        <View className="flex-row items-center gap-[8px]">
            <View className="rounded-[6px] px-[8px] py-[4px]" style={{ backgroundColor: tag.bg }}>
                <Text className="font-pretendard-bold text-[11px]" style={{ color: tag.color }}>{tag.label}</Text>
            </View>
            <Text numberOfLines={1} className="shrink font-pretendard text-[11.5px] text-muted">{policy.agency}</Text>
            {isNewPolicy(policy.sourceCreatedAt) && <Text className="font-pretendard-bold text-[11px] text-[#F05A5A]">NEW</Text>}
            {deadline && (
                <View className="rounded-full bg-[#E25B4E] px-[7px] py-[2px]">
                    <Text className="font-pretendard-bold text-[10.5px] text-white">{deadline}</Text>
                </View>
            )}
        </View>
    );
}
