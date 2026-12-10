import { layout } from '@/styles/tokens';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// 모든 베이비샵 화면의 바깥 틀: 모바일은 전체 너비, 태블릿·PC 는 가운데 한 열
export default function ShopLayout({ children }: { children: ReactNode }) {
    const insets = useSafeAreaInsets();

    return (
        <View className="flex-1 items-center bg-white">
            <View
                className="w-full flex-1 overflow-hidden bg-surface web:border-x web:border-line-strong"
                style={{ maxWidth: layout.maxWidth, paddingTop: insets.top, paddingBottom: insets.bottom }}
            >
                {children}
            </View>
        </View>
    );
}
