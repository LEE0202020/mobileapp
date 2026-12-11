import Loading from "@/components/common/Loading";
import ShopPagination from "@/components/common/shop/ShopPagination";
import { INQUIRY_STATUS_LABEL, InquiryStatusEnum } from "@/enums/shop/product.enum";
import { useInquiries } from "@/hooks/shop-cart/useProducts";
import { formatDate } from "@/lib/shop/shopFormat";
import { cn } from "@/lib/utils";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

// 상품 문의: 눌러서 질문과 답변을 펼칩니다.
export default function ProductInquiries({ productId }: { productId: number }) {
    const [page, setPage] = useState(1);
    const [openId, setOpenId] = useState<number | null>(null);
    const { data, isLoading, isError } = useInquiries(productId, page);
    const inquiries = data?.items ?? [];

    return (
        <View>
            <View className="flex-row items-start justify-between">
                <View className="flex-1 pr-[12px]">
                    <Text accessibilityRole="header" className="text-[20px] font-pretendard-bold text-ink">상품 문의</Text>
                    <Text className="font-pretendard mt-[10px] text-[12px] text-muted">궁금한 점을 남겨주시면 안내해 드려요.</Text>
                </View>
                <Pressable accessibilityRole="button" onPress={() => Alert.alert("문의하기", "준비 중이에요. 고객센터를 이용해 주세요.")} className="h-[36px] items-center justify-center rounded-full border border-brand px-[16px]"><Text className="text-[12px] font-pretendard-bold text-brand-deep">문의하기</Text></Pressable>
            </View>

            <View className="mt-[20px] border-t border-ink">
                {isLoading && <Loading />}
                {isError && <Text className="font-pretendard py-[32px] text-center text-[13px] text-muted">문의를 불러오지 못했어요.</Text>}
                {!isLoading && !isError && inquiries.length === 0 && <Text className="font-pretendard py-[40px] text-center text-[13px] text-muted">등록된 문의가 없어요.</Text>}
                {inquiries.map((item) => {
                    const open = openId === item.id;
                    const answered = item.status === InquiryStatusEnum.ANSWERED;
                    return (
                        <View key={item.id} className="border-b border-line-strong">
                            <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpenId(open ? null : item.id)} className="py-[20px]">
                                <View className="flex-row items-center gap-[10px]">
                                    <View className={cn("h-[24px] justify-center rounded-full px-[12px]", answered ? "bg-mint" : "bg-field")}><Text className={cn("text-[10px] font-pretendard-bold", answered ? "text-brand-deep" : "text-muted")}>{INQUIRY_STATUS_LABEL[item.status]}</Text></View>
                                    <Text className="font-pretendard text-[10px] text-muted">{item.author} · {formatDate(item.createdAt)}</Text>
                                </View>
                                <View className="mt-[16px] flex-row items-center justify-between">
                                    <Text numberOfLines={open ? undefined : 1} className="font-pretendard flex-1 text-[13px] text-ink">{item.title || item.question}</Text>
                                    <Ionicons name={open ? "chevron-up" : "chevron-down"} size={14} color="#949BA1" />
                                </View>
                            </Pressable>
                            {open && (
                                <View className="pb-[16px]">
                                    <Text className="font-pretendard text-[12px] leading-[19px] text-muted">{item.question}</Text>
                                    {!!item.answer && <View className="mt-[16px] rounded-[16px] bg-[#F3F7F6] p-[16px]"><Text className="text-[11px] font-pretendard-bold text-brand-deep">답변</Text><Text className="font-pretendard mt-[10px] text-[12px] leading-[19px] text-ink">{item.answer}</Text></View>}
                                </View>
                            )}
                        </View>
                    );
                })}
            </View>
            <ShopPagination page={page} totalPages={data?.total_pages ?? 1} onChange={setPage} />
        </View>
    );
}
