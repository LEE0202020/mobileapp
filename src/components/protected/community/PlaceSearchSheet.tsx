import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { WebView } from 'react-native-webview';

import {
    createPlaceSearchHtml,
    getKakaoMapJsKey,
    KAKAO_WEBVIEW_BASE_URL,
    type KakaoPlaceMessage,
    type KakaoPlaceResult,
} from '@/lib/protected/community/kakaoPlaceHtml';
import { cn } from '@/lib/utils';
import { colors } from '@/styles/tokens';
import type { PostPlace } from '@/types/community/community.type';

import BottomSheet from './BottomSheet';

interface PlaceSearchSheetProps {
    onSubmit: (place: PostPlace) => void;
    onClose: () => void;
}

type Status = 'loading' | 'ready' | 'failed';

const LOAD_TIMEOUT_MS = 15_000;

const toPlace = (result: KakaoPlaceResult): PostPlace => ({
    name: result.place_name,
    address: result.road_address_name || result.address_name,
    latitude: Number(result.y),
    longitude: Number(result.x),
});

/**
 * 카카오 장소 키워드 검색으로 장소 하나를 고르는 시트. 웹 버전 PlaceSearch 와 같은 방식입니다.
 * 검색은 화면에 보이지 않는 WebView 의 카카오 SDK 로 하고, 고른 장소는 글쓰기 화면에 지도로 보여 줍니다.
 * 열 때마다 새로 마운트해서 사용합니다.
 */
export default function PlaceSearchSheet({ onSubmit, onClose }: PlaceSearchSheetProps) {
    const jsKey = getKakaoMapJsKey();
    const webView = useRef<WebView<object>>(null);
    const [status, setStatus] = useState<Status>(jsKey ? 'loading' : 'failed');
    const [keyword, setKeyword] = useState('');
    const [results, setResults] = useState<KakaoPlaceResult[]>([]);
    const [message, setMessage] = useState('');
    // 늦게 도착한 이전 검색 결과는 버립니다.
    const requestRef = useRef(0);
    const html = useMemo(() => (jsKey ? createPlaceSearchHtml(jsKey) : ''), [jsKey]);

    const [failReason, setFailReason] = useState(() =>
        jsKey ? '' : 'EXPO_PUBLIC_KAKAO_MAP_JS_KEY 가 비어 있습니다. .env 확인 후 `npx expo start -c` 로 재시작하세요.',
    );

    useEffect(() => {
        if (status !== 'loading') return;
        const timer = setTimeout(() => {
            setFailReason(`시간 초과(${LOAD_TIMEOUT_MS / 1000}초): WebView 에서 응답이 없습니다. platform=${Platform.OS}`);
            setStatus('failed');
        }, LOAD_TIMEOUT_MS);
        return () => clearTimeout(timer);
    }, [status]);

    const canSearch = status === 'ready' && keyword.trim().length > 0;

    const search = () => {
        const query = keyword.trim();
        if (!query || status !== 'ready') return;
        const request = ++requestRef.current;
        setMessage('검색 중이에요.');
        setResults([]);
        webView.current?.injectJavaScript(`window.searchPlaces(${request}, ${JSON.stringify(query)}); true;`);
    };

    const handleMessage = (data: string) => {
        const received = JSON.parse(data) as KakaoPlaceMessage;
        switch (received.type) {
            case 'ready':
                setStatus('ready');
                return;
            case 'error':
                setFailReason(received.message);
                setStatus('failed');
                return;
        }
        if (received.requestId !== requestRef.current) return;
        if (received.type === 'results') {
            setResults(received.places);
            setMessage('');
        } else {
            setMessage(received.type === 'empty' ? '검색 결과가 없어요.' : '장소를 검색하지 못했어요. 다시 시도해 주세요.');
        }
    };

    const select = (result: KakaoPlaceResult) => {
        onSubmit(toPlace(result));
        onClose();
    };

    const statusText =
        status === 'failed'
            ? `지도를 불러오지 못해 장소를 검색할 수 없어요.${__DEV__ && failReason ? `\n[원인] ${failReason}` : ''}`
            : message;

    return (
        <BottomSheet visible title="장소 추가" onClose={onClose}>
            {jsKey && (
                <View pointerEvents="none" style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}>
                    <WebView
                        ref={webView}
                        originWhitelist={['*']}
                        source={{ html, baseUrl: KAKAO_WEBVIEW_BASE_URL }}
                        javaScriptEnabled
                        onMessage={(event) => handleMessage(event.nativeEvent.data)}
                        onError={(event) => {
                            setFailReason(`WebView 오류: ${event.nativeEvent.description}`);
                            setStatus('failed');
                        }}
                    />
                </View>
            )}
            <View className="flex-row gap-[8px]">
                <TextInput
                    autoFocus
                    value={keyword}
                    onChangeText={setKeyword}
                    onSubmitEditing={search}
                    returnKeyType="search"
                    autoCapitalize="none"
                    accessibilityLabel="장소 검색어"
                    placeholder="장소 이름이나 주소로 검색 (예: 강남 산부인과)"
                    placeholderTextColor={colors.placeholder}
                    className="h-[54px] flex-1 rounded-[13px] border border-outline px-[18px] py-0 font-pretendard text-[14px] text-ink outline-none"
                />
                <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !canSearch }}
                    disabled={!canSearch}
                    onPress={search}
                    className={cn(
                        'h-[54px] items-center justify-center rounded-[13px] px-[18px]',
                        canSearch ? 'bg-brand' : 'bg-switch',
                    )}
                >
                    <Text className="font-pretendard-bold text-[14px] text-white">검색</Text>
                </Pressable>
            </View>

            {statusText ? (
                <Text accessibilityLiveRegion="polite" className="mt-[10px] font-pretendard text-[13px] text-muted">
                    {statusText}
                </Text>
            ) : null}

            {results.length > 0 && (
                <ScrollView
                    accessibilityLabel="장소 검색 결과"
                    keyboardShouldPersistTaps="handled"
                    className="mt-[10px] max-h-[280px] rounded-[13px] border border-outline"
                >
                    {results.map((result, index) => (
                        <Pressable
                            key={result.id}
                            accessibilityRole="button"
                            onPress={() => select(result)}
                            className={cn('px-[16px] py-[12px] active:bg-field', index > 0 && 'border-t border-outline')}
                        >
                            <Text className="font-pretendard-bold text-[14px] text-ink">{result.place_name}</Text>
                            <Text className="mt-[2px] font-pretendard text-[12px] text-muted">
                                {result.road_address_name || result.address_name}
                            </Text>
                        </Pressable>
                    ))}
                </ScrollView>
            )}
        </BottomSheet>
    );
}
