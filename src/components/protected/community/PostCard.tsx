import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import { useCommunityStore } from '@/lib/communityLocalStore';
import { formatCount, formatRelativeTime } from '@/lib/format';
import { openPost } from '@/lib/protected/community/navigation';
import { colors } from '@/styles/tokens';
import type { Post } from '@/types/community/community.type';

import ProfileAvatar from './ProfileAvatar';

function Stat({ icon, label, value }: { icon: 'eye' | 'heart' | 'message-circle'; label: string; value: number }) {
    return (
        <View accessible accessibilityLabel={`${label} ${value}`} className="flex-row items-center gap-[3px]">
            <Feather name={icon} size={13} color={colors.muted} />
            <Text className="font-pretendard text-[12px] leading-[18px] text-muted">{formatCount(value)}</Text>
        </View>
    );
}

/** 게시글 목록 카드. 왼쪽에 말머리·시간, 제목, 작성자와 반응 수를, 오른쪽에 대표 사진을 보여줍니다. */
export default function PostCard({ post }: { post: Post }) {
    const cover = post.media[0];
    const liked = useCommunityStore((state) => state.likedIds.includes(post.id));
    const time = post.timeLabel ?? formatRelativeTime(post.createdAt);

    return (
        <Pressable
            accessibilityRole="link"
            onPress={() => openPost(post.id)}
            className="flex-row items-center gap-[12px] rounded-[14px] border border-line-strong bg-surface px-[14px] py-[12px] active:bg-thumb"
        >
            <View className="flex-1">
                <Text numberOfLines={1} className="font-pretendard text-[12px] leading-[18px] text-muted">
                    {post.prefix ? `${post.prefix}  ·  ${time}` : time}
                </Text>
                <Text numberOfLines={2} className="mt-[5px] font-pretendard-bold text-[15px] leading-[21px] text-ink">
                    {post.title}
                </Text>
                <View className="mt-[7px] flex-row items-center">
                    <ProfileAvatar uri={post.author.imageUrl} size={18} />
                    <Text
                        numberOfLines={1}
                        className="ml-[6px] shrink font-pretendard text-[12px] leading-[18px] text-muted"
                    >
                        {post.author.nickname}
                    </Text>
                    <View className="mx-[8px] h-[10px] w-px bg-outline" />
                    <View className="flex-row items-center gap-[10px]">
                        <Stat icon="eye" label="조회" value={post.viewCount} />
                        <Stat icon="heart" label="좋아요" value={post.likeCount + (liked ? 1 : 0)} />
                        <Stat icon="message-circle" label="댓글" value={post.commentCount ?? post.comments.length} />
                    </View>
                </View>
            </View>
            {cover && (
                <View
                    className="h-[68px] w-[68px] overflow-hidden rounded-[10px] bg-thumb"
                    style={cover.color ? { backgroundColor: cover.color } : undefined}
                >
                    {cover.type === 'image' && cover.uri && (
                        <Image source={{ uri: cover.uri }} contentFit="cover" style={{ flex: 1 }} />
                    )}
                </View>
            )}
        </Pressable>
    );
}
