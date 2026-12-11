import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { ENDED_PREGNANCIES_HREF } from '@/lib/protected/pregnancy/ended';
import { colors } from '@/styles/tokens';

/** 산모 홈의 "종료된 임신 기록 보기". 누르면 종료된 임신 모아보기로 이동합니다. */
export default function EndedPregnanciesEntry() {
    return (
        <Pressable
            accessibilityRole="button"
            onPress={() => router.push(ENDED_PREGNANCIES_HREF)}
            className="flex-row items-center gap-[14px] rounded-[20px] bg-surface p-[16px] active:opacity-70"
        >
            <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-mint">
                <Ionicons name="folder-open-outline" size={20} color={colors['brand-deep']} />
            </View>
            <View className="flex-1">
                <Text className="font-pretendard-bold text-[15px] text-ink">종료된 임신 기록 보기</Text>
                <Text className="mt-[4px] font-pretendard text-[12px] text-muted">지난 임신의 기록을 모아서 볼 수 있어요</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
        </Pressable>
    );
}
