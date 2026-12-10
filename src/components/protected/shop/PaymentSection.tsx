import { PAYMENT_METHOD_LABEL, PaymentMethodEnum } from "@/enums/shop/order.enum";
import { cn } from "@/lib/utils";
import { Pressable, Text, View } from "react-native";

const METHODS = [PaymentMethodEnum.CARD, PaymentMethodEnum.EASY_PAY, PaymentMethodEnum.BANK_TRANSFER, PaymentMethodEnum.VIRTUAL_ACCOUNT];

// 결제 수단 선택 (누르면 선택만 됩니다)
export default function PaymentSection({ value, onChange }: { value: PaymentMethodEnum; onChange: (next: PaymentMethodEnum) => void }) {
    return (
        <View className="rounded-[28px] border border-outline px-[20px] py-[20px]">
            <View accessibilityRole="radiogroup" accessibilityLabel="결제 수단" className="flex-row flex-wrap justify-between gap-y-[10px]">
                {METHODS.map((item) => (
                    <Pressable key={item} accessibilityRole="radio" accessibilityState={{ checked: value === item }} onPress={() => onChange(item)} className={cn("h-[44px] w-[48%] items-center justify-center rounded-full border", value === item ? "border-brand" : "border-outline")}>
                        <Text className={cn("text-[13px] font-pretendard-bold", value === item ? "text-brand" : "text-[#284C45]")}>{PAYMENT_METHOD_LABEL[item]}</Text>
                    </Pressable>
                ))}
            </View>
        </View>
    );
}
