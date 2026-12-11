import { toShopImageSource } from "@/lib/shop/shopImage";
import { cn } from "@/lib/utils";
import { Image } from "expo-image";
import { View } from "react-native";

interface ProductImageProps {
    uri?: string | null;     // 서버가 준 사진 주소 (없으면 빈 칸)
    alt?: string;            // 스크린 리더용 설명
    className?: string;      // 크기·모서리 (기본은 정사각형)
    resizeMode?: "cover" | "contain";
    children?: React.ReactNode; // 사진 위에 올릴 배지·버튼
}

// 상품 사진 칸: 베이지 바탕의 둥근 정사각형
export default function ProductImage({ uri, alt, className, resizeMode = "cover", children }: ProductImageProps) {
    const source = toShopImageSource(uri);

    return (
        <View className={cn("aspect-square overflow-hidden rounded-[14px] bg-[#F5F1EB]", className)}>
            {source && <Image source={source} accessibilityLabel={alt} contentFit={resizeMode} style={{ width: "100%", height: "100%" }} />}
            {children}
        </View>
    );
}
