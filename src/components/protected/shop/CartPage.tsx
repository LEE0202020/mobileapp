import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import Badge from "@/components/common/shop/Badge";
import Button from "@/components/common/shop/Button";
import CheckBox from "@/components/common/shop/CheckBox";
import PriceCard from "@/components/common/shop/PriceCard";
import ProductCard from "@/components/common/shop/ProductCard";
import ProductImage from "@/components/common/shop/ProductImage";
import QuantityStepper from "@/components/common/shop/QuantityStepper";
import SectionTitle from "@/components/common/shop/SectionTitle";
import ShopHeader from "@/components/common/shop/ShopHeader";
import ShopLayout from "@/components/common/shop/ShopLayout";
import StepIndicator from "@/components/common/shop/StepIndicator";
import { getCategoryLabel } from "@/enums/shop/category.enum";
import { ButtonSizeEnum } from "@/enums/shop/common.enum";
import { OrderStepEnum } from "@/enums/shop/order.enum";
import { ProductSortEnum } from "@/enums/shop/product.enum";
import { useCart } from "@/hooks/shop-cart/useCart";
import { useProducts } from "@/hooks/shop-cart/useProducts";
import { formatWon } from "@/lib/shop/shopFormat";
import { SHOP_ROUTE } from "@/lib/shop/shopRoutes";
import { CartItemDTO } from "@/types/shop/cart.type";
import { Feather, Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { ProductGrid } from "./HomeSections";

interface CartRowProps {
    item: CartItemDTO;
    checked: boolean;
    disabled: boolean;
    onToggle: () => void;
    onQuantity: (quantity: number) => void;
    onRemove: () => void;
}

const QUICK_LINKS = [
    { icon: "heart", title: "좋아요", href: SHOP_ROUTE.like },
    { icon: "clipboard", title: "주문 내역", href: SHOP_ROUTE.orderHistory },
    { icon: "tag", title: "쿠폰", href: SHOP_ROUTE.coupon },
] as const;

// 좋아요·주문 내역·쿠폰 바로가기
function QuickLinks() {
    return (
        <View className="mt-[20px] flex-row gap-[10px] px-[16px]">
            {QUICK_LINKS.map(({ icon, title, href }) => (
                <Pressable key={title} accessibilityRole="link" onPress={() => router.push(href)} className="flex-1 items-center gap-[8px] rounded-[14px] border border-outline py-[14px] active:bg-mint-soft">
                    <Feather name={icon} size={20} color="#009C80" />
                    <Text className="text-[13px] font-pretendard-bold text-ink">{title}</Text>
                </Pressable>
            ))}
        </View>
    );
}

// 장바구니 상품 한 줄: 체크 + 사진 + 정보 + 삭제, 아래에 수량과 무료배송
function CartRow({ item, checked, disabled, onToggle, onQuantity, onRemove }: CartRowProps) {
    const { product, quantity, option } = item;

    return (
        <View className="border-b border-line-strong py-[24px]">
            <View className="flex-row items-start gap-[16px]">
                <CheckBox checked={checked} onChange={onToggle} label={`${product.name} 선택`} className="mt-[6px]" />
                <Pressable accessibilityRole="link" accessibilityLabel={product.name} onPress={() => router.push(SHOP_ROUTE.product(product.id))} className="flex-1 flex-row gap-[16px]">
                    <ProductImage uri={product.imageUrl} alt={product.name} className="h-[92px] w-[92px] rounded-[16px]" />
                    <View className="flex-1">
                        <Text className="font-pretendard text-[11px] text-brand">{getCategoryLabel(product.category)}</Text>
                        <Text numberOfLines={2} className="mt-[6px] text-[15px] font-pretendard-bold text-ink">{product.name}</Text>
                        {!!option && <Text className="font-pretendard mt-[6px] text-[12px] text-muted">{option}</Text>}
                        {product.originalPrice !== null && product.originalPrice > product.price && <Text className="font-pretendard mt-[6px] text-[11px] text-muted line-through">{formatWon(product.originalPrice)}</Text>}
                        <View className="flex-row items-baseline gap-[6px]">
                            {product.discountRate > 0 && <Text className="text-[13px] font-pretendard-bold text-brand">{product.discountRate}%</Text>}
                            <Text className="text-[16px] font-pretendard-bold text-ink">{formatWon(product.price)}</Text>
                        </View>
                    </View>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`${product.name} 삭제`} hitSlop={8} disabled={disabled} onPress={onRemove}>
                    <Ionicons name="close" size={20} color="#AEB4B9" />
                </Pressable>
            </View>
            <View className="ml-[38px] mt-[16px] flex-row items-center gap-[10px]">
                <QuantityStepper value={quantity} onChange={onQuantity} disabled={disabled} className="w-[104px]" />
                {product.isFreeShipping && <Badge className="h-[28px] rounded-full px-[12px]">무료배송</Badge>}
            </View>
        </View>
    );
}

