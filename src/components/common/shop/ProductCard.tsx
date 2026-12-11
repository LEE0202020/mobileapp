import { getCategoryLabel } from "@/enums/shop/category.enum";
import { SHOP_ROUTE } from "@/lib/shop/shopRoutes";
import { formatWon } from "@/lib/shop/shopFormat";
import { cn } from "@/lib/utils";
import { ProductDTO } from "@/types/shop/product.type";
import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { Pressable, Text, View } from "react-native";
import AddCartButton from "./AddCartButton";
import Badge from "./Badge";
import LikeButton from "./LikeButton";
import ProductImage from "./ProductImage";

interface ProductCardProps {
    product: ProductDTO;
    rankLabel?: string;        // 순위 배지 글자 (예: "TOP 1", "04")
    featured?: boolean;        // 1위처럼 강조하는 민트 배지
    large?: boolean;           // 한 줄을 모두 쓰는 큰 카드
    showLabel?: boolean;       // true 면 판매처, false 면 분류 이름
    showDescription?: boolean; // 한 줄 설명
    showOriginal?: boolean;    // 할인 전 가격
    showRating?: boolean;      // 별점과 무료배송
    showCartButton?: boolean;  // 장바구니 담기 버튼
    className?: string;
}

export default function ProductCard({
    product,                  // 상품 정보
    rankLabel,
    featured = false,
    large = false,
    showLabel = true,
    showDescription = false,
    showOriginal = false,
    showRating = false,
    showCartButton = false,
    className,
}: ProductCardProps) {
    const { id, name, seller, category, imageUrl, description, price, originalPrice, discountRate, rating, reviewCount, isFreeShipping, isLiked } = product;

    return (
        <View className={cn("relative flex-col", className)}>
            {/* 카드 전체를 누르면 상세 화면으로 이동 */}
            <Link href={SHOP_ROUTE.product(id)} asChild>
                <Pressable accessibilityRole="link" accessibilityLabel={name} className="flex-col">
                    <ProductImage uri={imageUrl} alt={name} className="rounded-[14px]">
                        {rankLabel && (
                            <View className={cn("absolute left-0 top-0 h-[28px] justify-center rounded-br-[14px] rounded-tl-[14px] px-[12px]", featured ? "bg-brand" : "bg-white")}>
                                <Text className={cn("text-[11px] font-pretendard-bold", featured ? "text-white" : "text-brand")}>{rankLabel}</Text>
                            </View>
                        )}
                    </ProductImage>

                    {/* showLabel true면 판매처, false면 분류 이름 */}
                    <Text className={cn("mt-[16px] text-[11px] font-pretendard-semibold", showLabel ? "text-brand" : "text-muted")}>{showLabel ? seller : getCategoryLabel(category)}</Text>
                    <Text numberOfLines={2} className={cn("mt-[6px] font-pretendard-bold text-ink", large ? "text-[20px]" : "text-[14px]")}>{name}</Text>
                    {showDescription && !!description && <Text numberOfLines={1} className="font-pretendard mt-[6px] text-[12px] text-muted">{description}</Text>}

                    {/* 가격: 할인율, 판매가, (선택) 할인 전 가격 */}
                    <View className="mt-[10px] flex-row flex-wrap items-baseline gap-x-[6px]">
                        {discountRate > 0 && <Text className={cn("font-pretendard-bold text-brand", large ? "text-[20px]" : "text-[14px]")}>{discountRate}%</Text>}
                        <Text className={cn("font-pretendard-bold text-ink", large ? "text-[20px]" : "text-[14px]")}>{formatWon(price)}</Text>
                        {showOriginal && originalPrice !== null && originalPrice > price && (
                            <Text className="font-pretendard text-[11px] text-muted line-through">{formatWon(originalPrice)}</Text>
                        )}
                    </View>

                    {showRating && (
                        <View className="mt-[6px] flex-col items-start gap-[10px]">
                            <View className="flex-row items-center gap-[4px]">
                                <Ionicons name="star" size={11} color="#6C7479" />
                                <Text className="font-pretendard text-[11px] text-muted">{rating.toFixed(1)} ({reviewCount})</Text>
                            </View>
                            {isFreeShipping && <Badge className="h-[20px] rounded-[6px]">무료배송</Badge>}
                        </View>
                    )}
                </Pressable>
            </Link>
            <LikeButton productId={id} isLiked={isLiked} className="absolute right-[10px] top-[10px] h-[34px] w-[34px] rounded-full bg-white/90" />
            {showCartButton && <AddCartButton productId={id} className="mt-[16px]" />}
        </View>
    );
}
