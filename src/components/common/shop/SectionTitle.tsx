import { Pressable, Text, View } from "react-native";

interface SectionTitleProps {
    title: string;
    description?: string;
    actionLabel?: string;  // 오른쪽 문구 (예: 전체 보기)
    onAction?: () => void;
}

// 섹션 제목 + 설명 (+ 오른쪽 이동 문구)
export default function SectionTitle({ title, description, actionLabel, onAction }: SectionTitleProps) {
    return (
        <View className="flex-row items-end justify-between">
            <View className="flex-1">
                <Text accessibilityRole="header" className="text-[20px] font-pretendard-bold leading-[30px] text-ink">{title}</Text>
                {!!description && <Text className="font-pretendard mt-[6px] text-[12px] text-muted">{description}</Text>}
            </View>
            {!!actionLabel && (
                <Pressable accessibilityRole="button" hitSlop={8} onPress={onAction}>
                    <Text className="font-pretendard text-[12px] text-muted">{actionLabel}</Text>
                </Pressable>
            )}
        </View>
    );
}
