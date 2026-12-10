import Button from "@/components/common/shop/Button";
import CheckBox from "@/components/common/shop/CheckBox";
import PriceCard from "@/components/common/shop/PriceCard";
import ProductImage from "@/components/common/shop/ProductImage";
import ShopHeader from "@/components/common/shop/ShopHeader";
import ShopLayout from "@/components/common/shop/ShopLayout";
import StepIndicator from "@/components/common/shop/StepIndicator";
import PaymentSection from "@/components/protected/shop/PaymentSection";
import { getCategoryLabel } from "@/enums/shop/category.enum";
import { ButtonSizeEnum } from "@/enums/shop/common.enum";
import { OrderStepEnum, PAYMENT_METHOD_LABEL, PaymentMethodEnum } from "@/enums/shop/order.enum";
import { useCart } from "@/hooks/shop-cart/useCart";
import { useCoupons } from "@/hooks/shop-cart/useCoupons";
import { useAddresses } from "@/hooks/shop-cart/useOrders";
import { calcCouponDiscount, calcPriceSummary } from "@/lib/price";
import { formatWon } from "@/lib/shop/shopFormat";
import { SHOP_ROUTE } from "@/lib/shop/shopRoutes";
import { cn } from "@/lib/utils";
import { useShopPaymentStore } from "@/stores/shop/useShopPaymentStore";
import { CouponTypeEnum } from "@/enums/shop/coupon.enum";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";

// 글자 입력 한 칸 (이름표 + 입력창)
function Field({ label, ...props }: { label: string } & React.ComponentProps<typeof TextInput>) {
    return (
        <View className="mt-[20px]">
            <Text className="font-pretendard mb-[10px] text-[11px] text-muted">{label}</Text>
            <TextInput accessibilityLabel={label} placeholderTextColor="#949698" className={cn("font-pretendard rounded-[16px] border border-outline bg-surface px-[16px] text-[14px] text-ink", props.multiline ? "min-h-[72px] py-[12px]" : "h-[46px]")} {...props} />
        </View>
    );
}

