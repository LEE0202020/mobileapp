import type { PostBlock, PostMedia, PostPlace, TextBlock } from '@/types/community/community.type';

/**
 * 글과 사진·동영상·장소를 섞어 쓰는 본문 편집 규칙.
 * 편집 중에는 항상 글 - 첨부 - 글 - … - 글 순서를 유지해 어느 위치에서든 글을 쓸 수 있습니다.
 */

export interface TextCursor {
    id: string;
    start: number;
    end: number;
}

export type MoveDirection = 'up' | 'down';

let sequence = 0;
const nextId = () => `block-${Date.now()}-${sequence++}`;

export const createTextBlock = (text = ''): TextBlock => ({ id: nextId(), type: 'text', text });

const joinText = (...parts: string[]) => parts.filter(Boolean).join('\n');

/** 이어진 글은 합치고, 첨부 파일의 앞뒤에는 글 칸을 만듭니다. */
function normalize(blocks: PostBlock[]): PostBlock[] {
    const result: PostBlock[] = [];
    for (const block of blocks) {
        const last = result[result.length - 1];
        if (block.type === 'text') {
            if (last?.type === 'text') result[result.length - 1] = { ...last, text: joinText(last.text, block.text) };
            else result.push(block);
        } else {
            if (last?.type !== 'text') result.push(createTextBlock());
            result.push(block);
        }
    }
    if (result[result.length - 1]?.type !== 'text') result.push(createTextBlock());
    return result;
}

/** 커서가 있는 글 칸. 커서가 없으면 마지막 글 칸의 끝입니다. */
function locate(blocks: PostBlock[], cursor: TextCursor | null) {
    let index = blocks.findIndex((block) => block.type === 'text' && block.id === cursor?.id);
    const found = index >= 0;
    if (!found) index = blocks.length - 1;
    const target = blocks[index] as TextBlock;
    const length = target.text.length;
    return {
        index,
        target,
        start: found && cursor ? Math.min(cursor.start, length) : length,
        end: found && cursor ? Math.min(cursor.end, length) : length,
    };
}

/** 커서 위치에 문자를 넣습니다. */
export function insertText(blocks: PostBlock[], cursor: TextCursor | null, text: string, onOwnLine = false) {
    const { index, target, start, end } = locate(blocks, cursor);
    const before = target.text.slice(0, start);
    const lead = onOwnLine && before && !before.endsWith('\n') ? '\n' : '';
    const position = start + lead.length + text.length;
    const next = [...blocks];
    next[index] = { ...target, text: before + lead + text + target.text.slice(end) };
    return { blocks: next, cursor: { id: target.id, start: position, end: position } };
}

/** 커서 위치에서 글을 나누고 그 사이에 사진·동영상·장소를 넣습니다. */
export function insertBlocks(blocks: PostBlock[], cursor: TextCursor | null, items: Exclude<PostBlock, TextBlock>[]) {
    const { index, target, end } = locate(blocks, cursor);
    const before = target.text.slice(0, end).replace(/\n$/, '');
    const after = target.text.slice(end).replace(/^\n/, '');
    const inserted: PostBlock[] = [{ ...target, text: before }];
    let tail = target;
    items.forEach((item, order) => {
        // 상태 갱신 함수가 다시 실행되어도 커서가 같은 칸을 가리키도록 id 를 고정합니다.
        const text = order === items.length - 1 ? after : '';
        tail = { id: `${item.id}-after`, type: 'text', text };
        inserted.push(item, tail);
    });
    return {
        blocks: normalize([...blocks.slice(0, index), ...inserted, ...blocks.slice(index + 1)]),
        // 다음 입력은 마지막으로 넣은 항목 바로 아래에서 이어집니다.
        cursor: { id: tail.id, start: 0, end: 0 },
    };
}

export function removeBlock(blocks: PostBlock[], id: string): PostBlock[] {
    return normalize(blocks.filter((block) => block.id !== id));
}

/**
 * 사진·동영상·장소를 글 한 줄만큼 위/아래로 옮깁니다. 사이에 글이 없으면 이웃한 항목과 자리를 바꿉니다.
 * 더 옮길 수 없으면 받은 배열을 그대로 돌려줍니다.
 */
export function moveBlock(blocks: PostBlock[], id: string, direction: MoveDirection): PostBlock[] {
    const index = blocks.findIndex((block) => block.id === id);
    const before = blocks[index - 1];
    const after = blocks[index + 1];
    if (before?.type !== 'text' || after?.type !== 'text') return blocks;

    const up = direction === 'up';
    const passing = up ? before.text.replace(/\n+$/, '') : after.text.replace(/^\n+/, '');
    const next = [...blocks];

    if (passing.trim()) {
        const lines = passing.split('\n');
        const line = (up ? lines.pop() : lines.shift()) ?? '';
        const rest = lines.join('\n');
        next[index - 1] = { ...before, text: up ? rest : joinText(before.text, line) };
        next[index + 1] = { ...after, text: up ? joinText(line, after.text) : rest };
        return next;
    }

    const other = index + (up ? -2 : 2);
    if (!next[other] || next[other].type === 'text') return blocks;
    [next[index], next[other]] = [next[other], next[index]];
    return next;
}

/** 목록·검색에서 사용하는 본문 글 */
export function blocksToBody(blocks: PostBlock[]): string {
    return blocks
        .map((block) => (block.type === 'text' ? block.text.trim() : ''))
        .filter(Boolean)
        .join('\n');
}

export function blocksToMedia(blocks: PostBlock[]): PostMedia[] {
    return blocks.flatMap((block) => (block.type === 'media' ? [block.media] : []));
}

/** 본문에 놓인 순서대로의 장소 */
export function blocksToPlaces(blocks: PostBlock[]): PostPlace[] {
    return blocks.flatMap((block) => (block.type === 'place' ? [block.place] : []));
}

/** 등록된 글을 다시 편집할 수 있게 첨부 파일 앞뒤에 글 칸을 되살립니다. */
export const toEditableBlocks = (blocks: PostBlock[]): PostBlock[] => normalize(blocks);

/** 등록할 때 빈 글 칸을 없앱니다. */
export function compactBlocks(blocks: PostBlock[]): PostBlock[] {
    return blocks.flatMap((block): PostBlock[] => {
        if (block.type !== 'text') return [block];
        const text = block.text.replace(/^\n+|\s+$/g, '');
        return text ? [{ ...block, text }] : [];
    });
}
