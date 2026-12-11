import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import Button from "@/components/common/shop/Button";
import ProductCard from "@/components/common/shop/ProductCard";
import ShopHeader from "@/components/common/shop/ShopHeader";
import ShopLayout from "@/components/common/shop/ShopLayout";
import { ButtonSizeEnum } from "@/enums/shop/common.enum";
import { useLikedProducts } from "@/hooks/shop-cart/useLike";
import { SHOP_ROUTE } from "@/lib/shop/shopRoutes";
import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { ProductGrid } from "./HomeSections";

// 좋아요: 하트를 눌러 담아 둔 상품 목록
export default function LikePage() {
    const { data: products = [], isLoading, isError, refetch } = useLikedProducts();

    return (
        <ShopLayout>
            <ShopHeader title="좋아요" />
            <ScrollView contentContainerClassName="px-[16px] pb-[40px] pt-[24px]">
                <Text accessibilityRole="header" className="text-[20px] font-pretendard-bold text-ink">좋아요 상품 <Text className="font-pretendard text-brand">{products.length}</Text></Text>
                <Text className="font-pretendard mt-[6px] text-[12px] text-muted">마음에 담아둔 준비를 다시 만나보세요.</Text>

                <View className="mt-[24px]">
                    {isLoading && <Loading />}
                    {isError && <ErrorComponent message="좋아요 상품을 불러오지 못했어요." onRetry={() => void refetch()} />}
                    {!isLoading && !isError && products.length === 0 && (
                        <View className="items-center py-[64px]">
                            <Text className="text-[16px] font-pretendard-bold text-ink">아직 좋아요한 상품이 없어요</Text>
                            <Text className="font-pretendard mt-[10px] text-[12px] text-muted">마음에 드는 상품의 하트를 눌러 담아 보세요.</Text>
                            <Button size={ButtonSizeEnum.LARGE} onPress={() => router.push(SHOP_ROUTE.home)} className="mt-[28px]">베이비샵 둘러보기</Button>
                        </View>
                    )}
                    <ProductGrid>
                        {products.map((product) => <ProductCard key={product.id} product={product} showLabel={false} showCartButton className="w-[48%]" />)}
                    </ProductGrid>
                </View>
            </ScrollView>
        </ShopLayout>
    );
}
