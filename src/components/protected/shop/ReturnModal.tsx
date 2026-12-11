import Button from "@/components/common/shop/Button";
import { ButtonSizeEnum, ButtonVariantEnum } from "@/enums/shop/common.enum";
import { RETURN_TYPE_LABEL, ReturnTypeEnum } from "@/enums/shop/order.enum";
import { useCreateReturn } from "@/hooks/shop-cart/useOrders";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, Text, TextInput, View } from "react-native";

interface ReturnModalProps {
    orderId: number | null; // 신청할 주문 (null 이면 닫힘)
    onClose: () => void;
}

// 교환·반품 신청 창: 교환/반품을 고르고 사유를 적어 보냅니다.
export default function ReturnModal({ orderId, onClose }: ReturnModalProps) {
    const [type, setType] = useState<ReturnTypeEnum>(ReturnTypeEnum.RETURN);
    const [reason, setReason] = useState("");
    const createReturn = useCreateReturn(orderId ?? 0);

    const close = () => { setReason(""); onClose(); };
    const submit = () => {
        createReturn.mutate({ type, reason: reason.trim() }, {
            onSuccess: () => { Alert.alert("신청했어요", `${RETURN_TYPE_LABEL[type]} 신청이 접수되었어요.`); close(); },
            onError: (error) => Alert.alert("신청하지 못했어요", error.message),
        });
    };

    return (
        <Modal visible={orderId !== null} transparent animationType="slide" onRequestClose={close}>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1 justify-end bg-scrim">
                <View className="rounded-t-[20px] bg-surface px-[16px] pb-[32px] pt-[24px]">
                    <Text accessibilityRole="header" className="text-[18px] font-pretendard-bold text-ink">교환·반품 신청</Text>
                    <View className="mt-[20px] flex-row gap-[10px]">
                        {[ReturnTypeEnum.EXCHANGE, ReturnTypeEnum.RETURN].map((item) => (
                            <Pressable key={item} accessibilityRole="radio" accessibilityState={{ checked: type === item }} onPress={() => setType(item)} className={cn("h-[44px] flex-1 items-center justify-center rounded-full border", type === item ? "border-brand bg-brand" : "border-outline")}>
                                <Text className={cn("text-[13px] font-pretendard-bold", type === item ? "text-white" : "text-ink")}>{RETURN_TYPE_LABEL[item]}</Text>
                            </Pressable>
                        ))}
                    </View>
                    <TextInput accessibilityLabel="신청 사유" value={reason} onChangeText={setReason} multiline maxLength={1000} placeholder="사유를 적어 주세요" placeholderTextColor="#949698" className="font-pretendard mt-[20px] min-h-[110px] rounded-[16px] border border-outline px-[16px] py-[12px] text-[14px] text-ink" textAlignVertical="top" />
                    <View className="mt-[24px] flex-row gap-[10px]">
                        <Button variant={ButtonVariantEnum.LINE} size={ButtonSizeEnum.LARGE} onPress={close} className="flex-1">닫기</Button>
                        <Button size={ButtonSizeEnum.LARGE} disabled={!reason.trim() || createReturn.isPending} onPress={submit} className="flex-1">신청하기</Button>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}
