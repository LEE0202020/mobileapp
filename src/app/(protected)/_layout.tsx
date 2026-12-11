import { Stack, usePathname } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import MainTabBar, { getMainTab } from '@/components/common/MainTabBar';
import NotificationPush from '@/components/protected/NotificationPush';
import { useGuardianView } from '@/hooks/pregnancy/useGuardianView';

/** TODO: 인증 구현 후 로그인 여부 확인을 추가합니다. */
export default function ProtectedLayout() {
    const insets = useSafeAreaInsets();
    const pathname = usePathname();
    const mainTab = getMainTab(pathname);
    // 종료된 임신을 보는 동안에는 푸터가 그 임신의 기록 메뉴로 바뀝니다.
    const { ended } = useGuardianView(mainTab?.pregnancyId);
    const showTabBar = mainTab !== null;

    // 공통 푸터는 Stack 밖에 둬서 화면이 넘어갈 때 함께 움직이지 않습니다.
    // 푸터가 하단 안전 영역을 차지하므로, 푸터가 보이는 동안 화면에는 하단 안전 영역이 없는 것으로 알려줍니다.
    return (
        <View style={{ flex: 1 }}>
            <NotificationPush />
            <SafeAreaInsetsContext.Provider value={showTabBar ? { ...insets, bottom: 0 } : insets}>
                <View style={{ flex: 1 }}>
                    <Stack screenOptions={{ headerShown: false }} />
                </View>
            </SafeAreaInsetsContext.Provider>
            {showTabBar && <MainTabBar pathname={pathname} ended={ended} />}
        </View>
    );
}
