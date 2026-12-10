import type { Board, BoardId, FeedTab } from '@/types/community/community.type';

export const BOARDS: Board[] = [
    { id: 'all', label: '전체 피드' },
    { id: 'pregnancy', label: '임신 이야기' },
    { id: 'parenting', label: '육아 이야기' },
    { id: 'neighborhood', label: '우리 동네' },
    { id: 'health', label: '건강・병원' },
    { id: 'living', label: '살림・추천' },
];

export function getBoard(id: BoardId): Board {
    return BOARDS.find((board) => board.id === id) ?? BOARDS[0];
}

export const FEED_TABS: { id: FeedTab; label: string }[] = [
    { id: 'latest', label: '최신글' },
    { id: 'popular', label: '인기글' },
];

export const DAILY_QUOTE = {
    lead: '완벽하지 않아도 괜찮아요.',
    cheer: '오늘도 충분히 잘하고 있어요.',
};

export const NOTICE_POST_ID = '3';

/** 브랜드명은 시안에서 아직 정해지지 않은 자리표시입니다. */
export const BRAND_RANKS = Array.from({ length: 10 }, (_, index) => ({
    rank: index + 1,
    name: '[브랜드명]',
    rising: index !== 0,
}));

export const POST_PREFIXES = ['질문', '후기', '정보', '일상'];

export const STICKERS = [
    '😊', '😘', '🥰', '😂', '🥲', '😭', '🤗', '🤰',
    '👶', '🍼', '🧸', '🌱', '🌸', '💚', '💛', '✨',
    '😄', '😆', '😍', '🤩', '😌', '😴', '🥱', '🤔',
    '😮', '😅', '😢', '🥺', '😤', '🤒', '🤢', '🥳',
    '👍', '👏', '🙏', '💪', '🤝', '👨‍👩‍👧', '🤱', '🚼',
    '❤️', '🧡', '💗', '💕', '⭐', '🎉', '🎂', '🎁',
    '🌷', '🍀', '🌈', '☀️', '🌙', '🍓', '🍎', '☕',
];

export const MAX_PLACES = 5;
export const MAX_PHOTOS = 10;

/**
 * 서버 글의 게시판별 말머리. 백엔드 POST_PREFIXES_BY_CATEGORY 와 같아야 합니다.
 * 서버는 게시판에 맞지 않는 말머리를 거부하고, 말머리가 없으면 "질문"을 씁니다.
 */
export const SERVER_BOARD_PREFIXES: Record<Exclude<BoardId, 'all'>, string[]> = {
    pregnancy: ['질문', '후기', '정보 공유', '일상'],
    parenting: ['질문', '후기', '정보 공유', '일상'],
    neighborhood: ['질문', '정보 공유', '모임', '일상'],
    health: ['질문', '후기', '정보 공유'],
    living: ['질문', '추천', '후기', '정보 공유'],
};
export const DEFAULT_SERVER_PREFIX = '질문';
/** 서버 글 첨부·투표 제한 (백엔드 post_schema 기준) */
export const MAX_SERVER_VIDEOS = 3;
export const MAX_SERVER_VIDEO_SECONDS = 60;
export const MAX_SERVER_POLL_OPTIONS = 5;
export const MAX_POLL_OPTIONS = 10;
