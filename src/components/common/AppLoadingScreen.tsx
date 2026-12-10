import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/styles/tokens';

const DOT_COUNT = 3;
const DOT_DURATION = 450;
// 동심원 지름 (시안 기준 중심 원 + 바깥 3겹)
const CIRCLES = [
    { size: 180, backgroundColor: 'rgba(19,205,166,0.12)', borderWidth: 0 },
    { size: 300, backgroundColor: 'transparent', borderWidth: 1 },
    { size: 420, backgroundColor: 'transparent', borderWidth: 1 },
    { size: 500, backgroundColor: 'transparent', borderWidth: 1 },
] as const;

/** 점 하나가 순서대로 진해지는 로딩 인디케이터 */
function LoadingDots() {
    const [progress] = useState(() => new Animated.Value(0));

    useEffect(() => {
        const loop = Animated.loop(
            Animated.timing(progress, {
                toValue: DOT_COUNT,
                duration: DOT_DURATION * DOT_COUNT,
                easing: Easing.linear,
                useNativeDriver: true,
            }),
        );
        loop.start();
        return () => loop.stop();
    }, [progress]);

    return (
        <View style={styles.dots}>
            {Array.from({ length: DOT_COUNT }, (_, i) => {
                // i 번째 점이 활성일 때 1, 나머지는 0.35
                const opacity = progress.interpolate({
                    inputRange: [i - 1, i, i + 1, DOT_COUNT + i - 1, DOT_COUNT + i],
                    outputRange: [0.35, 1, 0.35, 0.35, 1],
                    extrapolate: 'clamp',
                });
                return <Animated.View key={i} style={[styles.dot, { opacity }]} />;
            })}
        </View>
    );
}

/** 앱 시작 시 폰트·로그인 정보를 불러오는 동안 보여주는 로딩 화면 */
export default function AppLoadingScreen() {
    const insets = useSafeAreaInsets();

    return (
        <View style={styles.root} accessibilityRole="progressbar" accessibilityLabel="불러오는 중이에요">
            <View style={styles.circles} pointerEvents="none">
                {CIRCLES.map((c) => (
                    <View
                        key={c.size}
                        style={[
                            styles.circle,
                            {
                                width: c.size,
                                height: c.size,
                                borderRadius: c.size / 2,
                                backgroundColor: c.backgroundColor,
                                borderWidth: c.borderWidth,
                            },
                        ]}
                    />
                ))}
            </View>

            <View style={styles.center}>
                <View style={styles.logoRow}>
                    <Image
                        source={require('@/assets/images/login/nestep_main_icon.png')}
                        style={styles.logoIcon}
                        contentFit="contain"
                    />
                    <Text style={styles.logoText}>NESTEP</Text>
                </View>
                <Text style={styles.tagline}>엄마와 아기의 40주, 함께 걸어요</Text>
            </View>

            <View style={[styles.bottom, { paddingBottom: insets.bottom + 24 }]}>
                <LoadingDots />
                <Text style={styles.loadingText}>불러오는 중이에요</Text>
            </View>

            <Text style={[styles.copyright, { bottom: insets.bottom + 36 }]}>
                © 2026 NESTEP. All rights reserved.
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#F1FBF8',
        // 위(거의 흰색) → 아래(연한 민트) 그라데이션
        experimental_backgroundImage: 'linear-gradient(180deg, #FFFFFF 0%, #E6F7F1 100%)',
        alignItems: 'center',
    },
    circles: {
        ...StyleSheet.absoluteFill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    circle: {
        position: 'absolute',
        borderColor: 'rgba(19,205,166,0.18)',
    },
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    logoIcon: { width: 54, height: 52 },
    logoText: {
        fontFamily: 'NanumSquareRound-ExtraBold',
        fontSize: 46,
        lineHeight: 54,
        color: colors.brand,
        letterSpacing: 1,
    },
    tagline: {
        marginTop: 20,
        fontFamily: 'Pretendard-Medium',
        fontSize: 14,
        lineHeight: 20,
        color: colors.body,
    },
    bottom: {
        alignItems: 'center',
        gap: 12,
        paddingBottom: 24,
        marginBottom: 80,
    },
    dots: { flexDirection: 'row', gap: 8 },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.brand,
    },
    loadingText: {
        fontFamily: 'Pretendard-Regular',
        fontSize: 12,
        lineHeight: 16,
        color: colors.muted,
    },
    copyright: {
        position: 'absolute',
        fontFamily: 'Pretendard-Regular',
        fontSize: 11,
        lineHeight: 16,
        color: colors.faint,
    },
});
