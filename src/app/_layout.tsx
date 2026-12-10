import '@/global.css';

import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';

import AppLoadingScreen from '@/components/common/AppLoadingScreen';
import { fontAssets } from '@/constants/fonts';
import ReactQueryProvider from '@/providers/ReactQueryProvider';
import { useAuthStore } from '@/stores/useAuthStore';

SplashScreen.preventAutoHideAsync();
// 웹에서 소셜 로그인 팝업이 앱 주소로 돌아오면 팝업을 닫고 결과를 로그인 화면에 전달합니다. (네이티브에서는 아무 동작 없음)
WebBrowser.maybeCompleteAuthSession();

export default function RootLayout() {
    const [loaded, error] = useFonts({
        ...fontAssets,
        // 아이콘이 늦게 나타나지 않도록 아이콘 글꼴도 함께 불러옵니다.
        ...Feather.font,
        ...Ionicons.font,
        ...MaterialCommunityIcons.font,
    });
    const authStatus = useAuthStore((state) => state.status);
    const hydrateAuth = useAuthStore((state) => state.hydrate);

    // 앱 시작 시 기기에 저장된 토큰으로 로그인 여부를 확인합니다.
    useEffect(() => {
        hydrateAuth();
    }, [hydrateAuth]);

    const fontsReady = loaded || error !== null;

    // 폰트가 준비되면 네이티브 스플래시를 내리고, 이후 로그인 확인 중에는 로딩 화면을 보여줍니다.
    useEffect(() => {
        if (fontsReady) SplashScreen.hideAsync();
    }, [fontsReady]);

    if (!fontsReady) return null;
    if (authStatus === 'loading') return <AppLoadingScreen />;

    const loggedIn = authStatus === 'authenticated';

    // Stack.Protected: 로그인 여부에 따라 보여줄 화면 묶음만 등록합니다.
    // 상태가 바뀌면 이전 묶음은 스택에서 제거되고 다른 묶음의 첫 화면으로 이동하므로
    // 로그인 직후 홈이 한 번만 쌓이고, 로그아웃하면 로그인 화면만 남습니다.
    return (
        <ReactQueryProvider key={authStatus}>
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false }}>
                <Stack.Protected guard={loggedIn}>
                    <Stack.Screen name="(protected)" />
                </Stack.Protected>
                <Stack.Protected guard={!loggedIn}>
                    <Stack.Screen name="(auth)" />
                </Stack.Protected>
            </Stack>
        </ReactQueryProvider>
    );
}
