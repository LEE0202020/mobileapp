import Banner from "@/components/common/shop/Banner";
import ProductCard from "@/components/common/shop/ProductCard";
import SectionTitle from "@/components/common/shop/SectionTitle";
import { BennerToneEnum, ButtonSizeEnum, ButtonVariantEnum } from "@/enums/shop/common.enum";
import { ProductDTO } from "@/types/shop/product.type";
import Button from "@/components/common/shop/Button";
import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { Image, Text, View } from "react-native";

const HERO_IMAGE = require("../../../../assets/images/shop/hero.png");

// 2열 상품 격자 (카드 두 개가 한 줄)
export function ProductGrid({ children }: { children: React.ReactNode }) {
    return <View className="flex-row flex-wrap justify-between gap-y-[40px]">{children}</View>;
}

// 첫 화면 노란 소개 영역
export function HomeHero({ onStart }: { onStart: () => void }) {
    return (
        <View className="bg-[#FFE743] px-[22px] pb-[24px] pt-[36px]">
            <View className="h-[32px] self-start justify-center rounded-full bg-white px-[16px]">
                <Text className="text-[11px] font-pretendard-bold text-brand-deep">FOR MOM &amp; LITTLE ONE</Text>
            </View>
            <Text className="mt-[24px] text-[30px] font-pretendard-extrabold leading-[40px] text-[#284C45]">{"엄마의 오늘과\n아기의 첫날을 위해"}</Text>
            <Text className="font-pretendard mt-[20px] text-[14px] leading-[22px] text-[#5B6560]">{"설레는 첫 만남, 작은 준비부터 함께해요.\n매일에 꼭 필요한 아이템을 한곳에 모았어요."}</Text>
            <Button size={ButtonSizeEnum.LARGE} onPress={onStart} className="mt-[28px] self-start">우리 아기 준비하러 가기</Button>
            <Image source={HERO_IMAGE} accessibilityLabel="아기 용품 바구니와 임산부 일러스트" className="mt-[28px] h-[230px] w-full" resizeMode="contain" />
        </View>
    );
}

// 초록색 안내 배너
export function WeekBanner({ onPress }: { onPress: () => void }) {
    return (
        <View className="mx-[24px] rounded-[28px] bg-brand px-[24px] py-[28px]">
            <Text className="text-[18px] font-pretendard-bold leading-[28px] text-white">{"우리 아기를 만날 날을 생각하며,\n필요한 준비물을 하나씩 살펴보세요."}</Text>
            <Button variant={ButtonVariantEnum.WHITE} size={ButtonSizeEnum.LARGE} fullWidth onPress={onPress} className="mt-[24px]">나의 준비 목록 보기</Button>
        </View>
    );
}

// 산모 인기·추천 상품: 1위는 크게, 2·3위는 나란히, 나머지는 "함께 살펴볼 추천 아이템"
export function PopularSection({ products }: { products: ProductDTO[] }) {
    const [first, second, third, ...rest] = products;
    const [expanded, setExpanded] = useState(false);

    return (
        <View className="px-[24px]">
            <View className="h-[32px] self-start justify-center rounded-full bg-mint px-[16px]">
                <Text className="text-[11px] font-pretendard-bold text-brand-deep">MOM&apos;S FAVORITES</Text>
            </View>
            <View className="mt-[20px]"><SectionTitle title="산모 인기·추천 상품 TOP 10" description="엄마의 편안한 하루를 위한 아이템을 모았어요." /></View>
            {first && <ProductCard product={first} rankLabel="TOP 1" featured large showDescription showOriginal className="mt-[24px]" />}
            <View className="mt-[28px] flex-row justify-between">
                {[second, third].map((product, index) => product && (
                    <ProductCard key={product.id} product={product} rankLabel={`TOP ${index + 2}`} featured showDescription showOriginal className="w-[48%]" />
                ))}
            </View>
            {rest.length > 0 && (
                <>
                    <Text accessibilityRole="header" className="mb-[20px] mt-[48px] text-[17px] font-pretendard-bold text-[#284C45]">함께 살펴볼 추천 아이템</Text>
                    <ProductGrid>
                        {rest.slice(0, expanded ? rest.length : 4).map((product, index) => (
                            <ProductCard key={product.id} product={product} rankLabel={String(index + 4).padStart(2, "0")} showLabel={false} className="w-[48%]" />
                        ))}
                    </ProductGrid>
                    {rest.length > 4 && (
                        <Button variant={ButtonVariantEnum.OUTLINE} size={ButtonSizeEnum.LARGE} fullWidth onPress={() => setExpanded(!expanded)} className="mt-[32px]">{expanded ? "접기" : "더 보기"}</Button>
                    )}
                </>
            )}
        </View>
    );
}

