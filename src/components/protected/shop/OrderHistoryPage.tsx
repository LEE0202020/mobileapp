import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import Button from "@/components/common/shop/Button";
import ProductImage from "@/components/common/shop/ProductImage";
import ShopHeader from "@/components/common/shop/ShopHeader";
import ShopLayout from "@/components/common/shop/ShopLayout";
import { ButtonSizeEnum, ButtonVariantEnum } from "@/enums/shop/common.enum";
import { ORDER_PERIOD_LABEL, ORDER_STATUS_LABEL, OrderPeriodEnum, OrderStatusEnum, PAYMENT_STATUS_LABEL, PaymentStatusEnum } from "@/enums/shop/order.enum";
import { useOrders } from "@/hooks/shop-cart/useOrders";
import { formatDate, formatWon, monthsAgo } from "@/lib/shop/shopFormat";
import { SHOP_ROUTE } from "@/lib/shop/shopRoutes";
import { cn } from "@/lib/utils";
import { OrderDTO } from "@/types/shop/order.type";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import ReturnModal from "./ReturnModal";

const EMPTY_IMAGE = require("../../../../assets/images/shop/order-empty.png");
const PERIODS = [OrderPeriodEnum.ONE_MONTH, OrderPeriodEnum.THREE_MONTHS, OrderPeriodEnum.SIX_MONTHS, OrderPeriodEnum.ONE_YEAR];

// 주문 상태 글자: 결제가 끝나지 않았으면 결제 상태를, 끝났으면 배송 상태를 보여 줍니다.
function statusLabel(order: OrderDTO) {
    if (order.cancelledAt) return "주문 취소";
    if (order.paymentStatus !== PaymentStatusEnum.PAID) return PAYMENT_STATUS_LABEL[order.paymentStatus];
    return ORDER_STATUS_LABEL[order.orderStatus];
}

// 주문 한 건 카드
function OrderCard({ order, onReturn }: { order: OrderDTO; onReturn: () => void }) {
    const firstItem = order.items[0];
    const unreviewed = order.items.find(({ reviewed }) => !reviewed);
    const delivered = order.orderStatus === OrderStatusEnum.COMPLETE && order.paymentStatus === PaymentStatusEnum.PAID;
    const onDelivery = order.orderStatus === OrderStatusEnum.ONDELIVERY;

    return (
        <View className="rounded-[14px] border border-outline bg-surface px-[16px] pb-[20px] pt-[16px]">
            <View className="flex-row items-center justify-between border-b border-line-strong pb-[12px]">
                <Text className="text-[14px] font-pretendard-bold text-ink">{formatDate(order.createdAt)}</Text>
                <Pressable accessibilityRole="link" hitSlop={8} onPress={() => router.push(SHOP_ROUTE.orderDetail(order.id))}><Text className="font-pretendard text-[12px] text-muted">주문 상세</Text></Pressable>
            </View>
            <Text className="mt-[20px] text-[15px] font-pretendard-bold text-brand">{statusLabel(order)}</Text>
            {order.items.map((item) => (
                <View key={item.id} className="mt-[16px] flex-row items-center gap-[16px]">
                    <ProductImage uri={item.imageUrl} alt={item.name} className="h-[64px] w-[64px] rounded-[12px]" />
                    <View className="flex-1">
                        <Text numberOfLines={1} className="text-[14px] font-pretendard-bold text-ink">{item.name}</Text>
                        <Text className="font-pretendard mt-[6px] text-[11px] text-muted">{item.option ? `${item.option} · ` : ""}{item.quantity}개</Text>
                        <Text className="mt-[6px] text-[13px] font-pretendard-bold text-ink">{formatWon(item.price * item.quantity)}</Text>
                    </View>
                </View>
            ))}
            <View className="mt-[20px] flex-row gap-[10px]">
                {onDelivery && <Button size={ButtonSizeEnum.MEDIUM} onPress={() => Alert.alert("배송 조회", "준비 중이에요.")} className="flex-1">배송 조회</Button>}
                {delivered && (unreviewed
                    ? <Button size={ButtonSizeEnum.MEDIUM} onPress={() => router.push(SHOP_ROUTE.reviewWrite({ orderItemId: unreviewed.id, name: unreviewed.name, option: unreviewed.option, imageUrl: unreviewed.imageUrl }))} className="flex-1">리뷰 작성</Button>
                    : <Button size={ButtonSizeEnum.MEDIUM} disabled className="flex-1">리뷰 작성 완료</Button>)}
                {delivered && <Button variant={ButtonVariantEnum.LINE} size={ButtonSizeEnum.MEDIUM} onPress={onReturn} className="flex-1">교환·반품</Button>}
                {!delivered && firstItem && <Button variant={ButtonVariantEnum.LINE} size={ButtonSizeEnum.MEDIUM} onPress={() => router.push(SHOP_ROUTE.product(firstItem.productId))} className="flex-1">상품 보기</Button>}
            </View>
            <View className="mt-[20px] flex-row items-center justify-between">
                <Text className="font-pretendard text-[12px] text-muted">총 결제 금액</Text>
                <Text className="text-[18px] font-pretendard-bold text-ink">{formatWon(order.finalPrice)}</Text>
            </View>
        </View>
    );
}

