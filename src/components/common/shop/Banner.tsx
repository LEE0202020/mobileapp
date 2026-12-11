import { BennerToneEnum } from "@/enums/shop/common.enum";
import { cn } from "@/lib/utils";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import ProductImage from "./ProductImage";

// 배너 색: 배경, 작은 영문 글자, 제목·버튼 글자
const TONE = {
    [BennerToneEnum.YELLOW]: { box: "bg-[#FFEC6B]", eyebrow: "text-[#6C6A3D]", text: "text-[#1F2A27]", icon: "#1F2A27" },
    [BennerToneEnum.PURPLE]: { box: "bg-[#6D4FD9]", eyebrow: "text-white/80", text: "text-white", icon: "#FFFFFF" },
    [BennerToneEnum.MINT]: { box: "bg-brand", eyebrow: "text-white/80", text: "text-white", icon: "#FFFFFF" },
};

interface BannerProps {
    tone: BennerToneEnum;
    eyebrow: string;       // 위의 작은 영문 (예: HELLO, LITTLE ONE)
    title: string;         // 제목 (\n 으로 줄바꿈)
    action: string;        // 아래 이동 문구 (예: 차근차근 준비하기)
    imageUri?: string | null; // 오른쪽 상품 사진
    onPress: () => void;
}

// 홈의 이벤트 배너: 글은 왼쪽, 상품 사진은 오른쪽
export default function Banner({ tone, eyebrow, title, action, imageUri, onPress }: BannerProps) {
    const style = TONE[tone];

    return (
        <Pressable accessibilityRole="button" accessibilityLabel={title.replace("\n", " ")} onPress={onPress} className={cn("min-h-[168px] flex-row items-center rounded-[14px] px-[26px] py-[24px] active:opacity-90", style.box)}>
            <View className="flex-1 pr-[12px]">
                <Text className={cn("text-[10px] font-pretendard-semibold tracking-wide", style.eyebrow)}>{eyebrow}</Text>
                <Text className={cn("mt-[10px] text-[20px] font-pretendard-bold leading-[27px]", style.text)}>{title}</Text>
                <View className="mt-[16px] flex-row items-center gap-[4px]">
                    <Text className={cn("text-[12px] font-pretendard-bold", style.text)}>{action}</Text>
                    <Ionicons name="arrow-forward" size={13} color={style.icon} />
                </View>
            </View>
            <ProductImage uri={imageUri} className="h-[104px] w-[104px] rounded-[16px]" />
        </Pressable>
    );
}
