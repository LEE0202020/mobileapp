import { ButtonSizeEnum, ButtonVariantEnum } from "@/enums/shop/common.enum";
import { cn } from "@/lib/button";
import { BUTTON_STYLES } from "@/styles/shop-button.style"
import { Pressable, PressableProps, Text } from "react-native";

interface ButtonProps extends Omit<PressableProps, "children"> {
    variant?: ButtonVariantEnum;
    size?: ButtonSizeEnum;
    fullWidth?: boolean;
    className?: string;
    children?: React.ReactNode;
}

// 공통 버튼 (모양은 variant, 크기는 size 로 고릅니다)
export default function Button({
    variant = ButtonVariantEnum.PRIMARY,
    size = ButtonSizeEnum.MEDIUM,
    fullWidth = false,
    disabled,
    className,
    children,
    ...props
}: ButtonProps) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !!disabled }}
            disabled={disabled}
            className={cn(
                BUTTON_STYLES.base,
                BUTTON_STYLES.variant[variant],
                BUTTON_STYLES.size[size],
                "rounded-[12px]", // 앱의 다른 화면 버튼과 같은 모서리
                fullWidth && "w-full",
                disabled && BUTTON_STYLES.disabled,
                className,
            )}
            {...props}
        >
            {/* 문자열은 Text 로 감싸 글자 스타일을 적용하고, 아이콘 등은 그대로 보여 줍니다. */}
            {typeof children === "string" ? (
                <Text className={cn(BUTTON_STYLES.textBase, BUTTON_STYLES.text[variant], BUTTON_STYLES.textSize[size])}>
                    {children}
                </Text>
            ) : children}
        </Pressable>
    );
}
