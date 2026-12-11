import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AppHeader from '@/components/common/AppHeader';
import GuideList from '@/components/protected/pregnancy-guide/GuideList';
import { layout } from '@/styles/tokens';

export default function PregnancyGuideScreen() {
    const insets = useSafeAreaInsets();

    return (
        <View className="flex-1 items-center bg-canvas">
            <View className="w-full flex-1" style={{ maxWidth: layout.maxWidth }}>
                <View className="bg-surface" style={{ paddingTop: insets.top }}>
                    <AppHeader title="임신·지원 정보" />
                </View>
                <GuideList />
            </View>
        </View>
    );
}
