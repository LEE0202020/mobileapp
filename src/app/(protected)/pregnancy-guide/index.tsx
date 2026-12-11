import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AppHeader from '@/components/common/AppHeader';
import ArticleList from '@/components/protected/pregnancy-guide/ArticleList';
import GuideList from '@/components/protected/pregnancy-guide/GuideList';
import { layout } from '@/styles/tokens';

const TABS = ['지원 정보', '임신 준비'] as const;

export default function PregnancyGuideScreen() {
    const insets = useSafeAreaInsets();
    const [tab, setTab] = useState<(typeof TABS)[number]>('지원 정보');

    return (
        <View className="flex-1 items-center bg-canvas">
            <View className="w-full flex-1" style={{ maxWidth: layout.maxWidth }}>
                <View className="bg-surface" style={{ paddingTop: insets.top }}>
                    <AppHeader title="임신·지원 정보" />
                    <View accessibilityRole="tablist" className="flex-row px-[16px]">
                        {TABS.map((item) => (
                            <Pressable
                                key={item}
                                accessibilityRole="tab"
                                accessibilityState={{ selected: tab === item }}
                                onPress={() => setTab(item)}
                                className={`flex-1 items-center border-b-[2px] py-[12px] ${tab === item ? 'border-brand' : 'border-transparent'}`}
                            >
                                <Text className={`font-pretendard-bold text-[14px] ${tab === item ? 'text-brand-deep' : 'text-muted'}`}>{item}</Text>
                            </Pressable>
                        ))}
                    </View>
                </View>
                {tab === '지원 정보' ? <GuideList /> : <ArticleList />}
            </View>
        </View>
    );
}
