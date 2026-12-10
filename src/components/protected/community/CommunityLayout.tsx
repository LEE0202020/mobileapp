import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { layout } from '@/styles/tokens';

import Toast from './Toast';

/**
 * 모든 커뮤니티 화면의 바깥 틀.
 * 모바일은 전체 너비, 태블릿·PC 는 가운데 정렬된 한 열로 보여줍니다.
 */
export default function CommunityLayout({ children }: { children: ReactNode }) {
    const insets = useSafeAreaInsets();
    // 키보드가 열리면 하단 안전 영역은 키보드에 가려지므로 여백을 빼야 입력 도구가 키보드에 바로 붙습니다.
    const keyboardVisible = useKeyboardVisible();

    return (
        <View className="flex-1 items-center bg-white">
            <KeyboardAvoidingView
                behavior={Platform.OS === 'web' ? undefined : 'padding'}
                style={{ flex: 1, width: '100%', maxWidth: layout.maxWidth }}
            >
                <View
                    className="flex-1 overflow-hidden bg-surface web:border-x web:border-line-strong"
                    style={{ paddingTop: insets.top, paddingBottom: keyboardVisible ? 0 : insets.bottom }}
                >
                    {children}
                    <Toast />
                </View>
            </KeyboardAvoidingView>
        </View>
    );
}
