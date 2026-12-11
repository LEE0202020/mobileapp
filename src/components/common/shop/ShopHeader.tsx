import AppHeader from '@/components/common/AppHeader';
import { SHOP_ROUTE } from '@/lib/shop/shopRoutes';
import { getCartItems } from '@/api/shop/cart.api';
import { colors } from '@/styles/tokens';
import { Feather } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

interface ShopHeaderProps {
    title?: string;
    showActions?: boolean; // 오른쪽의 장바구니 아이콘 (홈과 상품 상세에서 사용)
}

// 베이비샵 공통 헤더: 뒤로가기 + 제목 (+ 장바구니)
export default function ShopHeader({ title = '베이비샵', showActions = false }: ShopHeaderProps) {
    // 장바구니 개수는 장바구니 화면과 같은 캐시를 씁니다.
    const { data: items = [] } = useQuery({ queryKey: ['cart'], queryFn: getCartItems, enabled: showActions });

    return (
        <AppHeader
            title={title}
            rightContent={showActions ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`장바구니 ${items.length}개`} hitSlop={8} onPress={() => router.push(SHOP_ROUTE.cart)}>
                    <Feather name="shopping-bag" size={21} color={colors.ink} />
                    {items.length > 0 && (
                        <View className="absolute -right-[8px] -top-[8px] h-[16px] min-w-[16px] items-center justify-center rounded-full bg-brand px-[4px]">
                            <Text className="text-[10px] font-pretendard-bold text-white">{items.length}</Text>
                        </View>
                    )}
                </Pressable>
            ) : undefined}
        />
    );
}
