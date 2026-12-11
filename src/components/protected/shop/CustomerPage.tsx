import ShopHeader from "@/components/common/shop/ShopHeader";
import ShopLayout from "@/components/common/shop/ShopLayout";
import { FREE_SHIPPING_PRICE, SHIPPING_FEE } from "@/lib/price";
import { formatWon } from "@/lib/shop/shopFormat";
import { SHOP_ROUTE } from "@/lib/shop/shopRoutes";
import { cn } from "@/lib/utils";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, TextInput, View } from "react-native";

// 자주 찾는 질문 (정해진 안내 문구입니다. 서버 데이터가 아닙니다)
const FAQ = [
    { q: "배송은 얼마나 걸리나요?", a: `주문 확인 후 영업일 기준 1~2일 안에 출고돼요. ${formatWon(FREE_SHIPPING_PRICE)} 이상 구매하면 무료배송이고, 그 아래는 배송비 ${formatWon(SHIPPING_FEE)}이 붙어요. 제주·도서산간 지역은 추가 비용이 있을 수 있어요.` },
    { q: "교환·반품은 어떻게 하나요?", a: "상품 수령 후 7일 이내에 주문 내역에서 신청해 주세요. 사용·세탁 전 상품 상태와 구성을 확인해 주세요." },
    { q: "환불은 언제 완료되나요?", a: "반품이 접수되고 상품 확인이 끝나면 순서대로 환불돼요. 자세한 일정은 1:1 문의로 알려드려요." },
    { q: "쿠폰은 어떻게 사용하나요?", a: "주문서의 쿠폰 · 적립금 영역에서 적용 가능한 쿠폰을 고를 수 있어요. 쿠폰마다 최소 주문 금액과 기한이 달라요." },
];

// 쇼핑 이용 안내 네 칸: 누르면 해당 화면으로 가거나 안내를 펼칩니다.
const GUIDES = [
    { label: "주문·결제", icon: "receipt-outline" as const, href: SHOP_ROUTE.orderHistory },
    { label: "배송 안내", icon: "cube-outline" as const, faq: 0 },
    { label: "교환·반품", icon: "swap-horizontal-outline" as const, faq: 1 },
    { label: "쿠폰·혜택", icon: "pricetag-outline" as const, href: SHOP_ROUTE.coupon },
];

// 상담 방법 세 칸 (아이콘은 assets/images/shop/icon)
const HELP_MENUS = [
    { title: "1:1 문의", sub: "문의 남기기", image: require("../../../../assets/images/shop/icon/quick-2.png") },
    { title: "채팅 상담", sub: "채팅 시작하기", image: require("../../../../assets/images/shop/icon/quick-4.png") },
    { title: "나의 문의", sub: "답변 확인하기", image: require("../../../../assets/images/shop/icon/quick-2.png") },
];

