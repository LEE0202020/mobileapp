import { Ionicons } from '@expo/vector-icons';
import { Alert, Linking, Pressable, Text, View } from 'react-native';

import { colors } from '@/styles/tokens';
import type { GuideArticle } from '@/types/pregnancy-guide/pregnancy-guide.type';

// 분류별 색 (웹과 같습니다)
const CATEGORY_TONE: Record<GuideArticle['category'], { background: string; text: string }> = {
    '임신 준비': { background: '#EEEBFF', text: '#7359D9' },
    '임신 생활': { background: '#FFF0E6', text: '#E07A3C' },
    '출산 준비': { background: '#E6F3FF', text: '#2F80D8' },
    '지원 혜택': { background: '#E3F8F1', text: '#0E9F7E' },
};

/** 안내 글 1건. 누르면 항목별 내용이 펼쳐지고, "원문 확인"으로 출처 페이지를 엽니다. */
export function ArticleCard({ article, open, onToggle }: { article: GuideArticle; open: boolean; onToggle: () => void }) {
    const openSource = () => {
        Linking.openURL(article.source.url).catch(() => Alert.alert('안내', '링크를 열지 못했어요.'));
    };

    return (
        <View className="py-[18px]">
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} className="active:opacity-70">
                <View className="flex-row items-center gap-[8px]">
                    <View className="rounded-[6px] px-[8px] py-[4px]" style={{ backgroundColor: CATEGORY_TONE[article.category].background }}>
                        <Text className="font-pretendard-bold text-[11px]" style={{ color: CATEGORY_TONE[article.category].text }}>{article.category}</Text>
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

/** 안내 글 목록(임신 준비·임신 생활·출산 준비). 항목들이 흰 상자 하나로 이어져 보입니다. */
export default function ArticleBlock({ articles, openId, onToggle }: { articles: GuideArticle[]; openId: string | null; onToggle: (id: string) => void }) {
    return (
        <View className="rounded-[20px] bg-surface px-[16px]">
            {articles.map((article, index) => (
                <View key={article.id} className={index ? 'border-t border-line-strong' : ''}>
                    <ArticleCard article={article} open={openId === article.id} onToggle={() => onToggle(article.id)} />
                </View>
            ))}
        </View>
    );
}
