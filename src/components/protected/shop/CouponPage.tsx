import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import Button from "@/components/common/shop/Button";
import ShopHeader from "@/components/common/shop/ShopHeader";
import ShopLayout from "@/components/common/shop/ShopLayout";
import { ButtonSizeEnum, ButtonVariantEnum } from "@/enums/shop/common.enum";
import { COUPON_TAB_LABEL, CouponTabEnum, CouponTypeEnum } from "@/enums/shop/coupon.enum";
import { useCoupons } from "@/hooks/shop-cart/useCoupons";
import { formatDate, formatWon } from "@/lib/shop/shopFormat";
import { cn } from "@/lib/utils";
import { CouponDTO } from "@/types/shop/coupon.type";
import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

const PAGE = 2; // "쿠폰 더보기"를 누를 때마다 늘어나는 장수

// 쿠폰 한 장 (양쪽 홈이 파인 티켓 모양)
function CouponCard({ coupon }: { coupon: CouponDTO }) {
    const isFixed = coupon.type === CouponTypeEnum.FIXED;

    return (
        <View className="rounded-[14px] border border-outline bg-surface px-[16px] pt-[24px]">
            <View className={cn("h-[28px] self-start justify-center rounded-[8px] px-[12px]", coupon.used ? "bg-field" : "bg-mint")}>
                <Text className={cn("text-[12px] font-pretendard-bold", coupon.used ? "text-muted" : "text-brand-deep")}>{isFixed ? "정액 할인" : "정률 할인"}</Text>
            </View>
            <Text className={cn("mt-[16px] text-[34px] font-pretendard-extrabold", coupon.used ? "text-faint" : "text-brand")}>{isFixed ? formatWon(coupon.value) : `${coupon.value}%`}</Text>
            <Text className="mt-[16px] text-[16px] font-pretendard-bold text-ink">{coupon.name}</Text>
            <Text className="font-pretendard mt-[10px] text-[12px] text-muted">{coupon.minPrice > 0 ? `${formatWon(coupon.minPrice)} 이상 구매 시` : "최소 주문 금액 없음"}</Text>
            <View className="my-[20px] h-px border-t border-dashed border-outline" />
            <View className="mb-[20px] flex-row items-center justify-between">
                <Text className="font-pretendard text-[12px] text-muted">{coupon.expiresAt ? `${formatDate(coupon.expiresAt)}까지` : "사용 기한 없음"}</Text>
                <Text className={cn("text-[14px] font-pretendard-bold", coupon.used ? "text-faint" : "text-brand")}>{coupon.used ? "사용 완료" : "사용 가능"}</Text>
            </View>
        </View>
    );
}

// 쿠폰: "쿠폰받기"(받을 수 있는 쿠폰) / "내 쿠폰". 서버에는 내 쿠폰 조회만 있어 받기 탭은 빈 상태입니다.
export default function CouponPage() {
    const [tab, setTab] = useState<CouponTabEnum>(CouponTabEnum.MINE);
    const [shown, setShown] = useState(PAGE);
    const { data: coupons = [], isLoading, isError, refetch } = useCoupons();

    const tabCount = (item: CouponTabEnum) => (item === CouponTabEnum.MINE ? coupons.length : 0);
    const visible = coupons.slice(0, shown);

    return (
        <ShopLayout>
            <ShopHeader title="쿠폰" />
            <ScrollView contentContainerClassName="pb-[40px]">
                {/* 탭 */}
                <View accessibilityRole="tablist" className="mx-[16px] mt-[10px] flex-row border-b border-line-strong">
                    {[CouponTabEnum.AVAILABLE, CouponTabEnum.MINE].map((item) => (
                        <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: tab === item }} onPress={() => setTab(item)} className={cn("-mb-px flex-1 flex-row items-center justify-center gap-[16px] border-b-[3px] py-[20px]", tab === item ? "border-brand" : "border-transparent")}>
                            <Text className={cn("font-pretendard text-[15px]", tab === item ? "font-pretendard-bold text-ink" : "text-muted")}>{COUPON_TAB_LABEL[item]}</Text>
                            <Text className={cn("text-[15px] font-pretendard-bold", tab === item ? "text-brand" : "text-muted")}>{tabCount(item)}</Text>
                        </Pressable>
                    ))}
                </View>

                {/* 안내 */}
                <View className="mx-[16px] mt-[24px] flex-row items-center gap-[16px] rounded-[14px] bg-[#F3F7F6] px-[16px] py-[24px]">
                    <View className="h-[44px] w-[44px] items-center justify-center rounded-[12px] bg-[#DCF1EB]"><Feather name="percent" size={20} color="#13CDA6" /></View>
                    <View className="flex-1">
                        <Text className="text-[14px] font-pretendard-bold text-ink">받아두면 더 기분 좋은 준비</Text>
                        <Text className="font-pretendard mt-[6px] text-[11px] text-muted">사용 가능한 혜택을 확인해 보세요.</Text>
                    </View>
                </View>

                <View className="mt-[24px] bg-[#F5F8F7] px-[16px] pb-[32px] pt-[20px]">
                    {tab === CouponTabEnum.AVAILABLE && (
                        <Text className="font-pretendard py-[56px] text-center text-[13px] leading-[20px] text-muted">{"지금 받을 수 있는 쿠폰이 없어요.\n받은 쿠폰은 \"내 쿠폰\"에서 확인하세요."}</Text>
                    )}
                    {tab === CouponTabEnum.MINE && (
                        <>
                            {isLoading && <Loading />}
                            {isError && <ErrorComponent message="쿠폰을 불러오지 못했어요." onRetry={() => void refetch()} />}
                            {!isLoading && !isError && coupons.length === 0 && <Text className="font-pretendard py-[56px] text-center text-[13px] text-muted">아직 받은 쿠폰이 없어요.</Text>}
                            {coupons.length > 0 && <Text className="font-pretendard mb-[20px] text-[13px] text-muted">전체 {coupons.length}개</Text>}
                            <View className="gap-[16px]">{visible.map((coupon) => <CouponCard key={coupon.id} coupon={coupon} />)}</View>
                            {coupons.length > shown && (
                                <Button variant={ButtonVariantEnum.WHITE} size={ButtonSizeEnum.LARGE} fullWidth onPress={() => setShown(shown + PAGE)} className="mt-[24px] border border-outline">{`쿠폰 더보기 (${shown} / ${coupons.length})`}</Button>
                            )}
                        </>
                    )}
                    <Text className="mt-[40px] text-[14px] font-pretendard-bold text-ink">쿠폰 이용 안내</Text>
                    <Text className="font-pretendard mt-[16px] text-[12px] leading-[22px] text-muted">{"쿠폰마다 사용 가능한 상품과 조건이 달라요.\n결제 화면에서 적용 가능한 쿠폰을 확인해 주세요.\n자세한 내용은 각 쿠폰의 안내를 확인해 주세요."}</Text>
                </View>
            </ScrollView>
        </ShopLayout>
    );
}
