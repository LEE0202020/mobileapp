export type BoardId = 'all' | 'pregnancy' | 'parenting' | 'neighborhood' | 'health' | 'living';

export type FeedTab = 'latest' | 'popular';

export interface Board {
    id: BoardId;
    label: string;
}

export interface Author {
    nickname: string;
    /** 프로필 이모지 */
    emoji: string;
    /** 프로필 사진. 없으면 기본 아이콘을 보여줍니다. */
    imageUrl?: string | null;
}

export interface PostMedia {
    id: string;
    type: 'image' | 'video';
    /** 기기에서 선택한 파일. 없으면 color 자리표시를 보여줍니다. */
    uri?: string;
    color?: string;
    /** 원본 크기(px). 알 수 없으면 없습니다. */
    width?: number;
    height?: number;
    /** 웹에서 정한 사진 폭(본문 폭의 %). 없으면 전체 폭입니다. */
    size?: 25 | 50 | 75 | 100;
    /** 폭을 줄인 사진의 정렬. 없으면 가운데입니다. */
    align?: 'left' | 'right';
    /** 서버에 이미 올라가 있는 첨부의 id. 없으면 기기에서 새로 고른 파일입니다. */
    serverId?: number;
    /** 동영상 길이(초) */
    duration?: number;
    /** 업로드할 때 쓰는 파일 정보 */
    mimeType?: string;
    fileName?: string;
}

export interface TextBlock {
    id: string;
    type: 'text';
    text: string;
}

/** 본문에 넣은 사진 또는 동영상 */
export interface MediaBlock {
    id: string;
    type: 'media';
    media: PostMedia;
}

/** 본문에 넣은 장소 */
export interface PlaceBlock {
    id: string;
    type: 'place';
    place: PostPlace;
}

export type PostBlock = TextBlock | MediaBlock | PlaceBlock;

export interface Poll {
    /** 서버 글에만 있는 투표 질문 */
    question?: string;
    options: string[];
    multiple: boolean;
    /** 항목별 득표수. options 와 같은 순서이며, 없으면 0표입니다. */
    votes?: number[];
    /** 투표에 참여한 인원. 중복 선택이면 득표수의 합과 다를 수 있습니다. */
    voterCount?: number;
}

export interface PostComment {
    id: string;
    author: Pick<Author, 'nickname' | 'emoji' | 'imageUrl'>;
    body: string;
    createdAt: string;
}

/** 글에 첨부한 장소. 좌표 없이 저장된 예전 서버 글은 좌표가 null 입니다. */
export interface PostPlace {
    name: string;
    address: string;
    latitude: number | null;
    longitude: number | null;
}

export interface Post {
    id: string;
    boardId: BoardId;
    prefix?: string;
    title: string;
    body: string;
    author: Author;
    createdAt: string;
    /** 목업 데이터용 고정 표기. 없으면 createdAt 으로 계산합니다. */
    timeLabel?: string;
    viewCount: number;
    likeCount: number;
    /** 시안의 인기글 카드에 표기된 누적 공감 수 */
    popularLikeCount?: number;
    media: PostMedia[];
    /** 글과 사진·동영상을 작성한 순서. 없으면 첨부 파일 다음에 본문을 보여줍니다. */
    blocks?: PostBlock[];
    tags: string[];
    comments: PostComment[];
    /** 댓글 내용 없이 개수만 아는 서버 목록용 */
    commentCount?: number;
    poll?: Poll;
    /** 현재 사용자가 작성한 글 */
    isMine?: boolean;
}

export type NewPost = Pick<
    Post,
    'boardId' | 'prefix' | 'title' | 'body' | 'media' | 'blocks' | 'poll'
>;
