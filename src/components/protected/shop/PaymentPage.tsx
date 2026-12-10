import Button from "@/components/common/shop/Button";
import ShopHeader from "@/components/common/shop/ShopHeader";
import ShopLayout from "@/components/common/shop/ShopLayout";
import { ButtonSizeEnum, ButtonVariantEnum } from "@/enums/shop/common.enum";
import { useCreateOrder } from "@/hooks/shop-cart/useOrders";
import { formatWon } from "@/lib/shop/shopFormat";
import { SHOP_ROUTE } from "@/lib/shop/shopRoutes";
import { useShopPaymentStore } from "@/stores/shop/useShopPaymentStore";
import { router } from "expo-router";
import { Alert, ScrollView, Text, View } from "react-native";

function Row({ label, value }: { label: string; value: string }) {
    return (
        <View className="mt-[16px] flex-row justify-between gap-[20px]">
            <Text className="font-pretendard text-[13px] text-muted">{label}</Text>
            <Text className="flex-1 text-right text-[13px] font-pretendard-bold text-ink">{value}</Text>
        </View>
    );
}

// 결제 페이지. 테스트용이라 실제 결제사와는 연결되어 있지 않습니다.
export default function PaymentPage() {
    const pending = useShopPaymentStore((state) => state.pending);
    const setPending = useShopPaymentStore((state) => state.setPending);
    const createOrder = useCreateOrder();

    // 결제를 누르면 주문을 만듭니다. 실제 결제 승인이 아니라서 서버에는 결제 대기 상태로 접수됩니다.
    const pay = () => {
        if (!pending) return;
        createOrder.mutate(pending.order, {
            onSuccess: (order) => {
                Alert.alert("주문이 접수되었어요", `${pending.methodLabel}\n테스트 결제라 실제 결제는 되지 않고, 결제 대기 상태로 접수됐어요.`);
                // 결제 페이지와 주문서를 닫고 주문 상세를 보여 줍니다.
                if (router.canDismiss()) router.dismiss();
                router.replace(SHOP_ROUTE.orderDetail(order.id));
                setPending(null);
            },
            onError: (error) => Alert.alert("주문하지 못했어요", error.message),
        });
    };

    return (
        <ShopLayout>
            <ShopHeader title="결제" />
            {!pending ? (
                <View className="items-center px-[24px] py-[64px]">
                    <Text className="font-pretendard text-[13px] text-muted">결제할 주문이 없어요.</Text>
                    <Button size={ButtonSizeEnum.LARGE} onPress={() => router.replace(SHOP_ROUTE.cart)} className="mt-[24px]">장바구니로 가기</Button>
                </View>
            ) : (
                <ScrollView contentContainerClassName="px-[24px] pb-[48px] pt-[24px]">
                    <View className="rounded-[28px] border border-outline px-[24px] py-[24px]">
                        <Text accessibilityRole="header" className="mb-[4px] text-[18px] font-pretendard-bold text-[#284C45]">결제하기</Text>
                        <Row label="주문 상품" value={pending.itemName} />
                        <Row label="받는 분" value={pending.order.recipientName} />
                        <Row label="배송지" value={pending.order.shippingAddress} />
                        <Row label="결제 수단" value={pending.methodLabel} />
                        <View className="mt-[20px] flex-row items-center justify-between border-t border-line-strong pt-[20px]">
                            <Text className="text-[13px] font-pretendard-bold text-ink">총 결제 금액</Text>
                            <Text className="text-[26px] font-pretendard-extrabold text-brand">{formatWon(pending.amount)}</Text>
                        </View>
                    </View>
                    <Text className="font-pretendard mt-[16px] text-center text-[12px] text-muted">테스트 결제예요. 실제로 결제되지 않아요.</Text>
                    <View className="mt-[24px] flex-row gap-[10px]">
                        <Button variant={ButtonVariantEnum.LINE} size={ButtonSizeEnum.LARGE} disabled={createOrder.isPending} onPress={() => router.back()} className="flex-1">취소</Button>
                        <Button size={ButtonSizeEnum.LARGE} disabled={createOrder.isPending} onPress={pay} className="flex-1">
                            {createOrder.isPending ? "처리 중..." : pending.isDeposit ? "입금 신청하기" : "결제하기"}
                        </Button>
                    </View>
                </ScrollView>
            )}
        </ShopLayout>
    );
}
