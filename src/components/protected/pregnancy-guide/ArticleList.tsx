import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, FlatList, Linking, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { guideArticles } from '@/lib/protected/pregnancy-guide/guide-articles';
import { colors } from '@/styles/tokens';
import type { GuideArticle } from '@/types/pregnancy-guide/pregnancy-guide.type';

const articles = guideArticles.filter((article) => article.category === '임신 준비');

/** 안내 글 1건. 누르면 항목별 내용이 펼쳐지고, "원문 확인"으로 출처 페이지를 엽니다. */
function ArticleCard({ article, open, onToggle }: { article: GuideArticle; open: boolean; onToggle: () => void }) {
    const openSource = () => {
        Linking.openURL(article.source.url).catch(() => Alert.alert('안내', '링크를 열지 못했어요.'));
    };

    return (
        <View className="py-[18px]">
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} className="active:opacity-70">
                <View className="flex-row items-center gap-[8px]">
                    <View className="rounded-[6px] bg-[#EEEBFF] px-[8px] py-[4px]">
                        <Text className="font-pretendard-bold text-[11px] text-[#7359D9]">{article.category}</Text>
                    </View>
                    <Text className="font-pretendard text-[11.5px] text-muted">{article.source.name}</Text>
                </View>
                <View className="mt-[10px] flex-row items-center gap-[10px]">
                    <View className="min-w-0 flex-1">
                        <Text className="font-pretendard-bold text-[15px] leading-[21px] text-ink">{article.title}</Text>
                        <Text numberOfLines={2} className="mt-[6px] font-pretendard text-[12.5px] leading-[19px] text-muted">{article.summary}</Text>
                    </View>
                    <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={open ? colors.brand : colors.faint} />
                </View>
            </Pressable>

            {open && (
                <View>
                    <View className="mt-[14px] gap-[16px] rounded-[14px] bg-canvas p-[16px]">
                        {article.sections.map((section) => (
                            <View key={section.title}>
                                <Text className="font-pretendard-bold text-[12px] text-brand-deep">{section.title}</Text>
                                {section.content.map((paragraph) => (
                                    <Text key={paragraph} className="mt-[6px] font-pretendard text-[13px] leading-[20px] text-body">{paragraph}</Text>
                                ))}
                            </View>
                        ))}
                    </View>
                    <Pressable
                        accessibilityRole="link"
                        onPress={openSource}
                        className="mt-[14px] h-[42px] flex-row items-center justify-center gap-[6px] rounded-[12px] border border-brand active:bg-mint"
                    >
                        <Text className="font-pretendard-bold text-[13px] text-brand-deep">원문 확인</Text>
                        <Ionicons name="open-outline" size={13} color={colors['brand-deep']} />
                    </Pressable>
                </View>
            )}
        </View>
    );
}

/** 임신 준비 안내 글 목록 */
export default function ArticleList() {
    const insets = useSafeAreaInsets();
    const [openId, setOpenId] = useState<string | null>(null);

    return (
        <FlatList
            data={articles}
            keyExtractor={(article) => article.id}
            extraData={openId}
            contentContainerStyle={{ padding: 16, paddingBottom: 24 + insets.bottom }}
            // 항목들이 흰 상자 하나로 이어져 보이도록 처음과 끝만 둥글게 합니다.
            renderItem={({ item, index }) => (
                <View className={`bg-surface px-[16px] ${index === 0 ? 'rounded-t-[20px]' : ''} ${index === articles.length - 1 ? 'rounded-b-[20px]' : ''}`}>
                    <View className={index ? 'border-t border-line-strong' : ''}>
                        <ArticleCard article={item} open={openId === item.id} onToggle={() => setOpenId(openId === item.id ? null : item.id)} />
                    </View>
                </View>
            )}
        />
    );
}
