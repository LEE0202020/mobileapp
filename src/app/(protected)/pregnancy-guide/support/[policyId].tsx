import { router, Stack, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback } from 'react';
import { BackHandler, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AppHeader from '@/components/common/AppHeader';
import PolicyDetail from '@/components/protected/pregnancy-guide/PolicyDetail';
import { layout } from '@/styles/tokens';

// 홈에서 들어왔어도 전체보기로 갑니다. 목록에서 왔으면 그 목록(필터·스크롤 유지)으로 돌아갑니다.
const goToList = () => router.dismissTo('/pregnancy-guide' as Href);

export default function SupportPolicyScreen() {
    const insets = useSafeAreaInsets();
    const { policyId } = useLocalSearchParams<{ policyId: string }>();

    // Android 의 뒤로가기 버튼도 같게 동작합니다.
    useFocusEffect(
        useCallback(() => {
            const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
                goToList();
                return true;
            });
            return () => subscription.remove();
        }, []),
    );

    return (
        <View className="flex-1 items-center bg-canvas">
            {/* iOS 의 밀어서 뒤로가기는 홈으로 갈 수 있어 끕니다. */}
            <Stack.Screen options={{ gestureEnabled: false }} />
            <View className="w-full flex-1" style={{ maxWidth: layout.maxWidth }}>
                <View className="bg-surface" style={{ paddingTop: insets.top }}>
                    <AppHeader title="지원 정보" onBack={goToList} />
                </View>
                <PolicyDetail policyId={Number(policyId)} />
            </View>
        </View>
    );
}
