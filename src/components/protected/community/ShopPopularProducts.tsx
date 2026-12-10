import { Feather } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import ProductImage from '@/components/common/shop/ProductImage';
import { ProductSortEnum } from '@/enums/shop/product.enum';
import { useProducts } from '@/hooks/shop-cart/useProducts';
import { formatWon } from '@/lib/shop/shopFormat';
import { SHOP_ROUTE } from '@/lib/shop/shopRoutes';
import { colors } from '@/styles/tokens';

const PRODUCT_COUNT = 5;

/** 커뮤니티 목록의 베이비샵 홍보 영역. 인기상품을 한 줄로 보여주며 옆으로 넘겨 봅니다. */
export default function ShopPopularProducts() {
    const { data } = useProducts({ sort: ProductSortEnum.POPULAR, limit: PRODUCT_COUNT });
    const products = data?.items?.slice(0, PRODUCT_COUNT) ?? [];

    if (products.length === 0) return null;

    return (
        <View className="bg-banner py-[14px]">
            <View className="flex-row items-center justify-between px-[16px]">
                <Text accessibilityRole="header" className="font-pretendard-bold text-[15px] text-ink">
                    베이비샵 인기상품
                </Text>
                <Pressable
                    accessibilityRole="link"
                    accessibilityLabel="베이비샵 더보기"
                    hitSlop={8}
                    onPress={() => router.push(SHOP_ROUTE.home)}
                    className="flex-row items-center active:opacity-60"
                >
                    <Text className="font-pretendard text-[12px] text-quote-text">더보기</Text>
                    <Feather name="chevron-right" size={14} color={colors['brand-deep']} />
                </Pressable>
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 10, paddingHorizontal: 16, paddingTop: 10 }}
            >
                {products.map((product, index) => (
                    <Link key={product.id} href={SHOP_ROUTE.product(product.id)} asChild>
                        <Pressable
                            accessibilityRole="link"
                            accessibilityLabel={`${index + 1}위 ${product.name} ${formatWon(product.price)}`}
                            className="w-[104px] active:opacity-80"
                        >
                            <ProductImage uri={product.imageUrl} alt={product.name} className="w-[104px] rounded-[14px]">
                                <View className="absolute left-[6px] top-[6px] h-[20px] min-w-[20px] items-center justify-center rounded-[6px] bg-brand">
                                    <Text className="font-pretendard-bold text-[11px] text-white">{index + 1}</Text>
                                </View>
                            </ProductImage>
                            <Text numberOfLines={1} className="mt-[7px] font-pretendard text-[12px] text-ink">
                                {product.name}
                            </Text>
                            <Text numberOfLines={1} className="mt-[2px] font-pretendard-bold text-[13px] text-ink">
                                {product.discountRate > 0 && (
                                    <Text className="text-brand-deep">{product.discountRate}% </Text>
                                )}
                                {formatWon(product.price)}
                            </Text>
                        </Pressable>
                    </Link>
                ))}
            </ScrollView>
        </View>
    );
}
