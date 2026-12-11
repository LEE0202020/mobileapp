import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { filterArticles } from '@/lib/protected/pregnancy-guide/article-search';
import { usePolicyCount } from '@/hooks/protected/pregnancy-guide/useSupportPolicies';
import {
    EMPTY_FILTERS, toPolicyParams, type SearchFilters,
} from '@/lib/protected/pregnancy-guide/policy-search';
import { DISTRICTS, REGIONS } from '@/lib/protected/pregnancy-guide/regions';
import { colors, layout } from '@/styles/tokens';

interface FilterSheetProps {
    filters: SearchFilters;
    keyword: string;
    onClose: () => void;
    onSearch: (filters: SearchFilters) => void;
}

// 관심분야 버튼. 임신준비·임신생활·출산준비는 분류(하나만), 여가지원은 지원 분야입니다.
const TOPICS = [
    { label: '임신준비', stage: '임신 준비' },
    { label: '임신생활', stage: '임신' },
    { label: '출산준비', stage: '출산' },
    { label: '여가지원', interest: '여가지원' },
] as const;

function Title({ text }: { text: string }) {
    return <Text className="mb-[18px] font-pretendard-bold text-[13px] text-ink">{text}</Text>;
}

function Option({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={onPress}
            className={`h-[35px] w-[120px] items-center justify-center rounded-full border bg-surface ${selected ? 'border-brand' : 'border-outline'}`}
        >
            <Text className={`text-[13px] ${selected ? 'font-pretendard-bold text-brand-deep' : 'font-pretendard text-body'}`}>{label}</Text>
        </Pressable>
    );
}

// 누르면 아래에 목록이 펼쳐지는 선택 상자
function Dropdown({ label, open, disabled, onPress }: { label: string; open: boolean; disabled?: boolean; onPress: () => void }) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open, disabled }}
            disabled={disabled}
            onPress={onPress}
            className={`h-[35px] w-[120px] flex-row items-center justify-center rounded-full border bg-surface px-[22px] ${open ? 'border-brand' : 'border-outline'}`}
        >
            <Text numberOfLines={1} className="font-pretendard text-[13px] text-body">{label}</Text>
            <View className="absolute right-[9px]">
                <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color={colors.muted} />
            </View>
        </Pressable>
    );
}

/**
 * "상세정보" 필터 시트. 고른 값은 "검색하기"를 눌러야 목록에 반영됩니다.
 * 열 때마다 지금 적용된 조건에서 시작하도록, 열려 있을 때만 화면에 넣어 사용합니다.
 */
