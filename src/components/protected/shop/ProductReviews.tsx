import Loading from "@/components/common/Loading";
import ShopPagination from "@/components/common/shop/ShopPagination";
import StarRating from "@/components/common/shop/StarRating";
import { useReviews } from "@/hooks/shop-cart/useProducts";
import { formatDate } from "@/lib/shop/shopFormat";
import { toShopImageSource } from "@/lib/shop/shopImage";
import { SHOP_ROUTE } from "@/lib/shop/shopRoutes";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Image, Pressable, Text, View } from "react-native";

// 상품 리뷰: 평점 요약(보라 상자) + 리뷰 목록 + 쪽 번호
export default function ProductReviews({ productId }: { productId: number }) {
    const [page, setPage] = useState(1);
    const { data, isLoading, isError } = useReviews(productId, page);
    const summary = data?.summary;
    const reviews = data?.reviews.items ?? [];
    const max = Math.max(1, ...Object.values(summary?.distribution ?? {}));

    // 리뷰는 구매한 주문에서만 쓸 수 있어, 주문 내역으로 안내합니다.
    const write = () => Alert.alert("리뷰 작성", "구매한 상품은 주문 내역에서 리뷰를 작성할 수 있어요.", [{ text: "닫기", style: "cancel" }, { text: "주문 내역 보기", onPress: () => router.push(SHOP_ROUTE.orderHistory) }]);

    return (
        <View>
            <Text accessibilityRole="header" className="text-[20px] font-pretendard-bold text-ink">함께 써본 엄마들의 이야기</Text>
            <View className="mt-[16px] flex-row items-center justify-between">
                <Text className="font-pretendard text-[12px] text-muted">리뷰 {summary?.totalCount ?? 0}</Text>
                <Pressable accessibilityRole="button" onPress={write} className="h-[36px] items-center justify-center rounded-full border border-brand px-[16px]"><Text className="text-[12px] font-pretendard-bold text-brand-deep">리뷰 작성</Text></Pressable>
            </View>

            {summary && (
                <View className="mt-[20px] flex-row items-center gap-[20px] rounded-[26px] bg-[#6D4FD9] px-[16px] py-[24px]">
                    <View className="items-center">
                        <Text className="text-[34px] font-pretendard-extrabold text-white">{summary.average.toFixed(1)}</Text>
                        <StarRating rating={summary.average} size={12} color="#FFEC6B" />
                        <Text className="font-pretendard mt-[10px] text-[10px] text-white/80">{summary.totalCount}개의 소중한 리뷰</Text>
                    </View>
                    <View className="flex-1 gap-[6px]">
                        {[5, 4, 3, 2, 1].map((score) => {
                            const count = summary.distribution[score] ?? 0;
                            return (
                                <View key={score} className="flex-row items-center gap-[10px]">
                                    <Text className="font-pretendard w-[20px] text-[10px] text-white">{score}점</Text>
                                    <View className="h-[6px] flex-1 overflow-hidden rounded-full bg-white/30"><View className="h-full rounded-full bg-brand" style={{ width: `${(count / max) * 100}%` }} /></View>
                                    <Text className="font-pretendard w-[24px] text-right text-[10px] text-white">{count}</Text>
                                </View>
                            );
                        })}
                    </View>
                </View>
            )}

            {isLoading && <Loading />}
            {isError && <Text className="font-pretendard py-[32px] text-center text-[13px] text-muted">리뷰를 불러오지 못했어요.</Text>}
            {!isLoading && !isError && reviews.length === 0 && <Text className="font-pretendard py-[40px] text-center text-[13px] text-muted">아직 작성된 리뷰가 없어요.</Text>}
            {reviews.map((review) => (
                <View key={review.id} className="border-b border-line-strong py-[24px]">
                    <View className="flex-row items-center justify-between">
                        <StarRating rating={review.rating} size={13} color="#FFD43B" />
                        <Text className="font-pretendard text-[10px] text-muted">{formatDate(review.createdAt)}</Text>
                    </View>
                    <Text className="font-pretendard mt-[6px] text-[10px] text-muted">{review.author}{review.isMine ? " · 내 리뷰" : ""}</Text>
                    <Text className="mt-[16px] text-[14px] font-pretendard-bold text-ink">{review.title}</Text>
                    <Text className="font-pretendard mt-[10px] text-[12px] leading-[19px] text-muted">{review.content}</Text>
                    {review.photos.length > 0 && (
                        <View className="mt-[16px] flex-row gap-[10px]">
                            {review.photos.map((photo) => <Image key={photo} source={toShopImageSource(photo)} className="h-[70px] w-[70px] rounded-[12px] bg-[#F5F1EB]" />)}
                        </View>
                    )}
                    {!!review.option && <Text className="font-pretendard mt-[16px] text-[10px] text-muted">선택 옵션 · <Text className="font-pretendard text-ink">{review.option}</Text></Text>}
                </View>
            ))}
            <ShopPagination page={page} totalPages={data?.reviews.total_pages ?? 1} onChange={setPage} />
        </View>
    );
}
