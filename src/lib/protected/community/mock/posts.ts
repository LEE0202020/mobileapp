import type { Post, PostComment } from '@/types/community/community.type';

/** 백엔드 연동 전까지 사용하는 시안 기준 목업 데이터 */

const CHEERS: [nickname: string, emoji: string, body: string][] = [
    ['따뜻한햇살', '🌸', '저도 오늘 같은 검사 받고 왔어요. 건강하다는 말 들으면 정말 안심되죠 💚'],
    ['콩콩맘', '🌱', '고생 많으셨어요! 아기가 잘 크고 있다니 다행이에요.'],
    ['봄날의하루', '🌷', '축하해요. 남은 주수도 편안하게 보내세요.'],
    ['달빛토끼', '🐰', '초음파 사진 볼 때마다 뭉클해지더라고요.'],
    ['라온맘', '🍀', '검사 전 긴장되는 마음 너무 공감돼요.'],
    ['포근한토리', '👜', '건강하게 만나길 응원할게요!'],
];

function makeComments(postId: string, count: number): PostComment[] {
    return Array.from({ length: count }, (_, index) => {
        const [nickname, emoji, body] = CHEERS[index % CHEERS.length];
        // index 0 이 가장 최신 댓글
        const createdAt = new Date(Date.UTC(2026, 10, 28, 15, 0) - index * 60_000).toISOString();
        return { id: `${postId}-c${index}`, author: { nickname, emoji }, body, createdAt };
    });
}

export const MOCK_POSTS: Post[] = [
    {
        id: '1',
        boardId: 'pregnancy',
        title: '오늘 정밀 초음파 보고 왔어요! 😘',
        body: '오늘 드디어 정밀 초음파를 보고 왔어요. 검사 전에는 꽤 긴장했는데, 아기가 주수에 맞게 잘 자라고 있다는 말에 마음이 놓였어요. 💚',
        author: { nickname: '초코라떼맘', emoji: '🌱' },
        createdAt: '2026-11-28T14:27:00.000Z',
        timeLabel: '23:27',
        viewCount: 42,
        likeCount: 42,
        popularLikeCount: 1071,
        media: [
            { id: '1-m1', type: 'image', color: '#F0F1F3' },
            { id: '1-m2', type: 'image', color: '#E3E6E9' },
        ],
        tags: ['임신 28주', '함께해요'],
        comments: makeComments('1', 13),
    },
    {
        id: '2',
        boardId: 'parenting',
        title: '우리 아기가 예뻐요. 이뻐도 너무 이쁜 거 아니에요?',
        body: '자는 모습만 봐도 하루 피로가 다 풀려요. 다들 그러시죠?',
        author: { nickname: '포근한토리', emoji: '👜' },
        createdAt: '2026-11-28T14:26:00.000Z',
        timeLabel: '23:26',
        viewCount: 28,
        likeCount: 28,
        popularLikeCount: 1074,
        media: [{ id: '2-m1', type: 'image', color: '#F0F2F4' }],
        tags: ['육아일상'],
        comments: makeComments('2', 6),
    },
    {
        id: '3',
        boardId: 'neighborhood',
        title: '우리 동네 산모교실 신청이 열렸어요!',
        body: '이번 달 산모교실 신청이 시작되었어요. 가까운 곳에서 함께해요.',
        author: { nickname: 'NESTEP 소식', emoji: '📢' },
        createdAt: '2026-11-20T03:00:00.000Z',
        timeLabel: '11.20',
        viewCount: 310,
        likeCount: 12,
        media: [],
        tags: ['산모교실', '우리 동네'],
        comments: [],
    },
    {
        id: '4',
        boardId: 'neighborhood',
        title: '우리 동네 40주 여정, 예비 패밀리와 함께해요',
        body: '40주 여정을 함께 나눌 예비 패밀리를 기다려요.',
        author: { nickname: 'NESTEP', emoji: '🏡' },
        createdAt: '2026-11-19T03:00:00.000Z',
        timeLabel: '11.19',
        viewCount: 128,
        likeCount: 9,
        media: [],
        tags: ['40주 여정', '우리 동네'],
        comments: [],
    },
];
