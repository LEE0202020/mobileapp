import Category from "@/components/common/shop/Category";
import ShopHeader from "@/components/common/shop/ShopHeader";
import ShopLayout from "@/components/common/shop/ShopLayout";
import { CategoryEnum } from "@/enums/shop/category.enum";
import { ProductSortEnum } from "@/enums/shop/product.enum";
import { useInfiniteProducts, useProducts } from "@/hooks/shop-cart/useProducts";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ScrollView, TextInput, View, type ScrollViewInstance } from "react-native";
import { BabyBestSection, EventBanners, HomeFooterBanner, HomeHero, PopularSection, WeekBanner } from "./HomeSections";
import HomeProductList from "./HomeProductList";

const isCategory = (value?: string): value is CategoryEnum => Object.values(CategoryEnum).includes(value as CategoryEnum);

// 베이비샵 홈: 소개 → 분류(고르면 상품 목록) → 인기 상품 → 이벤트
export default function ShopHomePage() {
    const params = useLocalSearchParams<{ category?: string; keyword?: string }>();
    const scrollRef = useRef<ScrollViewInstance>(null);
    const listY = useRef(0);
    const [searchText, setSearchText] = useState("");
    const [keyword, setKeyword] = useState("");
    const [category, setCategory] = useState<CategoryEnum | null>(null); // null: 아직 고르지 않아 목록을 숨깁니다.

    // 홈 데이터: 인기순 10개, 의류 인기 4개씩(더보기), 선물 인기 1개(배너 사진용)
    const popular = useProducts({ sort: ProductSortEnum.POPULAR, limit: 10 });
    const baby = useInfiniteProducts({ category: CategoryEnum.CLOTHES, sort: ProductSortEnum.POPULAR }, 4);
    const babyProducts = baby.data?.pages.flatMap((page) => page.items ?? []) ?? [];
    const gift = useProducts({ category: CategoryEnum.GIFT, sort: ProductSortEnum.POPULAR, limit: 1 });

    // 상품 목록 위치로 부드럽게 이동
    const scrollToList = () => scrollRef.current?.scrollTo({ y: Math.max(listY.current - 8, 0), animated: true });
    // 분류를 고르고 목록으로 이동
    const pickCategory = (next: CategoryEnum) => {
        setCategory(next);
        scrollToList();
    };

    // 다른 화면(카테고리·검색)에서 분류나 검색어를 정해 들어오면 목록에 한 번 적용합니다.
    const paramKey = `${params.category ?? ""}|${params.keyword ?? ""}`;
    const [appliedKey, setAppliedKey] = useState("|");
    if (paramKey !== appliedKey) {
        setAppliedKey(paramKey);
        if (isCategory(params.category)) setCategory(params.category);
        if (params.keyword !== undefined) {
            setKeyword(params.keyword);
            setSearchText(params.keyword);
            if (!isCategory(params.category)) setCategory(CategoryEnum.ALL);
        }
    }
    // 적용한 뒤 목록 위치로 이동합니다. (화면이 그려진 다음 위치를 알 수 있어 잠깐 기다립니다)
    useEffect(() => {
        if (appliedKey === "|") return;
        const timer = setTimeout(scrollToList, 300);
        return () => clearTimeout(timer);
    }, [appliedKey]);

    const submitSearch = () => {
        setKeyword(searchText.trim());
        setCategory(CategoryEnum.ALL);
        scrollToList();
    };

    return (
        <ShopLayout>
            <ShopHeader showActions />
            <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" contentContainerClassName="pb-[40px]">
                {/* 검색창 */}
                <View className="mx-[24px] mb-[20px] mt-[20px] h-[46px] flex-row items-center rounded-full bg-[#F4F7F6] pl-[20px] pr-[16px]">
                    <TextInput
                        accessibilityLabel="상품 검색"
                        value={searchText}
                        onChangeText={setSearchText}
                        onSubmitEditing={submitSearch}
                        returnKeyType="search"
                        placeholder="엄마와 아기를 위한 상품 찾기"
                        placeholderTextColor="#949698"
                        className="font-pretendard flex-1 text-[13px] text-ink"
                    />
                    <Ionicons name="search" size={22} color="#284C45" onPress={submitSearch} accessibilityLabel="검색" />
                </View>

                <HomeHero onStart={() => pickCategory(CategoryEnum.ALL)} />

                <View className="mt-[48px] px-[24px]"><Category active={category ?? CategoryEnum.ALL} onSelect={pickCategory} /></View>

                {/* 이 위치로 "목록 보기" 이동이 끝납니다. */}
                <View onLayout={(event) => { listY.current = event.nativeEvent.layout.y; }}>
                    {category && (
                        <View className="mt-[40px]">
                            <HomeProductList category={category} keyword={keyword} onClearKeyword={() => { setKeyword(""); setSearchText(""); }} />
                        </View>
                    )}
                </View>

                <View className="mt-[48px]"><WeekBanner onPress={() => pickCategory(CategoryEnum.ALL)} /></View>

                <View className="mt-[64px]"><PopularSection products={popular.data?.items ?? []} /></View>

                <View className="mt-[64px]"><BabyBestSection products={babyProducts} hasMore={baby.hasNextPage} loading={baby.isFetchingNextPage} onMore={() => void baby.fetchNextPage()} /></View>

                <View className="mt-[48px]">
                    <EventBanners babyImage={babyProducts[0]?.imageUrl} giftImage={gift.data?.items?.[0]?.imageUrl} onBaby={() => pickCategory(CategoryEnum.CLOTHES)} onGift={() => pickCategory(CategoryEnum.GIFT)} />
                </View>

                <View className="mt-[64px]"><HomeFooterBanner /></View>
            </ScrollView>
        </ShopLayout>
    );
}
