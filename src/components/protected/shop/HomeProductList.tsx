import Button from "@/components/common/shop/Button";
import ProductCard from "@/components/common/shop/ProductCard";
import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import { CATEGORY_LABEL, CategoryEnum } from "@/enums/shop/category.enum";
import { ButtonSizeEnum, ButtonVariantEnum } from "@/enums/shop/common.enum";
import { ProductSortEnum } from "@/enums/shop/product.enum";
import { useInfiniteProducts } from "@/hooks/shop-cart/useProducts";
import { cn } from "@/lib/utils";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ProductGrid } from "./HomeSections";

// 화면에 보이는 정렬 이름 (서버 기본 추천 정렬은 인기순입니다)
const SORT_LABEL: Record<ProductSortEnum, string> = {
    [ProductSortEnum.POPULAR]: "추천순",
    [ProductSortEnum.LATEST]: "최신순",
    [ProductSortEnum.PRICE_LOW]: "낮은 가격순",
    [ProductSortEnum.PRICE_HIGH]: "높은 가격순",
};

interface HomeProductListProps {
    category: CategoryEnum;
    keyword: string;
    onClearKeyword: () => void;
}

// 고른 분류(또는 검색어)의 상품: 개수·정렬 + 상품 격자 + 더 보기
export default function HomeProductList({ category, keyword, onClearKeyword }: HomeProductListProps) {
    const [sort, setSort] = useState<ProductSortEnum>(ProductSortEnum.POPULAR);
    const [sortOpen, setSortOpen] = useState(false);
    const query = useInfiniteProducts({ category, keyword: keyword || undefined, sort });

    const products = query.data?.pages.flatMap((page) => page.items ?? []) ?? [];
    const total = query.data?.pages[0]?.total_count ?? 0;

    return (
        <View className="px-[24px]">
            {/* 개수와 정렬 */}
            <View className="flex-row items-center justify-between">
                <Text accessibilityRole="header" className="font-pretendard flex-1 text-[13px] text-muted" numberOfLines={1}>
                    {keyword ? `"${keyword}" 검색 결과 ${total}개` : `${CATEGORY_LABEL[category]} ${total.toLocaleString("ko-KR")}개의 상품`}
                </Text>
                {!!keyword && <Pressable accessibilityRole="button" hitSlop={8} onPress={onClearKeyword} className="mr-[12px]"><Text className="text-[12px] font-pretendard-bold text-brand-deep">검색 지우기</Text></Pressable>}
                <Pressable accessibilityRole="button" accessibilityLabel="정렬 바꾸기" accessibilityState={{ expanded: sortOpen }} hitSlop={8} onPress={() => setSortOpen(!sortOpen)} className="flex-row items-center gap-[4px]">
                    <Text className="text-[13px] font-pretendard-semibold text-[#284C45]">{SORT_LABEL[sort]}</Text>
                    <Ionicons name={sortOpen ? "chevron-up" : "chevron-down"} size={14} color="#6C7479" />
                </Pressable>
            </View>
            {sortOpen && (
                <View className="mt-[10px] self-end rounded-[16px] border border-outline bg-surface py-[4px]">
                    {Object.values(ProductSortEnum).map((item) => (
                        <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: item === sort }} onPress={() => { setSort(item); setSortOpen(false); }} className="px-[24px] py-[10px]">
                            <Text className={cn("font-pretendard text-[13px]", item === sort ? "font-pretendard-bold text-brand-deep" : "text-ink")}>{SORT_LABEL[item]}</Text>
                        </Pressable>
                    ))}
                </View>
            )}

            <View className="mt-[24px]">
                {query.isLoading && <Loading />}
                {query.isError && <ErrorComponent message="상품을 불러오지 못했어요." onRetry={() => void query.refetch()} />}
                {!query.isLoading && !query.isError && products.length === 0 && (
                    <Text className="font-pretendard py-[48px] text-center text-[13px] text-muted">조건에 맞는 상품이 없어요.</Text>
                )}
                <ProductGrid>
                    {products.map((product) => <ProductCard key={product.id} product={product} showOriginal showRating className="w-[48%]" />)}
                </ProductGrid>
                {query.hasNextPage && (
                    <Button variant={ButtonVariantEnum.OUTLINE} size={ButtonSizeEnum.LARGE} fullWidth disabled={query.isFetchingNextPage} onPress={() => void query.fetchNextPage()} className="mt-[32px]">
                        {query.isFetchingNextPage ? "불러오는 중..." : "상품 더 보기"}
                    </Button>
                )}
            </View>
        </View>
    );
}
