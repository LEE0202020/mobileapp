import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import Button from "@/components/common/shop/Button";
import ProductImage from "@/components/common/shop/ProductImage";
import ShopHeader from "@/components/common/shop/ShopHeader";
import ShopLayout from "@/components/common/shop/ShopLayout";
import StepIndicator from "@/components/common/shop/StepIndicator";
import { ButtonSizeEnum, ButtonVariantEnum } from "@/enums/shop/common.enum";
import { OrderStepEnum, PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL, PaymentStatusEnum } from "@/enums/shop/order.enum";
import { useOrder } from "@/hooks/shop-cart/useOrders";
import { formatWon } from "@/lib/shop/shopFormat";
import { SHOP_ROUTE } from "@/lib/shop/shopRoutes";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, Text, View } from "react-native";

// 구분선이 있는 정보 박스
function Box({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <>
            <Text accessibilityRole="header" className="mb-[16px] mt-[48px] text-[18px] font-pretendard-bold text-[#284C45]">{title}</Text>
            <View className="rounded-[28px] border border-outline px-[24px] py-[24px]">{children}</View>
        </>
    );
}

// 주문 완료(주문 상세): 주문 번호, 상품, 배송 정보, 결제 정보
export default function OrderCompletePage() {
    const { orderId } = useLocalSearchParams<{ orderId: string }>();
    const { data: order, isLoading, isError, refetch } = useOrder(Number(orderId));
    const paid = order?.paymentStatus === PaymentStatusEnum.PAID;

    return (
        <ShopLayout>
            <ShopHeader title="주문 완료" />
            <ScrollView contentContainerClassName="px-[24px] pb-[48px] pt-[24px]">
                {isLoading && <Loading />}
                {isError && <ErrorComponent message="주문을 불러오지 못했어요." onRetry={() => void refetch()} />}
                {order && (
                    <>
                        <Text accessibilityRole="header" className="text-[26px] font-pretendard-extrabold text-[#284C45]">주문 완료</Text>
                        <Text className="font-pretendard mt-[10px] text-[12px] text-muted">소중한 첫 준비를 네스텝과 함께해 주셔서 감사해요.</Text>
                        <View className="mt-[24px]"><StepIndicator current={OrderStepEnum.COMPLETE} /></View>

                        <View className="items-center py-[36px]">
                            <View className="h-[104px] w-[104px] items-center justify-center rounded-full bg-[#E6F8F5]"><Ionicons name="bag-check-outline" size={46} color="#13CDA6" /></View>
                            <Text className="mt-[28px] text-[20px] font-pretendard-extrabold text-[#284C45]">{paid ? "주문이 완료되었어요" : "주문이 접수되었어요"}</Text>
                            <Text className="font-pretendard mt-[16px] text-center text-[12px] leading-[19px] text-muted">{paid ? "엄마와 아기에게 닿을 설렘을\n정성껏 준비해서 보내드릴게요." : "테스트 결제라 실제 결제는 되지 않았어요.\n주문은 결제 대기 상태로 보관돼요."}</Text>
                        </View>

                        <View className="items-center rounded-[24px] bg-[#F3F7F6] py-[24px]">
                            <Text className="font-pretendard text-[11px] text-muted">주문번호</Text>
                            <Text className="mt-[10px] text-[18px] font-pretendard-bold tracking-wide text-[#284C45]">{order.orderNumber}</Text>
                        </View>

                        <Box title="주문 상품">
                            {order.items.map((item, index) => (
                                <View key={item.id} className={index > 0 ? "mt-[20px] flex-row gap-[16px] border-t border-line-strong pt-[16px]" : "flex-row gap-[16px]"}>
                                    <ProductImage uri={item.imageUrl} alt={item.name} className="h-[64px] w-[64px] rounded-[12px]" />
                                    <View className="flex-1">
                                        <Text numberOfLines={1} className="text-[13px] font-pretendard-bold text-[#284C45]">{item.name}</Text>
                                        <Text className="font-pretendard mt-[2px] text-[11px] text-muted">{item.option ? `${item.option} · ` : ""}{item.quantity}개</Text>
                                        <Text className="mt-[6px] text-[14px] font-pretendard-bold text-ink">{formatWon(item.price * item.quantity)}</Text>
                                    </View>
                                </View>
                            ))}
                        </Box>

                        <Box title="배송 정보">
                            <Text className="text-[14px] font-pretendard-bold text-ink">{order.recipientName}</Text>
                            <Text className="font-pretendard mt-[10px] text-[12px] text-muted">{order.recipientPhone}</Text>
                            <Text className="font-pretendard mt-[6px] text-[12px] leading-[19px] text-ink">{order.shippingAddress}</Text>
                            {!!order.shippingRequest && <Text className="font-pretendard mt-[16px] border-t border-line-strong pt-[12px] text-[11px] text-muted">배송 요청 · {order.shippingRequest}</Text>}
                        </Box>

                        <Box title="결제 정보">
                            <View className="flex-row justify-between"><Text className="font-pretendard text-[12px] text-muted">결제 상태</Text><Text className="font-pretendard text-[12px] text-ink">{PAYMENT_STATUS_LABEL[order.paymentStatus]}</Text></View>
                            {order.paymentMethod && <View className="mt-[10px] flex-row justify-between"><Text className="font-pretendard text-[12px] text-muted">결제 수단</Text><Text className="font-pretendard text-[12px] text-ink">{PAYMENT_METHOD_LABEL[order.paymentMethod]}</Text></View>}
                            {order.couponDiscount > 0 && <View className="mt-[10px] flex-row justify-between"><Text className="font-pretendard text-[12px] text-muted">쿠폰 할인</Text><Text className="font-pretendard text-[12px] text-brand">-{formatWon(order.couponDiscount)}</Text></View>}
                            <View className="mt-[16px] flex-row items-center justify-between border-t border-line-strong pt-[16px]">
                                <Text className="text-[13px] font-pretendard-bold text-ink">총 결제 금액</Text>
                                <Text className="text-[22px] font-pretendard-extrabold text-brand">{formatWon(order.finalPrice)}</Text>
                            </View>
                        </Box>

                        <View className="mt-[48px] flex-row items-center gap-[16px] rounded-[20px] bg-[#FFF7CF] px-[24px] py-[24px]">
                            <Ionicons name="gift-outline" size={26} color="#9A7B22" />
                            <View className="flex-1">
                                <Text className="text-[13px] font-pretendard-bold text-[#284C45]">설레는 준비, 끝까지 함께할게요</Text>
                                <Text className="mt-[10px] font-pretendard text-[11px] leading-[17px] text-[#8C7E4E]">{"주문과 배송 상황은 주문 내역에서\n확인할 수 있어요."}</Text>
                            </View>
                        </View>

                        <Button size={ButtonSizeEnum.LARGE} fullWidth onPress={() => router.replace(SHOP_ROUTE.orderHistory)} className="mt-[40px]">주문 내역 확인하기</Button>
                        <Button variant={ButtonVariantEnum.OUTLINE} size={ButtonSizeEnum.LARGE} fullWidth onPress={() => router.replace(SHOP_ROUTE.home)} className="mt-[16px]">쇼핑 계속하기</Button>
                    </>
                )}
            </ScrollView>
        </ShopLayout>
    );
}
