import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { createComment, deletePost } from '@/api/community/community.api';
import { ApiError } from '@/api/client';
import ErrorComponent from '@/components/common/ErrorComponent';
import Loading from '@/components/common/Loading';
import { useMyProfileImage } from '@/hooks/protected/community/useMyProfileImage';
import { usePostDetail } from '@/hooks/protected/community/usePostDetail';
import { isLocalPostId, useCommunityStore } from '@/lib/communityLocalStore';
import { backToFeed, openEdit } from '@/lib/protected/community/navigation';

import CommunityCommentSection from './CommunityCommentSection';
import CommunityHeader from './CommunityHeader';
import CommunityLayout from './CommunityLayout';
import PostDetail from './PostDetail';
import { showToast } from './Toast';

const showLoginRequired = () => showToast('로그인 연동 후 이용할 수 있어요.');

function NotFound() {
    return (
        <View className="flex-1 items-center justify-center gap-[12px]">
            <Text className="font-pretendard text-[14px] text-muted">게시글을 찾을 수 없어요.</Text>
            <Pressable accessibilityRole="link" onPress={() => router.replace('/community')}>
                <Text className="font-pretendard-bold text-[14px] text-brand-deep">커뮤니티로 가기</Text>
            </Pressable>
        </View>
    );
}

/** 이 기기에서 작성해 아직 서버에 없는 글 */
function LocalPostDetail({ postId }: { postId: string }) {
    const post = useCommunityStore((state) => state.posts.find((item) => item.id === postId));
    const liked = useCommunityStore((state) => state.likedIds.includes(postId));
    const toggleLike = useCommunityStore((state) => state.toggleLike);
    const addComment = useCommunityStore((state) => state.addComment);
    const removePost = useCommunityStore((state) => state.deletePost);
    const myImageUrl = useMyProfileImage();

    if (!post) {
        return (
            <CommunityLayout>
                <CommunityHeader />
                <NotFound />
            </CommunityLayout>
        );
    }

    // 이 기기에서 쓴 글과 댓글은 모두 내 것이라 내 프로필 사진을 씁니다.
    const withMyImage = <T extends { author: object }>(item: T) => ({
        ...item,
        author: { ...item.author, imageUrl: myImageUrl },
    });

    return (
        <PostDetail
            post={post.isMine ? { ...post, author: { ...post.author, imageUrl: myImageUrl } } : post}
            showPollResult={Boolean(post.isMine)}
            liked={liked}
            likeCount={post.likeCount + (liked ? 1 : 0)}
            onToggleLike={() => toggleLike(post.id)}
            comments={<CommunityCommentSection comments={post.comments.map(withMyImage)} />}
            onSubmitComment={(body) => addComment(post.id, body)}
            onEdit={post.isMine ? () => openEdit(post.id) : undefined}
            onDelete={
                post.isMine
                    ? () => {
                          // 화면을 먼저 닫아 지운 글의 "찾을 수 없어요" 화면이 보이지 않게 합니다.
                          backToFeed();
                          removePost(post.id);
                          showToast('게시글을 삭제했어요.');
                      }
                    : undefined
            }
        />
    );
}

function ServerPostDetail({ postId }: { postId: string }) {
    const { valid, post, comments } = usePostDetail(postId);
    const queryClient = useQueryClient();
    const remove = useMutation({
        mutationFn: () => deletePost(postId),
        onSuccess: () => {
            backToFeed();
            showToast('게시글을 삭제했어요.');
            // 목록·검색 결과에서도 지운 글이 빠지게 합니다. 닫히는 상세 화면은 다시 불러오지 않습니다.
            queryClient.invalidateQueries({ queryKey: ['community', 'posts'] });
        },
        onError: (error) => showToast(error.message || '게시글을 삭제하지 못했어요.'),
    });

    const addComment = useMutation({
        mutationFn: (body: string) => createComment(postId, body),
        onSuccess: () => {
            // 댓글 목록과 게시글 목록의 댓글 수를 새로 불러옵니다.
            queryClient.invalidateQueries({ queryKey: ['community', 'post', postId, 'comments'] });
            queryClient.invalidateQueries({ queryKey: ['community', 'posts'] });
        },
        onError: (error) => showToast(error.message || '댓글을 등록하지 못했어요.'),
    });

    if (!post.data) {
        const notFound = !valid || (post.error instanceof ApiError && post.error.status === 404);
        return (
            <CommunityLayout>
                <CommunityHeader />
                {notFound ? (
                    <NotFound />
                ) : post.isError ? (
                    <ErrorComponent message={post.error.message} onRetry={() => post.refetch()} />
                ) : (
                    <Loading />
                )}
            </CommunityLayout>
        );
    }

    return (
        <PostDetail
            post={post.data}
            // 투표 참여는 로그인이 필요해 지금은 현황만 보여줍니다.
            showPollResult
            liked={false}
            likeCount={post.data.likeCount}
            onToggleLike={showLoginRequired}
            comments={
                comments.data ? (
                    <CommunityCommentSection comments={comments.data} />
                ) : comments.isError ? (
                    <ErrorComponent message={comments.error.message} onRetry={() => comments.refetch()} />
                ) : (
                    <Loading />
                )
            }
            onSubmitComment={(body) => addComment.mutateAsync(body)}
            onEdit={post.data.isMine ? () => openEdit(postId) : undefined}
            onDelete={post.data.isMine ? () => remove.mutate() : undefined}
            deleting={remove.isPending}
        />
    );
}

export default function PostDetailView({ postId }: { postId: string }) {
    return isLocalPostId(postId) ? <LocalPostDetail postId={postId} /> : <ServerPostDetail postId={postId} />;
}