// 고객센터: 검색 → 상담 방법 → 이용 안내 → 자주 찾는 질문 → 운영 시간
export default function CustomerPage() {
    const [search, setSearch] = useState("");
    const [openIndex, setOpenIndex] = useState<number | null>(null);
    const [showAll, setShowAll] = useState(false);

    // 질문에 검색어가 들어간 것만 보여 줍니다.
    const keyword = search.trim();
    const faqs = FAQ.map((item, index) => ({ ...item, index })).filter(({ q, a }) => !keyword || q.includes(keyword) || a.includes(keyword));
    const shownFaqs = showAll || keyword ? faqs : faqs.slice(0, 3);
    const comingSoon = (name: string) => Alert.alert(name, "준비 중이에요. 조금만 기다려 주세요.");

    return (
        <ShopLayout>
            <ShopHeader title="고객센터" />
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="px-[16px] pb-[40px] pt-[24px]">
                {/* 검색 */}
                <View className="rounded-[14px] bg-[#FFEC6B] px-[16px] pb-[20px] pt-[20px]">
                    <Text className="text-[11px] font-pretendard-bold text-brand-deep">NESTEP HELP</Text>
                    <Text accessibilityRole="header" className="mt-[10px] text-[20px] font-pretendard-extrabold text-ink">무엇을 도와드릴까요?</Text>
                    <Text className="font-pretendard mt-[10px] text-[12px] text-[#6B6538]">작은 궁금함도 편하게 물어보세요.</Text>
                    <View className="mt-[20px] h-[44px] flex-row items-center rounded-[12px] bg-white px-[16px]">
                        <TextInput accessibilityLabel="자주 찾는 질문 검색" value={search} onChangeText={setSearch} placeholder="궁금한 내용을 검색해 보세요" placeholderTextColor="#949698" className="font-pretendard flex-1 text-[12px] text-ink" />
                        <Ionicons name="search" size={18} color="#13CDA6" />
                    </View>
                </View>

                <Text accessibilityRole="header" className="mb-[20px] mt-[48px] text-[17px] font-pretendard-bold text-ink">어떤 도움이 필요하신가요?</Text>
                <View className="flex-row gap-[10px]">
                    {HELP_MENUS.map(({ title, sub, image }) => (
                        <Pressable key={title} accessibilityRole="button" onPress={() => comingSoon(title)} className="flex-1 items-center rounded-[20px] bg-[#E6F8F5] px-[8px] py-[24px] active:opacity-80">
                            <Image source={image} className="h-[44px] w-[44px]" resizeMode="contain" />
                            <Text className="mt-[16px] text-[14px] font-pretendard-bold text-ink">{title}</Text>
                            <Text className="font-pretendard mt-[6px] text-[10px] text-muted">{sub}</Text>
                        </Pressable>
                    ))}
                </View>

                <Text accessibilityRole="header" className="mb-[20px] mt-[48px] text-[17px] font-pretendard-bold text-ink">쇼핑 이용 안내</Text>
                <View className="flex-row flex-wrap justify-between gap-y-[10px]">
                    {GUIDES.map((guide) => (
                        <Pressable key={guide.label} accessibilityRole="button" onPress={() => (guide.href ? router.push(guide.href) : (setOpenIndex(guide.faq ?? null), setShowAll(true)))} className="h-[56px] w-[48.5%] flex-row items-center gap-[16px] rounded-[16px] border border-outline bg-surface px-[16px] active:opacity-80">
                            <Ionicons name={guide.icon} size={20} color="#13CDA6" />
                            <Text className="text-[13px] font-pretendard-bold text-ink">{guide.label}</Text>
                        </Pressable>
                    ))}
                </View>

                <View className="mb-[4px] mt-[48px] flex-row items-center justify-between">
                    <Text accessibilityRole="header" className="text-[17px] font-pretendard-bold text-ink">자주 찾는 질문</Text>
                    {!keyword && <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setShowAll(!showAll)}><Text className="text-[12px] font-pretendard-bold text-brand-deep">{showAll ? "접기" : "전체보기"}</Text></Pressable>}
                </View>
                {shownFaqs.length === 0 && <Text className="font-pretendard py-[32px] text-center text-[13px] text-muted">검색 결과가 없어요.</Text>}
                {shownFaqs.map(({ q, a, index }) => (
                    <View key={q} className="border-b border-line-strong">
                        <Pressable accessibilityRole="button" accessibilityState={{ expanded: openIndex === index }} onPress={() => setOpenIndex(openIndex === index ? null : index)} className="flex-row items-center justify-between py-[24px]">
                            <Text className="font-pretendard flex-1 text-[13px] text-ink">{q}</Text>
                            <Ionicons name={openIndex === index ? "chevron-up" : "chevron-forward"} size={14} color="#949BA1" />
                        </Pressable>
                        {openIndex === index && <Text className={cn("font-pretendard pb-[20px] text-[12px] leading-[20px] text-muted")}>{a}</Text>}
                    </View>
                ))}

                <View className="mt-[40px] rounded-[14px] bg-[#F3F7F6] px-[16px] py-[24px]">
                    <Text className="text-[14px] font-pretendard-bold text-ink">상담 운영 안내</Text>
                    <Text className="font-pretendard mt-[16px] text-[12px] leading-[22px] text-muted">{"평일 09:00–18:00 · 점심 12:00–13:00\n주말 및 공휴일 휴무"}</Text>
                </View>
            </ScrollView>
        </ShopLayout>
    );
}
