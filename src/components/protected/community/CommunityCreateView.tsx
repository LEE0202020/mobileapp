import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { createPost } from '@/api/community/community.api';
import { buildPostRequest } from '@/lib/protected/community/serverPostEdit';
import type { NewPost } from '@/types/community/community.type';

import CommunityWriteForm from './CommunityWriteForm';
import { showToast } from './Toast';

/** 새 글 작성. 사진·동영상을 올린 뒤 서버에 등록해 웹에서도 보이게 합니다. */
export default function CommunityCreateView() {
    const queryClient = useQueryClient();

    const submit = async (draft: NewPost) => {
        const created = await createPost(await buildPostRequest(draft));
        const postId = String(created.id);
        queryClient.setQueryData(['community', 'post', postId], created);
        // 목록·검색 결과에 새 글이 보이게 합니다.
        queryClient.invalidateQueries({ queryKey: ['community', 'posts'] });
        showToast('게시글을 등록했어요.');
        router.replace({ pathname: '/community/[postId]', params: { postId } });
    };

    return <CommunityWriteForm server={{ onSubmit: submit }} />;
}