// 주문내역: 기간을 고르고 조회하면 그 기간의 주문을 보여 줍니다. (날짜는 기간 버튼으로 계산해 보여 줍니다)
export default function OrderHistoryPage() {
    const [period, setPeriod] = useState<OrderPeriodEnum>(OrderPeriodEnum.THREE_MONTHS); // 고르는 중
    const [applied, setApplied] = useState<OrderPeriodEnum>(OrderPeriodEnum.THREE_MONTHS); // 조회한 기간
    const [returnOrderId, setReturnOrderId] = useState<number | null>(null);
    const { data: orders = [], isLoading, isError, refetch } = useOrders();

    const today = new Date();
    const from = monthsAgo(period, today);
    const appliedFrom = monthsAgo(applied, today);
    appliedFrom.setHours(0, 0, 0, 0);
    const shown = orders.filter((order) => new Date(order.createdAt) >= appliedFrom);

    return (
        <ShopLayout>
            <ShopHeader title="주문내역" />
            <ScrollView contentContainerClassName="px-[16px] pb-[48px] pt-[20px]">
                <View className="rounded-[14px] border border-[#BFEBDD] px-[16px] py-[20px]">
                    <View className="flex-row rounded-full bg-field p-[4px]">
                        {PERIODS.map((item) => (
                            <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: period === item }} onPress={() => setPeriod(item)} className={cn("h-[36px] flex-1 items-center justify-center rounded-full", period === item && "bg-brand")}>
                                <Text className={cn("text-[12px] font-pretendard-bold", period === item ? "text-white" : "text-muted")}>{ORDER_PERIOD_LABEL[item]}</Text>
                            </Pressable>
                        ))}
                    </View>
                    <View className="mt-[16px] flex-row items-center gap-[10px]">
                        {[formatDate(from), formatDate(today)].map((date, index) => (
                            <View key={index} className="h-[40px] flex-1 flex-row items-center justify-between rounded-[12px] bg-field px-[12px]">
                                <Text className="font-pretendard text-[12px] text-muted">{date}</Text>
                                <Ionicons name="calendar-outline" size={14} color="#949BA1" />
                            </View>
                        ))}
                    </View>
                    <Button size={ButtonSizeEnum.LARGE} fullWidth onPress={() => setApplied(period)} className="mt-[16px]">조회하기</Button>
                </View>

                <View className="mb-[20px] mt-[40px] flex-row items-center justify-between">
                    <Text accessibilityRole="header" className="text-[17px] font-pretendard-bold text-ink">전체 주문 <Text className="font-pretendard text-brand">{shown.length}</Text></Text>
                    <Text className="font-pretendard text-[12px] text-muted">최근 {ORDER_PERIOD_LABEL[applied]}</Text>
                </View>

                {isLoading && <Loading />}
                {isError && <ErrorComponent message="주문 내역을 불러오지 못했어요." onRetry={() => void refetch()} />}
                {!isLoading && !isError && shown.length === 0 && (
                    <View className="items-center py-[56px]">
                        <Image source={EMPTY_IMAGE} className="h-[96px] w-[96px]" resizeMode="contain" />
                        <Text className="mt-[24px] text-[16px] font-pretendard-bold text-ink">아직 주문한 상품이 없어요</Text>
                        <Text className="font-pretendard mt-[10px] text-center text-[12px] leading-[19px] text-muted">{"엄마와 아기를 위한 작은 준비,\n네스텝에서 차근차근 시작해 보세요."}</Text>
                        <Button size={ButtonSizeEnum.LARGE} onPress={() => router.push(SHOP_ROUTE.home)} className="mt-[28px]">베이비샵 둘러보기</Button>
                    </View>
                )}
                <View className="gap-[16px]">{shown.map((order) => <OrderCard key={order.id} order={order} onReturn={() => setReturnOrderId(order.id)} />)}</View>
            </ScrollView>
            <ReturnModal orderId={returnOrderId} onClose={() => setReturnOrderId(null)} />
        </ShopLayout>
    );
}
