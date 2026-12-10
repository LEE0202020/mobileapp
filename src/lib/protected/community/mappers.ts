import { blocksToBody } from '@/lib/protected/community/blocks';
import { parseContent } from '@/lib/protected/community/contentMarkers';
import type { Post, PostComment, PostMedia } from '@/types/community/community.type';
import type {
    CommentResponse,
    PostDetailResponse,
    PostFeedItemResponse,
} from '@/types/community/communityFeed.type';

/** 서버에 프로필 이모지가 없어 기본값을 씁니다. */
const DEFAULT_EMOJI = '🌱';

/** 목록 한 건. 본문·첨부·댓글 내용은 상세 조회에서만 받습니다. */
export function toFeedPost(item: PostFeedItemResponse): Post {
    return {
        id: String(item.id),
        boardId: item.category,
        prefix: item.prefix,
        title: item.title,
        body: '',
        author: {
            nickname: item.authorName,
            emoji: DEFAULT_EMOJI,
            imageUrl: item.authorImageUrl,
        },
        createdAt: item.createdAt,
        viewCount: item.viewCount,
        likeCount: item.likeCount,
        commentCount: item.commentCount,
        media: item.thumbnailUrl ? [{ id: `${item.id}-thumb`, type: 'image', uri: item.thumbnailUrl }] : [],
        tags: [],
        comments: [],
    };
}

export function toDetailPost(detail: PostDetailResponse): Post {
    const photos = detail.photos.map(
        (uri, index): PostMedia => ({ id: `${detail.id}-photo-${index}`, type: 'image', uri }),
    );
    const videos = detail.videos.map(
        ({ url }, index): PostMedia => ({ id: `${detail.id}-video-${index}`, type: 'video', uri: url }),
    );
    const blocks = parseContent(detail.content, photos, videos, detail.places);

    return {
        ...toFeedPost(detail),
        body: blocksToBody(blocks),
        blocks,
        media: [...photos, ...videos],
        poll: detail.poll
            ? {
                  question: detail.poll.question,
                  options: detail.poll.options.map((option) => option.text),
                  votes: detail.poll.options.map((option) => option.votes),
                  multiple: detail.poll.allowMultiple,
                  voterCount: detail.poll.voterCount,
              }
            : undefined,
        isMine: detail.isMine,
    };
}

export function toPostComment(comment: CommentResponse): PostComment {
    return {
        id: String(comment.id),
        author: { nickname: comment.authorName, emoji: DEFAULT_EMOJI, imageUrl: comment.authorImageUrl },
        body: comment.content,
        createdAt: comment.createdAt,
    };
}
