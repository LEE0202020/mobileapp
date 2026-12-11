import { formatWon } from "@/lib/shop/shopFormat";
import { PriceSummary } from "@/types/shop/cart.type";
import { Text, View } from "react-native";

interface PriceCardProps {
    title: string;         // 카드 제목 (예: 주문 예상 금액)
    summary: PriceSummary;
    children?: React.ReactNode; // 아래에 놓을 버튼
    pointOnly?: boolean;   // 할인 금액 없이 적립 예정만 적습니다 (장바구니)
}

// 금액 한 줄
function Row({ label, value, mint = false }: { label: string; value: string; mint?: boolean }) {
    return (
        <View className="flex-row items-center justify-between py-[7px]">
            <Text className="font-pretendard text-[13px] text-muted">{label}</Text>
            <Text className={mint ? "text-[14px] font-pretendard-bold text-brand" : "text-[14px] font-pretendard-bold text-ink"}>{value}</Text>
        </View>
    );
}

// 주문 금액 카드: 총 상품 금액 → 할인 → 쿠폰 → 배송비 → 결제 예정 금액
export default function PriceCard({ title, summary, children, pointOnly = false }: PriceCardProps) {
    const { productTotal, productDiscount, couponDiscount, shippingFee, total, expectedPoint } = summary;
    const saved = productDiscount + couponDiscount;

    return (
        <View className="rounded-[14px] border border-outline bg-surface px-[22px] py-[24px]">
            <Text className="text-[18px] font-pretendard-bold text-ink">{title}</Text>
            <View className="mt-[16px]">
                <Row label="총 상품 금액" value={formatWon(productTotal)} />
                <Row label="상품 할인" value={productDiscount > 0 ? `-${formatWon(productDiscount)}` : "0원"} mint={productDiscount > 0} />
                <Row label="쿠폰 할인" value={couponDiscount > 0 ? `-${formatWon(couponDiscount)}` : "0원"} mint={couponDiscount > 0} />
                <Row label="배송비" value={shippingFee === 0 ? "무료" : formatWon(shippingFee)} />
            </View>
            <View className="mt-[16px] flex-row items-center justify-between border-t border-line-strong pt-[16px]">
                <Text className="text-[14px] font-pretendard-bold text-ink">결제 예정 금액</Text>
                <Text className="text-[20px] font-pretendard-extrabold text-brand">{formatWon(total)}</Text>
            </View>
            {(pointOnly || saved > 0) && (
                <View className="mt-[20px] h-[36px] items-center justify-center rounded-full bg-mint">
                    <Text className="text-[12px] font-pretendard-bold text-brand-deep">{pointOnly ? `총 ${formatWon(expectedPoint)} 적립 예정` : `${formatWon(saved)} 할인 · ${expectedPoint.toLocaleString("ko-KR")}P 적립 예정`}</Text>
                </View>
            )}
            {children}
        </View>
    );
}
