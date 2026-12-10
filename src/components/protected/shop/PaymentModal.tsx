import Button from "@/components/common/shop/Button";
import { ButtonSizeEnum, ButtonVariantEnum } from "@/enums/shop/common.enum";
import { formatWon } from "@/lib/shop/shopFormat";
import { useEffect, useRef, useState } from "react";
import { Modal, Text, View } from "react-native";

interface PaymentModalProps {
    title: string; // 고른 결제 수단
    amount: number;
    confirmLabel: string;
    onClose: () => void;
    onPaid: () => void;
}

// 테스트용 결제창: 실제 은행·카드사와 연결되어 있지 않습니다.
export default function PaymentModal({ title, amount, confirmLabel, onClose, onPaid }: PaymentModalProps) {
    const [paying, setPaying] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(timer.current), []);

    const pay = () => {
        setPaying(true);
        timer.current = setTimeout(onPaid, 1200);
    };

    return (
        <Modal visible transparent animationType="slide" onRequestClose={() => { if (!paying) onClose(); }}>
            <View className="flex-1 justify-end bg-scrim">
                <View className="rounded-t-[28px] bg-surface px-[24px] pb-[32px] pt-[24px]">
                    <Text accessibilityRole="header" className="text-[18px] font-pretendard-bold text-[#284C45]">{title}</Text>
                    <Text className="font-pretendard mt-[10px] text-[12px] text-muted">테스트 결제창이에요. 실제로 결제되지 않아요.</Text>
                    <Text className="mt-[24px] text-right text-[26px] font-pretendard-extrabold text-brand">{formatWon(amount)}</Text>
                    <View className="mt-[28px] flex-row gap-[10px]">
                        <Button variant={ButtonVariantEnum.LINE} size={ButtonSizeEnum.LARGE} disabled={paying} onPress={onClose} className="flex-1">취소</Button>
                        <Button size={ButtonSizeEnum.LARGE} disabled={paying} onPress={pay} className="flex-1">{paying ? "처리 중..." : confirmLabel}</Button>
                    </View>
                </View>
            </View>
        </Modal>
    );
}
