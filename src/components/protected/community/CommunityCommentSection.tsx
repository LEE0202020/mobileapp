import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { cn } from '@/lib/utils';
import { colors } from '@/styles/tokens';
import type { PostComment } from '@/types/community/community.type';

import ProfileAvatar from './ProfileAvatar';

const SORTS = [
    { id: 'latest', label: '최신순' },
    { id: 'oldest', label: '등록순' },
] as const;

type SortId = (typeof SORTS)[number]['id'];

export default function CommunityCommentSection({ comments }: { comments: PostComment[] }) {
    const [sort, setSort] = useState<SortId>('latest');
    const [menuOpen, setMenuOpen] = useState(false);

    const sorted = [...comments].sort((a, b) =>
        sort === 'latest' ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt),
    );

    return (
        <View className="px-[16px] pb-[8px] pt-[15px]">
            <View className="z-10 flex-row items-center justify-between">
                <Text accessibilityRole="header" className="font-pretendard-bold text-[16px] leading-[24px] text-ink">
                    따뜻한 응원 <Text className="text-brand">{comments.length}</Text>
                </Text>
                <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: menuOpen }}
                    aria-expanded={menuOpen}
                    hitSlop={8}
                    onPress={() => setMenuOpen((open) => !open)}
                    className="flex-row items-center gap-[5px]"
                >
                    <Text className="font-pretendard text-[12px] text-ink">
                        {SORTS.find((item) => item.id === sort)?.label}
                    </Text>
                    <Feather name="chevron-down" size={13} color={colors.muted} />
                </Pressable>
                {menuOpen && (
                    <View className="absolute right-0 top-[28px] w-[96px] rounded-[10px] border border-outline bg-white py-[4px]">
                        {SORTS.map((item) => (
                            <Pressable
                                key={item.id}
                                accessibilityRole="menuitem"
                                onPress={() => {
                                    setSort(item.id);
                                    setMenuOpen(false);
                                }}
                                className="px-[12px] py-[8px] active:bg-thumb"
                            >
                                <Text
                                    className={cn(
                                        'text-[12px]',
                                        item.id === sort
                                            ? 'font-pretendard-bold text-brand-deep'
                                            : 'font-pretendard text-ink',
                                    )}
                                >
                                    {item.label}
                                </Text>
                            </Pressable>
                        ))}
                    </View>
                )}
            </View>

            {sorted.length === 0 && (
                <Text className="py-[24px] text-center font-pretendard text-[13px] text-muted">
                    첫 번째 응원을 남겨주세요.
                </Text>
            )}
            {sorted.map((comment) => (
                <View key={comment.id} className="mt-[12px] flex-row">
                    <ProfileAvatar uri={comment.author.imageUrl} size={29} />
                    <View className="ml-[10px] flex-1">
                        <Text className="font-pretendard-bold text-[12px] leading-[16px] text-ink">
                            {comment.author.nickname}
                        </Text>
                        <Text className="mt-[4px] font-pretendard text-[13.5px] leading-[20px] text-body">
                            {comment.body}
                        </Text>
                    </View>
                </View>
            ))}
        </View>
    );
}
