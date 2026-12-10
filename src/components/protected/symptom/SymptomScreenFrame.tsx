import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/api/client';
import AppHeader from '@/components/common/AppHeader';
import PullToRefresh from '@/components/common/PullToRefresh';
import GuardianReadOnlyBanner from '@/components/protected/GuardianReadOnlyBanner';

import SymptomButton from './SymptomButton';
import { common, palette } from './symptomStyles';

interface SymptomScreenFrameProps {
    children: ReactNode;
    footer?: ReactNode;
    scrollEnabled?: boolean;
}

/** 증상일지 화면 공통 틀: 안전 영역, 헤더, 스크롤, 키보드 가림 방지, 하단 영역 */
export default function SymptomScreenFrame({
    children, footer, scrollEnabled = true,
}: SymptomScreenFrameProps) {
    // 네이티브 SafeAreaView 는 (protected)/_layout.tsx 가 탭바 표시 중에 덮어쓰는 하단 안전 영역(0)을 무시해
    // 탭바 위에 흰 여백이 생깁니다. 훅은 그 값을 따르므로, 탭바가 있으면 하단 여백이 0이 됩니다.
    const insets = useSafeAreaInsets();
    const { pregnancyId } = useLocalSearchParams<{ pregnancyId: string }>();
    return (
        <View style={[styles.safe, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
            <AppHeader title="증상 일지" />
            <KeyboardAvoidingView style={styles.body} behavior="padding">
                <ScrollView
                    style={styles.body}
                    contentContainerStyle={styles.content}
                    scrollEnabled={scrollEnabled}
                    keyboardShouldPersistTaps="handled"
                    // 강도 슬라이더를 끄는 동안에는 새로고침이 끼어들지 않게 합니다.
                    refreshControl={<PullToRefresh enabled={scrollEnabled} />}
                >
                    <GuardianReadOnlyBanner pregnancyId={pregnancyId} />
                    {children}
                </ScrollView>
            </KeyboardAvoidingView>
            {footer}
        </View>
    );
}

/** 불러오는 중이거나 불러오지 못했을 때의 안내 화면 */
export function SymptomStatus({ error, onRetry }: { error: Error | null; onRetry: () => void }) {
    if (!error) {
        return (
            <SymptomScreenFrame>
                <ActivityIndicator accessibilityLabel="불러오는 중" color={palette.mint} style={styles.loading} />
            </SymptomScreenFrame>
        );
    }
    const status = error instanceof ApiError ? error.status : undefined;
    const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

    return (
        <SymptomScreenFrame>
            <View accessibilityRole="alert" style={[common.card, styles.notice]}>
                <Text style={common.sectionTitle}>{status === 401 ? '로그인이 필요해요' : '정보를 불러오지 못했어요'}</Text>
                <Text style={common.caption}>{error.message}</Text>
                <SymptomButton
                    label={status === 404 ? '이전 화면으로' : '다시 시도'}
                    onPress={status === 404 ? goBack : onRetry}
                />
            </View>
        </SymptomScreenFrame>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: palette.surface },
    body: { flex: 1, backgroundColor: palette.surface },
    // 태블릿에서는 가운데 열로 보이도록 최대 너비를 둡니다.
    content: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 16, paddingBottom: 32, gap: 12 },
    loading: { paddingVertical: 64 },
    notice: { alignItems: 'center', gap: 12, paddingVertical: 32 },
});
