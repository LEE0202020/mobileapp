import { useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';

import PullToRefresh from '@/components/common/PullToRefresh';
import { getBoard } from '@/constants/protected/community/feed';
import { formatRelativeTime } from '@/lib/format';
import { openSearch } from '@/lib/protected/community/navigation';
import type { Post } from '@/types/community/community.type';

import BottomSheet from './BottomSheet';
import CommunityCommentForm from './CommunityCommentForm';
import CommunityHeader from './CommunityHeader';
import CommunityLayout from './CommunityLayout';
import CommunityLikeButton from './CommunityLikeButton';
import EncouragementBanner from './EncouragementBanner';
import PostContent from './PostContent';
import PostPoll from './PostPoll';
import PostPollResult from './PostPollResult';
import PostTag from './PostTag';
import ProfileAvatar from './ProfileAvatar';

interface PostDetailProps {
    post: Post;
    /** 투표 선택 대신 현황을 보여줄지 여부 */
    showPollResult: boolean;
    liked: boolean;
    likeCount: number;
    onToggleLike: () => void;
    comments: ReactNode;
    /** 등록에 실패하면 reject 합니다. 그러면 입력창을 닫지 않습니다. */
    onSubmitComment: (body: string) => void | Promise<unknown>;
    /** 내 글이면 넘깁니다. 없으면 수정 버튼을 숨깁니다. */
    onEdit?: () => void;
    /** 내 글이면 넘깁니다. 삭제 확인 후 호출합니다. */
    onDelete?: () => void;
    /** 삭제 요청 중이면 삭제 버튼을 막습니다. */
    deleting?: boolean;
}

function AuthorAction({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`게시글 ${label}`}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={onPress}
            hitSlop={8}
            className="px-[6px] py-[4px] active:opacity-60"
        >
            <Text className={disabled ? 'font-pretendard text-[13px] text-disabled' : 'font-pretendard text-[13px] text-muted'}>
                {label}
            </Text>
        </Pressable>
    );
}

export default function PostDetail({
    post,
    showPollResult,
    liked,
    likeCount,
    onToggleLike,
    comments,
    onSubmitComment,
    onEdit,
    onDelete,
    deleting,
}: PostDetailProps) {
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const [bannerVisible, setBannerVisible] = useState(true);
    const [writing, setWriting] = useState(false);
    const scrollRef = useRef<ScrollViewInstance>(null);
    const commentsY = useRef(0);

    return (
        <CommunityLayout>
            <CommunityHeader />
            <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" refreshControl={<PullToRefresh />}>
                {bannerVisible && <EncouragementBanner onClose={() => setBannerVisible(false)} />}

                <View className="border-b border-line px-[16px] pb-[12px] pt-[16px]">
                    <Text className="font-pretendard text-[12px] leading-[18px] text-faint">
                        커뮤니티 / {getBoard(post.boardId).label}
                    </Text>
                    <Text
                        accessibilityRole="header"
                        className="mt-[8px] font-pretendard-bold text-[20px] leading-[28px] text-ink"
                    >
                        {post.prefix ? `[${post.prefix}] ` : ''}
                        {post.title}
                    </Text>
                    <View className="mt-[12px] flex-row items-center">
                        <ProfileAvatar uri={post.author.imageUrl} size={37} />
                        <View className="ml-[11px] flex-1">
                            <Text className="font-pretendard text-[14px] leading-[20px] text-muted">
                                {post.author.nickname}
                            </Text>
                            <Text className="mt-[2px] font-pretendard text-[11px] leading-[16px] text-faint">
                                {post.timeLabel ?? formatRelativeTime(post.createdAt)}
                                {'  '}조회 {post.viewCount}
                            </Text>
                        </View>
                        {(onEdit || onDelete) && (
                            <View className="flex-row items-center">
                                {onEdit && <AuthorAction label="수정" onPress={onEdit} />}
                                {onEdit && onDelete && <Text className="text-[12px] text-faint">|</Text>}
                                {onDelete && (
                                    <AuthorAction
                                        label="삭제"
                                        disabled={deleting}
                                        onPress={() => setConfirmingDelete(true)}
                                    />
                                )}
                            </View>
                        )}
                    </View>
                </View>

                <View className="gap-[18px] border-b border-line pb-[19px] pt-[17px]">
                    <PostContent post={post} />
                    {post.poll && (
                        <View className="px-[16px]">
                            {showPollResult ? <PostPollResult poll={post.poll} /> : <PostPoll poll={post.poll} />}
                        </View>
                    )}
                    {post.tags.length > 0 && (
                        <View className="flex-row flex-wrap gap-[10px] px-[16px]">
                            {post.tags.map((tag) => (
                                <PostTag key={tag} label={tag} onPress={openSearch} />
                            ))}
                        </View>
                    )}
                </View>

                <View onLayout={(event) => (commentsY.current = event.nativeEvent.layout.y)}>{comments}</View>
            </ScrollView>

            {writing ? (
                <CommunityCommentForm
                    onClose={() => setWriting(false)}
                    onSubmit={async (body) => {
                        await onSubmitComment(body);
                        setWriting(false);
                        scrollRef.current?.scrollTo({ y: commentsY.current, animated: true });
                    }}
                />
            ) : (
                <View className="h-[58px] flex-row items-center justify-between border-t border-line pl-[16px] pr-[18px]">
                    <CommunityLikeButton liked={liked} count={likeCount} onPress={onToggleLike} />
                    <Pressable
                        accessibilityRole="button"
                        onPress={() => setWriting(true)}
                        className="h-[40px] w-[97px] items-center justify-center rounded-full border border-outline active:bg-thumb"
                    >
                        <Text className="font-pretendard-bold text-[14px] text-ink">댓글쓰기</Text>
                    </Pressable>
                </View>
            )}

            {onDelete && (
                <BottomSheet
                    visible={confirmingDelete}
                    title="게시글을 삭제할까요?"
                    onClose={() => setConfirmingDelete(false)}
                >
                    <Text className="mb-[16px] font-pretendard text-[14px] text-muted">
                        삭제한 글은 되돌릴 수 없어요.
                    </Text>
                    <View className="flex-row gap-[10px]">
                        <Pressable
                            accessibilityRole="button"
                            onPress={() => setConfirmingDelete(false)}
                            className="h-[48px] flex-1 items-center justify-center rounded-full border border-outline"
                        >
                            <Text className="font-pretendard-bold text-[14px] text-ink">취소</Text>
                        </Pressable>
                        <Pressable
                            accessibilityRole="button"
                            onPress={() => {
                                setConfirmingDelete(false);
                                onDelete();
                            }}
                            className="h-[48px] flex-1 items-center justify-center rounded-full bg-like"
                        >
                            <Text className="font-pretendard-bold text-[14px] text-white">삭제</Text>
                        </Pressable>
                    </View>
                </BottomSheet>
            )}
        </CommunityLayout>
    );
}