// 금액 아래 안내: 보관 안내(보라) + 쇼핑 약속 세 줄(초록)
function CartNotices() {
    const promises = [
        { icon: "check-square" as const, text: "주차에 맞춰 차근차근" },
        { icon: "heart" as const, text: "엄마를 생각한 셀렉션" },
        { icon: "gift" as const, text: "소중한 첫 선물을 위한 선물 포장" },
    ];

    return (
        <View className="mt-[20px] gap-[16px] px-[16px]">
            <View className="flex-row items-center gap-[16px] rounded-[20px] bg-[#7359D9] px-[16px] py-[24px]">
                <View className="h-[32px] w-[32px] items-center justify-center rounded-full bg-white"><Feather name="heart" size={16} color="#7359D9" /></View>
                <View className="flex-1">
                    <Text className="text-[15px] font-pretendard-bold text-white">엄마의 쉼도, 소중한 준비니까.</Text>
                    <Text className="mt-[10px] font-pretendard text-[11px] leading-[18px] text-white/90">필요한 상품을 장바구니에 담아 두고 천천히 골라 보세요.</Text>
                </View>
            </View>
            <View className="gap-[18px] rounded-[20px] bg-brand px-[16px] py-[24px]">
                {promises.map(({ icon, text }) => (
                    <View key={text} className="flex-row items-center gap-[16px]">
                        <Feather name={icon} size={20} color="#FFFFFF" />
                        <Text className="text-[13px] font-pretendard-bold text-white">{text}</Text>
                    </View>
                ))}
            </View>
        </View>
    );
}

