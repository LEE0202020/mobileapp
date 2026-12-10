import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { View } from 'react-native';

import { colors } from '@/styles/tokens';

/** 작성자 프로필 사진. 사진이 없으면 기본 사람 아이콘을 보여줍니다. */
export default function ProfileAvatar({ uri, size }: { uri?: string | null; size: number }) {
    return (
        <View
            style={{ width: size, height: size, borderRadius: size / 2 }}
            className="items-center justify-center overflow-hidden bg-mint"
        >
            {uri ? (
                <Image source={{ uri }} contentFit="cover" style={{ width: size, height: size }} />
            ) : (
                <Ionicons name="person" size={Math.round(size * 0.55)} color={colors['brand-deep']} />
            )}
        </View>
    );
}
