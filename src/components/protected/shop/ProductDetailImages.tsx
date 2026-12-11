import DetailImage from "@/components/common/shop/DetailImage";
import { isShopVideo } from "@/lib/shop/shopImage";
import { cn } from "@/lib/utils";
import { Ionicons } from "@expo/vector-icons";
import { memo, useState } from "react";
import { Pressable, Text, View } from "react-native";

const FIRST = 3; // 처음에 보여 줄 장수
const MINT = "#00C7A7";

// 상품 설명 이미지: 처음에는 일부만 보여 주고 "더보기"를 누르면 전부 펼칩니다. GIF 는 누르면 한 번에 하나만 재생합니다.
// memo: 수량이나 옵션을 바꿀 때 이 구역은 다시 그리지 않습니다.
function ProductDetailImages({ images }: { images: string[] }) {
    const [open, setOpen] = useState(false);
    const [playing, setPlaying] = useState<string | null>(null);

    if (images.length === 0) return null;
    // 영상이 있는 상품은 펼치지 않아도 첫 영상까지 보이게 합니다.
    const collapsedCount = Math.max(FIRST, images.findIndex(isShopVideo) + 1);
    const toggle = () => {
        setOpen(!open);
        setPlaying(null);
    };

    return (
        <View className="mt-[48px] px-[16px]">
            {/* 설명 이미지는 간격 없이 이어 붙여 한 장처럼 보여 줍니다. */}
            {images.slice(0, open ? images.length : collapsedCount).map((uri) => <DetailImage key={uri} uri={uri} playing={playing === uri} onPlay={setPlaying} />)}
            {images.length > collapsedCount && (
                // 접혀 있을 때는 민트 테두리와 글자, 펼치면 버튼 전체가 민트색입니다.
                <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    onPress={toggle}
                    className={cn("mt-[16px] h-[48px] flex-row items-center justify-center gap-[6px] rounded-full border border-[#00C7A7] active:opacity-80", open ? "bg-[#00C7A7]" : "bg-white")}
                >
                    <Text className={cn("text-[14px] font-pretendard-bold", open ? "text-white" : "text-[#00C7A7]")}>{open ? "접기" : "더보기"}</Text>
                    <Ionicons name={open ? "chevron-up" : "chevron-down"} size={16} color={open ? "#FFFFFF" : MINT} />
                </Pressable>
            )}
        </View>
    );
}

export default memo(ProductDetailImages);
