import type { PostBlock, PostMedia, PostPlace } from '@/types/community/community.type';

/**
 * 서버 본문 안의 사진·동영상·장소 위치 표시. 웹(frontapp/lib/community/postContent.ts)과 같은 규칙입니다.
 * [[place:1]] 은 첫 번째 장소, [[photo:1]] 은 첫 번째 사진, [[photo:1:50]] 은 본문 폭의 50%, [[photo:1:50:left]] 는 왼쪽 정렬입니다.
 */
const MARKER = /^\[\[(photo|video|place):(\d+)(?::(\d+))?(?::(left|right))?\]\]$/;
const PHOTO_SIZES = [25, 50, 75, 100] as const;

/**
 * 서버 본문을 글·첨부·장소 블록으로 나눕니다. photos·videos·places 는 서버가 돌려준 순서여야 합니다.
 * 본문에 자리가 없는 사진·동영상은 맨 위에, 장소는 맨 아래에 둡니다.
 * 없는 항목을 가리키거나 같은 항목을 두 번 가리키는 줄은 글 그대로 둡니다.
 */
export function parseContent(
    content: string,
    photos: PostMedia[],
    videos: PostMedia[],
    places: PostPlace[] = [],
): PostBlock[] {
    const toPlaceBlock = (place: PostPlace, index: number): PostBlock => ({ id: `place-${index}`, type: 'place', place });
    const blocks: PostBlock[] = [];
    const placed = new Set<string>();
    let lines: string[] = [];
    const flushText = () => {
        const text = lines.join('\n');
        if (text.trim()) blocks.push({ id: `text-${blocks.length}`, type: 'text', text });
        lines = [];
    };

    for (const line of content.replace(/\r\n/g, '\n').split('\n')) {
        const [, kind, number, size, align] = MARKER.exec(line.trim()) ?? [];
        const index = Number(number) - 1;
        if (kind === 'place' && places[index] && !placed.has(`place-${index}`)) {
            placed.add(`place-${index}`);
            flushText();
            blocks.push(toPlaceBlock(places[index], index));
            continue;
        }
        const media = kind === 'photo' ? photos[index] : kind === 'video' ? videos[index] : undefined;
        if (!media || placed.has(media.id)) {
            lines.push(line);
            continue;
        }
        placed.add(media.id);
        flushText();
        const styled: PostMedia =
            kind === 'photo'
                ? {
                      ...media,
                      size: PHOTO_SIZES.find((item) => item === Number(size)),
                      align: align as PostMedia['align'],
                  }
                : media;
        blocks.push({ id: media.id, type: 'media', media: styled });
    }
    flushText();

    const unplaced = [...photos, ...videos]
        .filter((media) => !placed.has(media.id))
        .map((media): PostBlock => ({ id: media.id, type: 'media', media }));
    const unplacedPlaces = places.map(toPlaceBlock).filter((block) => !placed.has(block.id));
    return [...unplaced, ...blocks, ...unplacedPlaces];
}

/**
 * 블록을 서버에 저장할 본문으로 만듭니다. photos·videos 는 저장된 뒤의 첨부 순서여야 합니다.
 * 장소는 본문에 놓인 순서(blocksToPlaces)로 저장해야 번호가 맞습니다.
 */
export function serializeContent(blocks: PostBlock[], photos: PostMedia[], videos: PostMedia[]): string {
    let placeNumber = 0;
    return blocks
        .map((block) => {
            if (block.type === 'text') return block.text;
            if (block.type === 'place') return `[[place:${++placeNumber}]]`;
            const { media } = block;
            const kind = media.type === 'image' ? 'photo' : 'video';
            const index = (kind === 'photo' ? photos : videos).findIndex((item) => item.id === media.id);
            if (index < 0) return '';
            return `[[${[kind, index + 1, media.size, media.align].filter(Boolean).join(':')}]]`;
        })
        .filter(Boolean)
        .join('\n')
        .trim();
}