// 장바구니: 선택한 상품의 금액을 보여 주고, 주문서로 이동합니다.
export default function CartPage() {
    const cart = useCart();
    const recommended = useProducts({ sort: ProductSortEnum.POPULAR, limit: 4 });
    const checkedIds = cart.checkedItems.map(({ id }) => id);

    const removeSelected = () => {
        if (checkedIds.length === 0) return Alert.alert("선택 삭제", "삭제할 상품을 선택해 주세요.");
        cart.removeItems(checkedIds);
    };
    const order = () => {
        if (checkedIds.length === 0) return Alert.alert("주문하기", "주문할 상품을 선택해 주세요.");
        router.push(SHOP_ROUTE.order(checkedIds));
    };

    return (
        <ShopLayout>
            <ShopHeader />
            <ScrollView contentContainerClassName="pb-[40px]">
                <View className="px-[16px] pt-[24px]">
                    <View className="flex-row items-center gap-[16px]">
                        <Text accessibilityRole="header" className="text-[20px] font-pretendard-extrabold text-ink">장바구니</Text>
                        <View className="h-[32px] min-w-[32px] items-center justify-center rounded-full bg-mint px-[8px]"><Text className="text-[13px] font-pretendard-bold text-brand-deep">{cart.items.length}</Text></View>
                    </View>
                    <Text className="font-pretendard mt-[10px] text-[12px] text-muted">엄마와 아기를 위한 작은 준비</Text>
                    <View className="mt-[24px]"><StepIndicator current={OrderStepEnum.CART} /></View>
                </View>

                <QuickLinks />

                {cart.isLoading && <Loading />}
                {cart.isError && <ErrorComponent message="장바구니를 불러오지 못했어요." onRetry={() => void cart.refetch()} />}
                {!cart.isLoading && !cart.isError && cart.items.length === 0 && (
                    <View className="items-center px-[16px] py-[64px]">
                        <Feather name="shopping-bag" size={40} color="#C6CACE" />
                        <Text className="mt-[20px] text-[16px] font-pretendard-bold text-ink">장바구니가 비어 있어요</Text>
                        <Text className="font-pretendard mt-[10px] text-[12px] text-muted">마음에 드는 상품을 담아 보세요.</Text>
                        <Button size={ButtonSizeEnum.LARGE} onPress={() => router.push(SHOP_ROUTE.home)} className="mt-[28px]">쇼핑하러 가기</Button>
                    </View>
                )}

                {cart.items.length > 0 && (
                    <View className="px-[16px]">
                        <View className="mt-[28px] flex-row items-center justify-between border-b border-line-strong pb-[16px]">
                            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: cart.isAllChecked }} onPress={cart.toggleAll} className="flex-row items-center gap-[16px]">
                                <CheckBox checked={cart.isAllChecked} onChange={cart.toggleAll} label="전체 선택" />
                                <Text className="text-[14px] font-pretendard-bold text-ink">전체 선택 <Text className="font-pretendard text-muted">({cart.checkedItems.length}/{cart.items.length})</Text></Text>
                            </Pressable>
                            <Pressable accessibilityRole="button" hitSlop={8} onPress={removeSelected}><Text className="font-pretendard text-[12px] text-muted">선택 삭제</Text></Pressable>
                        </View>
                        {cart.items.map((item) => (
                            <CartRow key={item.id} item={item} checked={checkedIds.includes(item.id)} disabled={cart.isBusy}
                                onToggle={() => cart.toggleItem(item.id)} onQuantity={(quantity) => cart.changeQuantity(item.id, quantity)} onRemove={() => cart.removeItems([item.id])} />
                        ))}
                    </View>
                )}

                {cart.items.length > 0 && (
                    <View className="mt-[28px] bg-[#F5F8F7] px-[16px] py-[24px]">
                        <PriceCard title="주문 예상 금액" summary={cart.summary} pointOnly>
                            <Button size={ButtonSizeEnum.LARGE} fullWidth onPress={order} className="mt-[24px]">{`주문하기 (${checkedIds.length})`}</Button>
                            <Pressable accessibilityRole="link" onPress={() => router.push(SHOP_ROUTE.home)} className="mt-[20px] items-center"><Text className="text-[13px] font-pretendard-bold text-brand-deep">쇼핑 계속하기</Text></Pressable>
                        </PriceCard>

                        <View className="mt-[24px] flex-row gap-[16px] rounded-[14px] bg-[#F3F1EA] px-[16px] py-[24px]">
                            <Feather name="truck" size={20} color="#13CDA6" />
                            <View className="flex-1">
                                <Text className="text-[13px] font-pretendard-bold text-ink">배송 안내</Text>
                                <Text className="font-pretendard mt-[10px] text-[11px] leading-[18px] text-muted">{"오후 2시 이전 결제 시 당일 출고해요.\n제주 및 도서산간은 추가 배송비가 발생할 수 있어요."}</Text>
                            </View>
                        </View>
                    </View>
                )}

                {cart.items.length > 0 && <CartNotices />}

                {/* 함께 담으면 좋은 상품: 인기 상품 */}
                <View className="mt-[48px] px-[16px]">
                    <View className="mb-[16px] h-[28px] self-start justify-center rounded-full bg-brand px-[14px]"><Text className="text-[10px] font-pretendard-bold text-white">TOGETHER PICK</Text></View>
                    <SectionTitle title="함께 담으면 좋은 상품" description="지금 많이 담는 인기 상품이에요." actionLabel="전체 보기" onAction={() => router.push(SHOP_ROUTE.home)} />
                    <View className="mt-[24px]">
                        <ProductGrid>
                            {(recommended.data?.items ?? []).map((product) => <ProductCard key={product.id} product={product} showLabel={false} showCartButton className="w-[48%]" />)}
                        </ProductGrid>
                    </View>
                </View>
            </ScrollView>
        </ShopLayout>
    );
}
