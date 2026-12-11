import Category from "@/components/common/shop/Category";
import ShopHeader from "@/components/common/shop/ShopHeader";
import ShopLayout from "@/components/common/shop/ShopLayout";
import { SHOP_ROUTE } from "@/lib/shop/shopRoutes";
import { Ionicons } from "@expo/vector-icons";
import { Href, router } from "expo-router";
import { useState } from "react";
import { Image, ImageSourcePropType, Pressable, ScrollView, Text, TextInput, View } from "react-native";

// 위쪽 바로가기 네 개 (아이콘은 assets/images/shop/icon)
const QUICK_LINKS: { label: string; image: ImageSourcePropType; href: Href }[] = [
    { label: "좋아요", image: require("../../../../assets/images/shop/icon/quick-1.png"), href: SHOP_ROUTE.like },
    { label: "주문 내역", image: require("../../../../assets/images/shop/icon/quick-2.png"), href: SHOP_ROUTE.orderHistory },
    { label: "쿠폰", image: require("../../../../assets/images/shop/icon/quick-3.png"), href: SHOP_ROUTE.coupon },
    { label: "고객센터", image: require("../../../../assets/images/shop/icon/quick-4.png"), href: SHOP_ROUTE.customer },
];

// 전체 카테고리: 바로가기 → 검색 → 분류 → 고객센터 안내
export default function CategoryPage() {
    const [keyword, setKeyword] = useState("");
    // 검색어는 홈의 상품 목록에서 보여 줍니다.
    const search = () => router.push(SHOP_ROUTE.homeList({ keyword: keyword.trim() }));

    return (
        <ShopLayout>
            <ShopHeader title="전체 카테고리" />
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="pb-[40px]">
                <View className="flex-row border-b-8 border-[#F5F7F6] bg-surface px-[12px] py-[28px]">
                    {QUICK_LINKS.map(({ label, image, href }) => (
                        <Pressable key={label} accessibilityRole="link" accessibilityLabel={label} onPress={() => router.push(href)} className="flex-1 items-center gap-[10px]">
                            <Image source={image} className="h-[56px] w-[56px]" resizeMode="contain" />
                            <Text className="text-[12px] font-pretendard-semibold text-ink">{label}</Text>
                        </Pressable>
                    ))}
                </View>

                <View className="px-[16px] pt-[36px]">
                    <Text accessibilityRole="header" className="text-[20px] font-pretendard-bold text-ink">필요한 준비를 찾아보세요</Text>
                    <View className="mt-[24px] h-[48px] flex-row items-center rounded-[16px] bg-[#F4F7F6] px-[16px]">
                        <Ionicons name="search" size={20} color="#949698" />
                        <TextInput
                            accessibilityLabel="상품 검색"
                            value={keyword}
                            onChangeText={setKeyword}
                            onSubmitEditing={search}
                            returnKeyType="search"
                            placeholder="어떤 상품을 찾으세요?"
                            placeholderTextColor="#949698"
                            className="font-pretendard ml-[12px] flex-1 text-[13px] text-ink"
                        />
                    </View>
                    <View className="mt-[40px]"><Category /></View>

                    <Pressable accessibilityRole="link" onPress={() => router.push(SHOP_ROUTE.customer)} className="mt-[48px] flex-row items-center justify-between rounded-[14px] bg-[#E6F8F5] px-[16px] py-[24px] active:opacity-80">
                        <View>
                            <Text className="text-[15px] font-pretendard-bold text-brand-deep">찾는 상품이 없으신가요?</Text>
                            <Text className="mt-[6px] text-[12px] font-pretendard-semibold text-brand-deep">고객센터에 문의해 주세요.</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#009C80" />
                    </Pressable>
                </View>
            </ScrollView>
        </ShopLayout>
    );
}
