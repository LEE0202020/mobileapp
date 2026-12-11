import Button from "@/components/common/shop/Button";
import ProductImage from "@/components/common/shop/ProductImage";
import ShopHeader from "@/components/common/shop/ShopHeader";
import ShopLayout from "@/components/common/shop/ShopLayout";
import { ButtonSizeEnum } from "@/enums/shop/common.enum";
import { useCreateReview } from "@/hooks/shop-cart/useOrders";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";

const TITLE_MAX = 100;
const CONTENT_MAX = 2000;

// 리뷰 작성: 별점, 제목, 내용. (사진 첨부는 올릴 곳이 정해지지 않아 아직 없습니다)
export default function ReviewWritePage() {
    const { orderItemId, name, option, imageUrl } = useLocalSearchParams<{ orderItemId: string; name: string; option: string; imageUrl: string }>();
    const [rating, setRating] = useState(0);
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const createReview = useCreateReview();
    const ready = rating > 0 && !!title.trim() && !!content.trim();

    const submit = () => {
        createReview.mutate({ orderItemId: Number(orderItemId), rating, title: title.trim(), content: content.trim(), photos: [] }, {
            onSuccess: () => { Alert.alert("등록했어요", "소중한 리뷰 고맙습니다."); router.back(); },
            onError: (error) => Alert.alert("등록하지 못했어요", error.message),
        });
    };

    return (
        <ShopLayout>
            <ShopHeader title="리뷰 작성" />
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
                <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="px-[16px] pb-[32px] pt-[24px]">
                    <View className="flex-row items-center gap-[16px] rounded-[14px] bg-[#F3F7F6] p-[16px]">
                        <ProductImage uri={imageUrl || null} alt={name} className="h-[64px] w-[64px] rounded-[12px]" />
                        <View className="flex-1">
                            <Text numberOfLines={2} className="text-[14px] font-pretendard-bold text-ink">{name}</Text>
                            {!!option && <Text className="font-pretendard mt-[6px] text-[11px] text-muted">{option}</Text>}
                            <Text className="mt-[6px] text-[11px] font-pretendard-bold text-ink">구매 상품</Text>
                        </View>
                    </View>

                    <View className="mt-[28px] items-center rounded-[14px] bg-[#6D4FD9] py-[24px]">
                        <Text className="text-[13px] font-pretendard-bold text-white">별점을 선택해 주세요</Text>
                        <View className="mt-[20px] flex-row gap-[10px]">
                            {[1, 2, 3, 4, 5].map((n) => (
                                <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n}점`} accessibilityState={{ selected: n === rating }} hitSlop={4} onPress={() => setRating(n)}>
                                    <Ionicons name={n <= rating ? "star" : "star-outline"} size={34} color="#FFEC6B" />
                                </Pressable>
                            ))}
                        </View>
                    </View>

                    <Text className="mb-[10px] mt-[32px] text-[14px] font-pretendard-bold text-ink">리뷰 제목 *</Text>
                    <View className="rounded-[16px] border border-outline px-[16px] pb-[8px] pt-[4px]">
                        <TextInput accessibilityLabel="리뷰 제목" value={title} onChangeText={setTitle} maxLength={TITLE_MAX} placeholder="리뷰 제목을 입력해 주세요" placeholderTextColor="#949698" className="font-pretendard h-[44px] text-[14px] text-ink" />
                        <Text className="font-pretendard text-right text-[10px] text-muted">{title.length} / {TITLE_MAX}</Text>
                    </View>

                    <Text className="mb-[10px] mt-[32px] text-[14px] font-pretendard-bold text-ink">리뷰 내용 *</Text>
                    <View className="rounded-[16px] border border-outline px-[16px] pb-[8px] pt-[8px]">
                        <TextInput accessibilityLabel="리뷰 내용" value={content} onChangeText={setContent} maxLength={CONTENT_MAX} multiline textAlignVertical="top" placeholder="사용감과 만족했던 점을 알려주세요." placeholderTextColor="#949698" className="font-pretendard min-h-[150px] text-[14px] text-ink" />
                        <Text className="font-pretendard text-right text-[10px] text-muted">{content.length} / {CONTENT_MAX.toLocaleString("ko-KR")}</Text>
                    </View>

                    <View className="mt-[32px] rounded-[14px] bg-[#FFF8D6] px-[16px] py-[24px]">
                        <Text className="text-[13px] font-pretendard-bold text-ink">리뷰 작성 안내</Text>
                        <Text className="font-pretendard mt-[16px] text-[11px] leading-[19px] text-muted">{"구매한 상품에 대해 작성할 수 있어요.\n주문 1건당 1개의 리뷰를 남길 수 있어요.\n개인정보가 포함되지 않도록 주의해 주세요."}</Text>
                    </View>
                </ScrollView>
                <View className="border-t border-line-strong px-[16px] py-[12px]">
                    <Button size={ButtonSizeEnum.LARGE} fullWidth disabled={!ready || createReview.isPending} onPress={submit}>{createReview.isPending ? "등록 중..." : "리뷰 등록하기"}</Button>
                </View>
            </KeyboardAvoidingView>
        </ShopLayout>
    );
}
