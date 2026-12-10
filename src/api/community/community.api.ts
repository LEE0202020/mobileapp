import { File } from 'expo-file-system';

import { apiRequest } from '@/api/client';
import type {
    CommentResponse,
    PostDetailResponse,
    PostEditResponse,
    PostUpdateRequest,
    UploadedFileResponse,
    UploadedImageResponse,
} from '@/types/community/communityFeed.type';

export const getPost = (postId: string, signal?: AbortSignal) =>
    apiRequest<PostDetailResponse>(`/communities/posts/${postId}`, { signal });

export const getComments = (postId: string, signal?: AbortSignal) =>
    apiRequest<CommentResponse[]>(`/communities/posts/${postId}/comments`, { signal });

export const createComment = (postId: string, content: string) =>
    apiRequest<CommentResponse>(`/communities/posts/${postId}/comments`, { method: 'POST', body: { content } });

/** 수정 화면에 채울 내 게시글. 작성자 본인만 읽을 수 있습니다. */
export const getPostForEdit = (postId: string, signal?: AbortSignal) =>
    apiRequest<PostEditResponse>(`/communities/posts/${postId}/edit`, { signal });

/** 게시글 등록 */
export const createPost = (body: Omit<PostUpdateRequest, 'keepPhotoIds' | 'keepVideoIds'>) =>
    apiRequest<PostDetailResponse>('/communities/posts', { method: 'POST', body });

/** 내 게시글 수정 */
export const updatePost = (postId: string, body: PostUpdateRequest) =>
    apiRequest<PostDetailResponse>(`/communities/posts/${postId}`, { method: 'PUT', body });

const UPLOAD_TIMEOUT_MS = 120_000;

// Expo 의 fetch 는 { uri, name, type } 객체를 지원하지 않으므로 expo-file-system 의 File 로 보냅니다.
const toForm = (uri: string) => {
    const form = new FormData();
    form.append('file', new File(uri) as unknown as Blob);
    form.append('folder', 'post');
    return form;
};

/** 게시글 사진을 S3 에 올립니다. 썸네일도 함께 만들어집니다. */
export const uploadPostImage = (uri: string) =>
    apiRequest<UploadedImageResponse>('/s3/image', { method: 'POST', body: toForm(uri), timeoutMs: UPLOAD_TIMEOUT_MS });

/** 게시글 동영상을 S3 에 올립니다. */
export const uploadPostVideo = (uri: string) =>
    apiRequest<UploadedFileResponse>('/s3/general-file', {
        method: 'POST',
        body: toForm(uri),
        timeoutMs: UPLOAD_TIMEOUT_MS,
    });

/** 내 게시글 삭제. 작성자 본인만 지울 수 있습니다. */
export const deletePost = (postId: string) =>
    apiRequest<null>(`/communities/posts/${postId}`, { method: 'DELETE' });

/** 조회수 반영. 같은 회원·기기는 서버가 24시간에 한 번만 셉니다. */
export const addPostView = (postId: string) =>
    apiRequest<{ viewCount: number }>(`/communities/posts/${postId}/view`, { method: 'POST' });
