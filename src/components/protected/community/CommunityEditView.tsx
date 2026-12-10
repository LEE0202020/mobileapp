import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import { getPostForEdit, updatePost } from '@/api/community/community.api';
import ErrorComponent from '@/components/common/ErrorComponent';
import Loading from '@/components/common/Loading';
import { isLocalPostId, useCommunityStore } from '@/lib/communityLocalStore';
import { backToFeed } from '@/lib/protected/community/navigation';
import { buildPostRequest, toEditingPost } from '@/lib/protected/community/serverPostEdit';
import { shouldRetry } from '@/lib/query';
import type { NewPost } from '@/types/community/community.type';

import CommunityHeader from './CommunityHeader';
import CommunityLayout from './CommunityLayout';
import CommunityWriteForm from './CommunityWriteForm';
import { showToast } from './Toast';

function Message({ text }: { text: string }) {
    return (
        <CommunityLayout>
            <CommunityHeader />
            <View className="flex-1 items-center justify-center px-[24px]">
                <Text className="text-center font-pretendard text-[14px] text-muted">{text}</Text>
            </View>
        </CommunityLayout>
    );
}

/** 이 기기에서 작성한 내 글 수정 */
function LocalEditView({ postId }: { postId: string }) {
    const post = useCommunityStore((state) => state.posts.find((item) => item.id === postId));
    // 처음 연 순간의 글로 폼을 채웁니다. 저장하면서 바뀐 글로 폼이 다시 채워지지 않게 합니다.
    const [initialPost] = useState(post);

    if (!initialPost?.isMine) return <Message text="수정할 수 있는 게시글이 아니에요." />;
    return <CommunityWriteForm editingPost={initialPost} />;
}

/** 서버에 올라간 내 글 수정. 작성자가 아니면 서버가 거부합니다. */
function ServerEditView({ postId }: { postId: string }) {
    const queryClient = useQueryClient();
    const edit = useQuery({
        queryKey: ['community', 'post', postId, 'edit'],
        queryFn: ({ signal }) => getPostForEdit(postId, signal),
        retry: shouldRetry,
        // 수정 화면은 항상 최신 글로 채웁니다.
        gcTime: 0,
    });
    const editingPost = useMemo(() => (edit.data ? toEditingPost(edit.data) : undefined), [edit.data]);

    if (!edit.data || !editingPost) {
        return (
            <CommunityLayout>
                <CommunityHeader />
                {edit.isError ? (
                    <ErrorComponent message={edit.error.message} onRetry={() => edit.refetch()} />
                ) : (
                    <Loading />
                )}
            </CommunityLayout>
        );
    }

    const submit = async (draft: NewPost) => {
        const updated = await updatePost(postId, await buildPostRequest(draft));
        queryClient.setQueryData(['community', 'post', postId], updated);
        // 목록·검색 결과의 제목·대표 사진도 새로 받습니다.
        queryClient.invalidateQueries({ queryKey: ['community', 'posts'] });
        showToast('게시글을 수정했어요.');
        backToFeed();
    };

    return (
        <CommunityWriteForm
            editingPost={editingPost}
            server={{ pollLocked: Boolean(edit.data.poll?.locked), onSubmit: submit }}
        />
    );
}

export default function CommunityEditView({ postId }: { postId: string }) {
    if (isLocalPostId(postId)) return <LocalEditView postId={postId} />;
    if (!/^\d+$/.test(postId)) return <Message text="게시글을 찾을 수 없어요." />;
    return <ServerEditView postId={postId} />;
}