// 처음 만나는, 우리 아기 베스트 (연한 민트 배경)
export function BabyBestSection({ products, hasMore, loading, onMore }: { products: ProductDTO[]; hasMore: boolean; loading: boolean; onMore: () => void }) {
    return (
        <View className="bg-[#E3F8F4] px-[24px] py-[36px]">
            <SectionTitle title="처음 만나는, 우리 아기 베스트" description="작은 일상에 포근함을 더하는 인기 아이템" />
            <View className="mt-[28px]">
                <ProductGrid>
                    {products.map((product) => <ProductCard key={product.id} product={product} showLabel={false} className="w-[48%]" />)}
                </ProductGrid>
            </View>
            {hasMore && (
                <Button variant={ButtonVariantEnum.OUTLINE} size={ButtonSizeEnum.LARGE} fullWidth disabled={loading} onPress={onMore} className="mt-[32px]">{loading ? "불러오는 중..." : "더보기"}</Button>
            )}
        </View>
    );
}

// 노란·보라 이벤트 배너 두 개 (사진은 해당 분류의 인기 상품)
export function EventBanners({ babyImage, giftImage, onBaby, onGift }: { babyImage?: string | null; giftImage?: string | null; onBaby: () => void; onGift: () => void }) {
    return (
        <View className="gap-[14px] px-[24px]">
            <Banner tone={BennerToneEnum.YELLOW} eyebrow="HELLO, LITTLE ONE" title={"후회 없이 고른\n출산 준비 필수템"} action="차근차근 준비하기" imageUri={babyImage ?? "/assets/images/shop/products/11/hd/1-thumb.jpg"} onPress={onBaby} />
            <Banner tone={BennerToneEnum.PURPLE} eyebrow="A GIFT FULL OF LOVE" title={"작은 마음을 담은\n첫 번째 선물"} action="선물 아이템 만나기" imageUri={giftImage ?? "/assets/images/shop/products/14/hd/1-thumb.jpg"} onPress={onGift} />
        </View>
    );
}

// 맨 아래 초록색 안내 세 줄
export function HomeFooterBanner() {
    const rows: { icon: "package" | "heart" | "user"; title: string; sub: string }[] = [
        { icon: "package", title: "주차에 맞춰 차근차근", sub: "나에게 필요한 준비부터" },
        { icon: "heart", title: "취향을 담아 차곡차곡", sub: "마음에 드는 아이템은 찜하기" },
        { icon: "user", title: "작은 시작에 다정함을", sub: "소중한 첫 만남을 위한 선물" },
    ];

    return (
        <View className="mx-[24px] gap-[24px] rounded-[28px] bg-brand px-[24px] py-[28px]">
            {rows.map(({ icon, title, sub }) => (
                <View key={title} className="flex-row items-center gap-[16px]">
                    <Feather name={icon} size={26} color="#FFFFFF" />
                    <View>
                        <Text className="text-[15px] font-pretendard-bold text-white">{title}</Text>
                        <Text className="font-pretendard mt-[2px] text-[11px] text-white/90">{sub}</Text>
                    </View>
                </View>
            ))}
        </View>
    );
}
