import type { BoardId, PostPlace } from './community.type';

/** 백엔드 커뮤니티 API 응답 형식 (backapp/src/app/schema 기준) */

export type PostSort = 'latest' | 'popular';

export interface PostFeedItemResponse {
    id: number;
    category: Exclude<BoardId, 'all'>;
    prefix: string;
    title: string;
    authorName: string;
    /** 프로필 사진이 없으면 null */
    authorImageUrl: string | null;
    thumbnailUrl: string | null;
    likeCount: number;
    commentCount: number;
    viewCount: number;
    createdAt: string;
}

export interface PostFeedResponse {
    items: PostFeedItemResponse[];
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
}

export interface PostDetailResponse extends PostFeedItemResponse {
    content: string;
    photos: string[];
    videos: { url: string; duration: number }[];
    places: PostPlace[];
    poll: {
        question: string;
        options: { text: string; votes: number }[];
        allowMultiple: boolean;
        voterCount: number;
        myVotes: number[];
    } | null;
    isMine: boolean;
}

/** GET /communities/posts/{id}/edit: 수정 화면에 채울 내 글 */
export interface PostEditResponse {
    id: number;
    category: Exclude<BoardId, 'all'>;
    prefix: string;
    title: string;
    content: string;
    photos: { id: number; url: string }[];
    videos: { id: number; url: string; duration: number }[];
    places: PostPlace[];
    poll: {
        question: string;
        options: string[];
        allowMultiple: boolean;
        /** 참여한 사람이 있어 바꿀 수 없음 */
        locked: boolean;
    } | null;
}

/** PUT /communities/posts/{id} 요청. photos·videos 에는 새로 올린 파일만, 남길 기존 첨부는 id 로 보냅니다. */
export interface PostUpdateRequest {
    category: Exclude<BoardId, 'all'>;
    prefix: string;
    title: string;
    content: string;
    isPublic: boolean;
    photos: { key: string; url: string; thumbUrl: string | null }[];
    videos: { key: string; url: string; duration: number }[];
    places: PostPlace[];
    poll: { question: string; options: string[]; allowMultiple: boolean } | null;
    keepPhotoIds: number[];
    keepVideoIds: number[];
}

/** POST /s3/image */
export interface UploadedImageResponse {
    originalKey: string;
    originalUrl: string;
    thumbUrl: string | null;
}

/** POST /s3/general-file */
export interface UploadedFileResponse {
    fileKey: string;
    fileUrl: string;
}

export interface CommentResponse {
    id: number;
    authorName: string;
    authorImageUrl: string | null;
    content: string;
    isSecret: boolean;
    isMine: boolean;
    createdAt: string;
}
