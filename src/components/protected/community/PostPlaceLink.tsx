import { Pressable, Text, View } from 'react-native';

import { openKakaoMap } from '@/lib/kakaoMap';
import type { PostPlace } from '@/types/community/community.type';

import PostPlaceMap from './PostPlaceMap';
import { showToast } from './Toast';

/** 본문에 넣은 장소. 지도·장소 이름·주소 어디를 눌러도 카카오맵(앱, 없으면 웹)에서 엽니다. */
export default function PostPlaceLink({ place }: { place: PostPlace }) {
    const open = () => {
        openKakaoMap(place).catch(() => showToast('카카오맵을 열지 못했어요.'));
    };
    const label = `${place.name} 카카오맵에서 보기`;

    return (
        <View className="gap-[8px]">
            {place.latitude != null && place.longitude != null && (
                <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={open}>
                    <PostPlaceMap name={place.name} latitude={place.latitude} longitude={place.longitude} />
                    {/* 지도(WebView)가 누름을 가로채지 않게 위를 덮습니다. */}
                    <View className="absolute inset-0" />
                </Pressable>
            )}
            <Pressable
                accessibilityRole="link"
                accessibilityLabel={label}
                onPress={open}
                hitSlop={6}
                className="flex-row items-center justify-between gap-[8px] rounded-[10px] py-[4px] active:bg-field"
            >
                <View className="flex-1">
                    <Text onPress={open} className="font-pretendard-bold text-[13px] text-body underline">
                        📍 {place.name}
                    </Text>
                    {place.address ? (
                        <Text onPress={open} className="mt-[2px] font-pretendard text-[12px] text-muted underline">
                            {place.address}
                        </Text>
                    ) : null}
                </View>
                <Text onPress={open} className="font-pretendard-bold text-[12px] text-brand-deep">
                    카카오맵 ›
                </Text>
            </Pressable>
        </View>
    );
}
