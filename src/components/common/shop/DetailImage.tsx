import { isShopVideo, toShopImageSource } from "@/lib/shop/shopImage";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

type Source = number | { uri: string };

// 움직이는 사진(GIF) 위의 재생 버튼
function PlayBadge({ label }: { label: string }) {
    return (
        <View className="absolute inset-0 items-center justify-center">
            <View className="flex-row items-center gap-[6px] rounded-full bg-black/55 px-[16px] py-[10px]">
                <Ionicons name="play" size={14} color="#FFFFFF" />
                <Text className="text-[12px] font-pretendard-bold text-white">{label}</Text>
            </View>
        </View>
    );
}

// 상세 설명 영상: 화면에 나타나면 바로 소리 없이 반복 재생합니다.
function DetailVideo({ source }: { source: Source }) {
    const player = useVideoPlayer(typeof source === "number" ? source : source.uri, (instance) => {
        instance.loop = true;
        instance.muted = true;
        instance.play();
    });

    return (
        <View className="aspect-square w-full overflow-hidden bg-[#F5F1EB]">
            <VideoView player={player} contentFit="contain" nativeControls={false} style={{ width: "100%", height: "100%" }} />
        </View>
    );
}

// 상세 설명 사진 한 장 (비율을 읽기 전에는 정사각형으로 자리를 잡습니다)
// 움직이는 사진(GIF)은 첫 장면만 보여 주다가 누르면 재생합니다.
function DetailPhoto({ source, animated, playing, onPlay }: { source: Source; animated: boolean; playing: boolean; onPlay: () => void }) {
    const [ratio, setRatio] = useState(1);

    return (
        <Pressable accessibilityRole={animated ? "button" : "image"} disabled={!animated || playing} onPress={onPlay} className="w-full overflow-hidden bg-[#F5F1EB]" style={{ aspectRatio: ratio }}>
            <Image
                key={playing ? "playing" : "paused"}
                source={source}
                accessibilityLabel="상품 상세 이미지"
                contentFit="cover"
                autoplay={playing}
                onLoad={({ source: { width, height } }) => height > 0 && setRatio(width / height)}
                style={{ width: "100%", height: "100%" }}
            />
            {animated && !playing && <PlayBadge label="움직이는 이미지 보기" />}
        </Pressable>
    );
}

interface DetailImageProps {
    uri: string;
    playing: boolean;               // GIF 가 재생 중인지
    onPlay: (uri: string) => void;
}

// 상품 상세 설명 한 칸 (사진 또는 영상)
export default function DetailImage({ uri, playing, onPlay }: DetailImageProps) {
    const source = toShopImageSource(uri);

    if (!source) return null;
    return isShopVideo(uri)
        ? <DetailVideo source={source} />
        : <DetailPhoto source={source} animated={/\.gif$/i.test(uri)} playing={playing} onPlay={() => onPlay(uri)} />;
}
