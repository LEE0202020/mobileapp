import Banner from "@/components/common/shop/Banner";
import ProductCard from "@/components/common/shop/ProductCard";
import SectionTitle from "@/components/common/shop/SectionTitle";
import { BennerToneEnum, ButtonSizeEnum, ButtonVariantEnum } from "@/enums/shop/common.enum";
import { ProductDTO } from "@/types/shop/product.type";
import Button from "@/components/common/shop/Button";
import { Feather } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Animated, Easing, Image, Text, View } from "react-native";

const HERO_IMAGE = require("../../../../assets/images/shop/hero.png");

// 2열 상품 격자 (카드 두 개가 한 줄)
export function ProductGrid({ children }: { children: React.ReactNode }) {
    return <View className="flex-row flex-wrap justify-between gap-y-[40px]">{children}</View>;
}

// 배너에 둥둥 떠 있는 아기용품: [그림, 위치]
const HERO_ITEMS = [
    ["🍼", "right-[6px] top-[8px]"],
    ["👕", "left-[6px] top-[16px]"],
    ["🧦", "left-[10px] bottom-[10px]"],
    ["💛", "right-[10px] bottom-[18px]"],
] as const;

// 첫 화면 노란 소개 영역: 그림 뒤가 가장 밝고 바깥으로 갈수록 노랑이 진해집니다.
export function HomeHero() {
    const [float] = useState(() => new Animated.Value(0));

    useEffect(() => {
        const loop = Animated.loop(Animated.sequence([
            Animated.timing(float, { toValue: -8, duration: 2600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
            Animated.timing(float, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ]));
        loop.start();
        return () => loop.stop();
    }, [float]);

    return (
        <View
            className="px-[16px] pb-[20px] pt-[32px]"
            style={{ backgroundColor: "#FFEC6B", backgroundImage: "radial-gradient(circle at 50% 72%, #FFFDF4 0%, #FFF8D6 28%, #FFF2A6 62%, #FFEC6B 100%)" }}
        >
            <Text className="font-nanum-round-extrabold text-[28px] leading-[38px] text-ink">{"엄마의 오늘과\n아기의 첫날을 위해"}</Text>
            <Text className="font-pretendard mt-[14px] text-[14px] leading-[22px] text-body">{"설레는 첫 만남, 작은 준비부터 함께해요.\n매일에 꼭 필요한 아이템을 한곳에 모았어요."}</Text>
            <View className="mt-[16px] items-center">
                <Image source={HERO_IMAGE} accessibilityLabel="아기 용품 바구니와 임산부 일러스트" className="h-[200px] w-[74%]" resizeMode="contain" />
                {HERO_ITEMS.map(([icon, position]) => (
                    <Animated.View key={icon} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className={`absolute ${position}`} style={{ transform: [{ translateY: float }] }}>
                        <Text className="text-[20px]">{icon}</Text>
                    </Animated.View>
                ))}
            </View>
        </View>
    );
}

// 산모 인기·추천 상품: 1위는 크게, 2·3위는 나란히, 나머지는 "함께 살펴볼 추천 아이템"
export function PopularSection({ products }: { products: ProductDTO[] }) {
    const [first, second, third, ...rest] = products;
    const [expanded, setExpanded] = useState(false);

    return (
        <View className="px-[16px]">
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
                    <Text accessibilityRole="header" className="mb-[20px] mt-[48px] text-[17px] font-pretendard-bold text-ink">함께 살펴볼 추천 아이템</Text>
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

// 처음 만나는, 우리 아기 베스트 (연한 민트 배경). 처음엔 4개만 보이고 "더보기"를 누르면 모두 보입니다.
export function BabyBestSection({ products }: { products: ProductDTO[] }) {
    const [expanded, setExpanded] = useState(false);

    return (
        <View className="bg-[#E3F8F4] px-[16px] py-[36px]">
            <SectionTitle title="처음 만나는, 우리 아기 베스트" description="작은 일상에 포근함을 더하는 인기 아이템" />
            <View className="mt-[28px]">
                <ProductGrid>
                    {(expanded ? products : products.slice(0, 4)).map((product) => <ProductCard key={product.id} product={product} showLabel={false} className="w-[48%]" />)}
                </ProductGrid>
            </View>
            {products.length > 4 && (
                <Button variant={ButtonVariantEnum.OUTLINE} size={ButtonSizeEnum.LARGE} fullWidth onPress={() => setExpanded(!expanded)} className="mt-[32px]">{expanded ? "접기" : "더보기"}</Button>
            )}
        </View>
    );
}

// 노란·보라 이벤트 배너 두 개 (사진은 해당 분류의 인기 상품)
export function EventBanners({ babyImage, giftImage, onBaby, onGift }: { babyImage?: string | null; giftImage?: string | null; onBaby: () => void; onGift: () => void }) {
    return (
        <View className="gap-[14px] px-[16px]">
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
        <View className="mx-[16px] gap-[24px] rounded-[14px] bg-brand px-[16px] py-[28px]">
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