export default function FilterSheet({ filters, keyword, onClose, onSearch }: FilterSheetProps) {
    const insets = useSafeAreaInsets();
    const [draft, setDraft] = useState(filters);

    const params = toPolicyParams(draft, keyword);
    const count = usePolicyCount(params, true);
    // 지원 정책 건수와 함께 보여 줄 안내 글 건수
    const total = params ? (count.data === undefined ? undefined : count.data + filterArticles(draft, keyword).length) : filterArticles(draft, keyword).length;

    const [openList, setOpenList] = useState<'sido' | 'sigungu' | null>(null);
    const options = openList === 'sido' ? REGIONS : ['전체', ...(DISTRICTS[draft.sido] ?? [])];

    const isSelected = (topic: (typeof TOPICS)[number]) =>
        'stage' in topic ? draft.stage === topic.stage : draft.interests.includes(topic.interest);

    const toggleTopic = (topic: (typeof TOPICS)[number]) => {
        if ('stage' in topic) {
            setDraft({ ...draft, stage: draft.stage === topic.stage ? null : topic.stage });
            return;
        }
        setDraft({
            ...draft,
            interests: draft.interests.includes(topic.interest)
                ? draft.interests.filter((value) => value !== topic.interest)
                : [...draft.interests, topic.interest],
        });
    };

    const selectRegion = (value: string) => {
        // 시·도를 바꾸면 시·군·구는 다시 고릅니다.
        setDraft(openList === 'sido' ? { ...draft, sido: value, sigungu: '' } : { ...draft, sigungu: value });
        setOpenList(openList === 'sido' ? 'sigungu' : null);
    };

    return (
        <Modal visible transparent animationType="fade" onRequestClose={onClose}>
            <View className="flex-1 items-center justify-end bg-scrim">
                <Pressable accessibilityLabel="닫기" className="w-full flex-1" onPress={onClose} />
                <View
                    className="max-h-[85%] w-full rounded-t-[22px] bg-surface px-[20px]"
                    style={{ maxWidth: layout.maxWidth, paddingBottom: 16 + insets.bottom }}
                >
                    <View className="mt-[11px] h-[5px] w-[40px] self-center rounded-full bg-handle" />
                    <View className="mb-[6px] mt-[18px] flex-row items-center justify-between">
                        <Text accessibilityRole="header" className="font-pretendard-bold text-[18px] text-ink">상세정보</Text>
                        <Pressable accessibilityRole="button" accessibilityLabel="닫기" hitSlop={10} onPress={onClose}>
                            <Ionicons name="close" size={22} color={colors.ink} />
                        </Pressable>
                    </View>

                    <ScrollView className="shrink" showsVerticalScrollIndicator={false}>
                        <View className="border-b border-line-strong py-[18px]">
                            <Title text="관심분야" />
                            <View className="w-full max-w-[276px] flex-row flex-wrap justify-between gap-y-[11px] self-center">
                                {TOPICS.map((topic) => (
                                    <Option key={topic.label} label={topic.label} selected={isSelected(topic)} onPress={() => toggleTopic(topic)} />
                                ))}
                            </View>
                        </View>
                        <View className="py-[18px]">
                            <Title text="검색 범위" />
                            <View className="w-full max-w-[276px] flex-row justify-between self-center">
                                <Dropdown
                                    label={draft.sido || '시 · 도'}
                                    open={openList === 'sido'}
                                    onPress={() => setOpenList(openList === 'sido' ? null : 'sido')}
                                />
                                <Dropdown
                                    label={draft.sigungu || '시 · 군 · 구'}
                                    open={openList === 'sigungu'}
                                    disabled={!draft.sido}
                                    onPress={() => setOpenList(openList === 'sigungu' ? null : 'sigungu')}
                                />
                            </View>
                            {openList && (
                                <ScrollView nestedScrollEnabled className="mt-[10px] max-h-[180px] rounded-[14px] border border-outline">
                                    {options.map((item) => (
                                        <Pressable key={item} accessibilityRole="button" onPress={() => selectRegion(item)} className="px-[16px] py-[11px] active:bg-field">
                                            <Text className={`text-[13px] ${item === (openList === 'sido' ? draft.sido : draft.sigungu) ? 'font-pretendard-bold text-brand-deep' : 'font-pretendard text-body'}`}>{item}</Text>
                                        </Pressable>
                                    ))}
                                </ScrollView>
                            )}
                        </View>
                    </ScrollView>

                    <View className="flex-row gap-[8px] border-t border-line-strong pt-[16px]">
                        <Pressable
                            accessibilityRole="button"
                            onPress={() => {
                                setDraft(EMPTY_FILTERS);
                                setOpenList(null);
                            }}
                            className="h-[50px] flex-row items-center justify-center gap-[6px] rounded-[14px] bg-field px-[20px] active:opacity-70"
                        >
                            <Ionicons name="refresh" size={15} color={colors.body} />
                            <Text className="font-pretendard-bold text-[14px] text-body">초기화</Text>
                        </Pressable>
                        <Pressable
                            accessibilityRole="button"
                            onPress={() => onSearch(draft)}
                            className="h-[50px] flex-1 items-center justify-center rounded-[14px] bg-brand active:opacity-80"
                        >
                            <Text className="font-pretendard-bold text-[15px] text-white">
                                검색하기{total === undefined ? '' : ` ${total.toLocaleString('ko-KR')}건`}
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}