// 주문서 작성: 배송지 → 주문 상품 → 쿠폰 → 금액 → 동의 → 결제 페이지
export default function OrderFormPage() {
    const { cartItemIds } = useLocalSearchParams<{ cartItemIds?: string }>();
    const ids = (cartItemIds ?? "").split(",").map(Number).filter(Boolean);
    const { items } = useCart();
    const orderItems = items.filter(({ id }) => ids.includes(id));
    const saleTotal = orderItems.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);

    // 쓸 수 있는 쿠폰: 안 쓴 것, 기한 안, 최소 주문 금액 이상
    const { data: coupons = [] } = useCoupons();
    const usable = coupons.filter(({ used, expiresAt, minPrice }) => !used && (!expiresAt || new Date(expiresAt) > new Date()) && saleTotal >= minPrice);
    const discountOf = (coupon: (typeof usable)[number]) => calcCouponDiscount(coupon.type as CouponTypeEnum, coupon.value, saleTotal);
    const best = usable.reduce<(typeof usable)[number] | null>((top, coupon) => (!top || discountOf(coupon) > discountOf(top) ? coupon : top), null);
    // undefined 면 가장 많이 깎이는 쿠폰을 자동으로, null 이면 사용하지 않습니다.
    const [pickedCouponId, setPickedCouponId] = useState<number | null | undefined>(undefined);
    const couponId = pickedCouponId === undefined ? (best?.id ?? null) : pickedCouponId;
    const coupon = usable.find(({ id }) => id === couponId);
    const priced = calcPriceSummary(items.filter(({ id }) => ids.includes(id)), coupon ? discountOf(coupon) : 0);
    // 100% 쿠폰은 배송비까지 무료입니다. (백엔드 is_full_free_coupon 과 같은 기준)
    const isFullFree = coupon?.type === CouponTypeEnum.PERCENT && coupon.value === 100;
    const summary = isFullFree ? { ...priced, shippingFee: 0, total: 0, expectedPoint: 0 } : priced;

    // 배송지: 직접 고치지 않은 칸은 기본 배송지 값을 보여 줍니다.
    const { data: addresses } = useAddresses();
    const home = addresses?.find(({ isDefault }) => isDefault) ?? addresses?.[0];
    const [editedName, setName] = useState<string>();
    const [editedPhone, setPhone] = useState<string>();
    const [editedAddress, setAddress] = useState<string>();
    const [request, setRequest] = useState("");
    const name = editedName ?? home?.recipientName ?? "";
    const phone = editedPhone ?? home?.recipientPhone ?? "";
    const address = editedAddress ?? home?.shippingAddress ?? "";

    const [agreeTerms, setAgreeTerms] = useState(false);
    const [agreePrivacy, setAgreePrivacy] = useState(false);
    const setPendingPayment = useShopPaymentStore((state) => state.setPending);
    const [method, setMethod] = useState(PaymentMethodEnum.CARD);
    const ready = orderItems.length > 0 && !!name.trim() && !!phone.trim() && !!address.trim() && agreeTerms && agreePrivacy;

    // 주문 내용을 담아 결제 페이지로 이동합니다.
    const pay = () => {
        const first = orderItems[0].product.name;
        setPendingPayment({
            order: {
                items: orderItems.map(({ product, quantity, option }) => ({ productId: product.id, quantity, option })),
                recipientName: name.trim(), recipientPhone: phone.trim(), shippingAddress: address.trim(),
                shippingRequest: request.trim() || undefined, userCouponId: coupon?.id,
            },
            methodLabel: PAYMENT_METHOD_LABEL[method],
            isDeposit: method === PaymentMethodEnum.VIRTUAL_ACCOUNT,
            itemName: orderItems.length > 1 ? `${first} 외 ${orderItems.length - 1}건` : first,
            amount: summary.total,
        });
        router.push(SHOP_ROUTE.payment);
    };

    return (
        <ShopLayout>
            <ShopHeader title="주문 / 결제" />
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
                <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="px-[24px] pb-[48px] pt-[24px]">
                    <Text accessibilityRole="header" className="text-[26px] font-pretendard-extrabold text-[#284C45]">주문서 작성</Text>
                    <Text className="font-pretendard mt-[10px] text-[12px] text-muted">설레는 첫 준비, 마지막으로 확인해 보세요.</Text>
                    <View className="mt-[24px]"><StepIndicator current={OrderStepEnum.FORM} /></View>

                    <Text accessibilityRole="header" className="mb-[16px] mt-[48px] text-[18px] font-pretendard-bold text-[#284C45]">배송지 정보</Text>
                    <View className="rounded-[28px] border border-outline px-[24px] pb-[20px] pt-[4px]">
                        <Field label="받는 분" value={name} onChangeText={setName} />
                        <Field label="휴대폰 번호" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
                        <Field label="배송지" value={address} onChangeText={setAddress} multiline placeholder="(우편번호) 주소와 상세 주소" />
                        <Field label="배송 요청사항" value={request} onChangeText={setRequest} placeholder="예) 문 앞에 놓아주세요" />
                        <Text className="font-pretendard mt-[16px] text-[10px] text-muted">배송지 정보를 정확히 확인해 주세요.</Text>
                    </View>

                    <View className="mb-[16px] mt-[48px] flex-row items-end justify-between">
                        <Text accessibilityRole="header" className="text-[18px] font-pretendard-bold text-[#284C45]">주문 상품</Text>
                        <Text className="font-pretendard text-[11px] text-muted">총 {orderItems.length}개</Text>
                    </View>
                    <View className="rounded-[28px] border border-outline px-[16px]">
                        {orderItems.length === 0 && <Text className="font-pretendard py-[32px] text-center text-[13px] text-muted">주문할 상품이 없어요. 장바구니에서 다시 선택해 주세요.</Text>}
                        {orderItems.map(({ id, product, quantity, option }, index) => (
                            <View key={id} className={cn("flex-row gap-[16px] py-[20px]", index > 0 && "border-t border-line-strong")}>
                                <ProductImage uri={product.imageUrl} alt={product.name} className="h-[70px] w-[70px] rounded-[12px]" />
                                <View className="flex-1">
                                    <Text className="font-pretendard text-[10px] text-brand">{getCategoryLabel(product.category)}</Text>
                                    <Text numberOfLines={1} className="mt-[2px] text-[13px] font-pretendard-bold text-[#284C45]">{product.name}</Text>
                                    <Text className="font-pretendard mt-[2px] text-[11px] text-muted">{option ? `${option} · ` : ""}{quantity}개</Text>
                                    <Text className="mt-[6px] text-[14px] font-pretendard-bold text-ink">{formatWon(product.price * quantity)}</Text>
                                </View>
                            </View>
                        ))}
                    </View>

                    <Text accessibilityRole="header" className="mb-[16px] mt-[48px] text-[18px] font-pretendard-bold text-[#284C45]">쿠폰</Text>
                    <View className="rounded-[28px] border border-outline px-[24px] py-[20px]">
                        {usable.length === 0 && <Text className="font-pretendard py-[8px] text-[13px] text-muted">지금 사용할 수 있는 쿠폰이 없어요.</Text>}
                        {usable.map((item) => (
                            <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{ checked: couponId === item.id }} onPress={() => setPickedCouponId(couponId === item.id ? null : item.id)} className={cn("mb-[10px] flex-row items-center justify-between rounded-[16px] px-[16px] py-[12px]", couponId === item.id ? "bg-[#E6F8F5]" : "bg-[#F5F8F7]")}>
                                <Text className="flex-1 text-[13px] font-pretendard-bold text-brand-deep">{item.name}</Text>
                                <Text className="text-[13px] font-pretendard-bold text-brand-deep">-{formatWon(discountOf(item))}</Text>
                            </Pressable>
                        ))}
                    </View>

                    <Text accessibilityRole="header" className="mb-[16px] mt-[48px] text-[18px] font-pretendard-bold text-[#284C45]">결제 수단</Text>
                    <PaymentSection value={method} onChange={setMethod} />

                    <View className="mt-[48px]"><PriceCard title="결제 금액" summary={summary} /></View>

                    <View className="mt-[32px]">
                        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agreeTerms && agreePrivacy }} onPress={() => { const next = !(agreeTerms && agreePrivacy); setAgreeTerms(next); setAgreePrivacy(next); }} className="flex-row items-center gap-[16px] border-b border-line-strong pb-[16px]">
                            <CheckBox checked={agreeTerms && agreePrivacy} onChange={() => { const next = !(agreeTerms && agreePrivacy); setAgreeTerms(next); setAgreePrivacy(next); }} label="전체 동의" />
                            <Text className="text-[13px] font-pretendard-bold text-ink">주문 내용을 확인하고 전체 동의합니다.</Text>
                        </Pressable>
                        <View className="mt-[20px] flex-row items-center gap-[16px]"><CheckBox checked={agreeTerms} onChange={() => setAgreeTerms(!agreeTerms)} label="구매 조건 동의" /><Text className="font-pretendard text-[12px] text-muted">[필수] 구매 조건 및 결제 진행 동의</Text></View>
                        <View className="mt-[16px] flex-row items-center gap-[16px]"><CheckBox checked={agreePrivacy} onChange={() => setAgreePrivacy(!agreePrivacy)} label="개인정보 동의" /><Text className="font-pretendard text-[12px] text-muted">[필수] 개인정보 수집·이용 및 제공 동의</Text></View>
                    </View>

                    <Button size={ButtonSizeEnum.LARGE} fullWidth disabled={!ready} onPress={pay} className="mt-[32px]">
                        {`${formatWon(summary.total)} 결제하기`}
                    </Button>
                </ScrollView>
            </KeyboardAvoidingView>
        </ShopLayout>
    );
}
