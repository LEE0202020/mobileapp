import { uploadPostImage, uploadPostVideo } from '@/api/community/community.api';
import { DEFAULT_SERVER_PREFIX } from '@/constants/protected/community/feed';
import { blocksToBody, blocksToMedia, blocksToPlaces } from '@/lib/protected/community/blocks';
import { parseContent, serializeContent } from '@/lib/protected/community/contentMarkers';
import type { NewPost, Post, PostMedia } from '@/types/community/community.type';
import type { PostEditResponse, PostUpdateRequest } from '@/types/community/communityFeed.type';

/** 수정 화면에 채울 서버 글. 첨부는 serverId 로 기존 파일임을 표시합니다. */
export function toEditingPost(data: PostEditResponse): Post {
    const photos = data.photos.map(
        (photo): PostMedia => ({ id: `server-photo-${photo.id}`, type: 'image', uri: photo.url, serverId: photo.id }),
    );
    const videos = data.videos.map(
        (video): PostMedia => ({
            id: `server-video-${video.id}`,
            type: 'video',
            uri: video.url,
            serverId: video.id,
            duration: video.duration,
        }),
    );
    const blocks = parseContent(data.content, photos, videos, data.places);
    return {
        id: String(data.id),
        boardId: data.category,
        prefix: data.prefix,
        title: data.title,
        body: blocksToBody(blocks),
        blocks,
        media: blocksToMedia(blocks),
        poll: data.poll
            ? { question: data.poll.question, options: data.poll.options, multiple: data.poll.allowMultiple }
            : undefined,
        author: { nickname: '', emoji: '' },
        createdAt: '',
        viewCount: 0,
        likeCount: 0,
        tags: [],
        comments: [],
        isMine: true,
    };
}

/** 새로 고른 사진·동영상을 올리고 등록·수정 요청 본문을 만듭니다. */
export async function buildPostRequest(draft: NewPost): Promise<PostUpdateRequest> {
    if (draft.boardId === 'all') throw new Error('게시판을 선택해 주세요.');
    const isNew = (media: PostMedia): media is PostMedia & { uri: string } =>
        media.serverId == null && Boolean(media.uri);
    const images = draft.media.filter((media) => media.type === 'image');
    const videos = draft.media.filter((media) => media.type === 'video');

    const [photos, uploadedVideos] = await Promise.all([
        Promise.all(
            images.filter(isNew).map(async (media) => {
                const uploaded = await uploadPostImage(media.uri);
                return { key: uploaded.originalKey, url: uploaded.originalUrl, thumbUrl: uploaded.thumbUrl };
            }),
        ),
        Promise.all(
            videos.filter(isNew).map(async (media) => {
                const uploaded = await uploadPostVideo(media.uri);
                return { key: uploaded.fileKey, url: uploaded.fileUrl, duration: media.duration ?? 0 };
            }),
        ),
    ]);

    // 저장 뒤의 첨부 순서: 서버는 남긴 첨부를 원래 순서(id 순)로 두고 새 첨부를 그 뒤에 붙입니다.
    const savedOrder = (items: PostMedia[]) => [
        ...items.filter((media) => media.serverId != null).sort((a, b) => a.serverId! - b.serverId!),
        ...items.filter(isNew),
    ];

    return {
        category: draft.boardId,
        prefix: draft.prefix || DEFAULT_SERVER_PREFIX,
        title: draft.title,
        content: serializeContent(draft.blocks ?? [], savedOrder(images), savedOrder(videos)),
        isPublic: true,
        photos,
        videos: uploadedVideos,
        places: blocksToPlaces(draft.blocks ?? []),
        poll: draft.poll
            ? {
                  // 앱의 투표 화면에는 질문 칸이 없어 새 투표는 글 제목을 질문으로 씁니다.
                  question: draft.poll.question || draft.title,
                  options: draft.poll.options,
                  allowMultiple: draft.poll.multiple,
              }
            : null,
        keepPhotoIds: images.flatMap((media) => (media.serverId == null ? [] : [media.serverId])),
        keepVideoIds: videos.flatMap((media) => (media.serverId == null ? [] : [media.serverId])),
    };
}
