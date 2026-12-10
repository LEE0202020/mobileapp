import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';

import {
    DEFAULT_SERVER_PREFIX,
    getBoard,
    MAX_PHOTOS,
    MAX_PLACES,
    MAX_SERVER_POLL_OPTIONS,
    MAX_SERVER_VIDEO_SECONDS,
    MAX_SERVER_VIDEOS,
    POST_PREFIXES,
    SERVER_BOARD_PREFIXES,
    STICKERS,
} from '@/constants/protected/community/feed';
import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { useCommunityStore } from '@/lib/communityLocalStore';
import {
    blocksToBody,
    blocksToMedia,
    blocksToPlaces,
    compactBlocks,
    createTextBlock,
    insertBlocks,
    insertText,
    moveBlock,
    removeBlock,
    toEditableBlocks,
    type TextCursor,
} from '@/lib/protected/community/blocks';
import { backToFeed } from '@/lib/protected/community/navigation';
import { cn } from '@/lib/utils';
import { colors } from '@/styles/tokens';
import type { BoardId, NewPost, Poll, Post, PostBlock, PostMedia, PostPlace } from '@/types/community/community.type';

import BlockEditor from './BlockEditor';
import BoardSheet from './BoardSheet';
import BottomSheet from './BottomSheet';
import CommunityLayout from './CommunityLayout';
import EncouragementBanner from './EncouragementBanner';
import FormHeader from './FormHeader';
import PlaceSearchSheet from './PlaceSearchSheet';
import PollEditor from './PollEditor';
import PostAttachments from './PostAttachments';
import SelectRow from './SelectRow';
import { showToast } from './Toast';
import WriteToolbar, { type ToolId } from './WriteToolbar';

type Overlay = 'board' | 'prefix' | 'sticker' | 'place' | 'poll' | 'discard' | null;

/** 서버에 저장하는 글. 서버 규칙(게시판별 말머리, 첨부·투표 제한)을 따르고 저장은 onSubmit 이 맡습니다. */
export interface ServerSaveOptions {
    /** 참여한 사람이 있어 투표를 바꿀 수 없음 */
    pollLocked?: boolean;
    /** 실패하면 오류를 던집니다. 성공하면 화면 이동은 onSubmit 이 맡습니다. */
    onSubmit: (draft: NewPost) => Promise<void>;
}

interface CommunityWriteFormProps {
    /** 있으면 이 글을 수정합니다. */
    editingPost?: Post;
    /** 서버에 등록하거나 서버 글을 수정할 때 넘깁니다. 없으면 이 기기의 글을 수정합니다. */
    server?: ServerSaveOptions;
}

const POLL_LOCKED_MESSAGE = '참여한 사람이 있는 투표는 바꿀 수 없어요.';

/** 본문 블록이 없는 글은 첨부 파일과 본문 글로 블록을 만듭니다. */
const initialBlocks = (post?: Post): PostBlock[] => {
    if (!post) return [createTextBlock()];
    if (post.blocks?.length) return toEditableBlocks(post.blocks);
    return toEditableBlocks([
        ...post.media.map((media): PostBlock => ({ id: media.id, type: 'media', media })),
        createTextBlock(post.body),
    ]);
};

export default function CommunityWriteForm({ editingPost, server }: CommunityWriteFormProps) {
    const updatePost = useCommunityStore((state) => state.updatePost);
    const isEditing = Boolean(editingPost);

    const [boardId, setBoardId] = useState<BoardId>(
        editingPost && editingPost.boardId !== 'all' ? editingPost.boardId : 'pregnancy',
    );
    const [prefix, setPrefix] = useState<string | undefined>(editingPost?.prefix);
    const [title, setTitle] = useState(editingPost?.title ?? '');
    /** 본문의 글과 사진·동영상·장소 */
    const [blocks, setBlocks] = useState<PostBlock[]>(() => initialBlocks(editingPost));
    const [poll, setPoll] = useState<Poll | undefined>(editingPost?.poll);
    const [bannerVisible, setBannerVisible] = useState(true);
    const [overlay, setOverlay] = useState<Overlay>(null);
    const [saving, setSaving] = useState(false);
    /** 본문에서 마지막으로 커서가 있던 위치 */
    const cursor = useRef<TextCursor | null>(null);
    const [bodyFocused, setBodyFocused] = useState(false);
    const keyboardVisible = useKeyboardVisible();
    /** 본문을 쓰는 중인지 */
    const writingBody = bodyFocused && keyboardVisible;

    const body = blocksToBody(blocks);
    const media = blocksToMedia(blocks);
    const images = media.filter((item) => item.type === 'image');
    const videos = media.filter((item) => item.type === 'video');
    const placeCount = blocksToPlaces(blocks).length;
    const photoCount = images.length;
    const hasPhotos = photoCount > 0;
    const pollLocked = Boolean(server?.pollLocked && poll);
    const prefixOptions: (string | undefined)[] =
        server && boardId !== 'all' ? SERVER_BOARD_PREFIXES[boardId] : [undefined, ...POST_PREFIXES];

    const selectBoard = (next: BoardId) => {
        setBoardId(next);
        // 서버 글은 게시판마다 쓸 수 있는 말머리가 달라 맞지 않으면 기본 말머리로 바꿉니다.
        if (server && next !== 'all' && prefix && !SERVER_BOARD_PREFIXES[next].includes(prefix)) {
            setPrefix(DEFAULT_SERVER_PREFIX);
        }
    };
    // 수정 중에는 무엇이든 바꿨을 수 있으니 취소할 때 항상 확인합니다.
    const isDirty = isEditing || Boolean(title || body || media.length || placeCount || poll);
    const closeOverlay = () => setOverlay(null);

    const insertIntoBody = (text: string, onOwnLine = false) => {
        const result = insertText(blocks, cursor.current, text, onOwnLine);
        cursor.current = result.cursor;
        setBlocks(result.blocks);
    };

    /** 장소는 마지막으로 커서가 있던 위치에 넣습니다. */
    const addPlace = (place: PostPlace) => {
        const result = insertBlocks(blocks, cursor.current, [{ id: `place-${Date.now()}`, type: 'place', place }]);
        cursor.current = result.cursor;
        setBlocks(result.blocks);
    };

    const pickMedia = async (type: PostMedia['type']) => {
        const remaining = type === 'image' ? MAX_PHOTOS - photoCount : 1;
        if (remaining <= 0) {
            showToast(`사진은 최대 ${MAX_PHOTOS}장까지 첨부할 수 있어요.`);
            return;
        }
        if (type === 'video' && server && videos.length >= MAX_SERVER_VIDEOS) {
            showToast(`동영상은 최대 ${MAX_SERVER_VIDEOS}개까지 첨부할 수 있어요.`);
            return;
        }
        try {
            // 기기의 사진 선택 화면(시스템 UI)을 엽니다.
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: type === 'image' ? ['images'] : ['videos'],
                allowsMultipleSelection: type === 'image',
                selectionLimit: remaining,
                orderedSelection: true,
                // 원본 화질 그대로 가져옵니다.
                quality: 1,
            });
            if (result.canceled) return;
            const picked = result.assets.slice(0, remaining).map(
                (asset, index): PostMedia => ({
                    id: `${Date.now()}-${index}`,
                    type,
                    uri: asset.uri,
                    width: asset.width || undefined,
                    height: asset.height || undefined,
                    // 선택 화면은 밀리초로 알려 줍니다.
                    duration: asset.duration ? Math.ceil(asset.duration / 1000) : undefined,
                    mimeType: asset.mimeType ?? undefined,
                    fileName: asset.fileName ?? undefined,
                }),
            );
            const tooLong = server && picked.some((item) => (item.duration ?? 0) > MAX_SERVER_VIDEO_SECONDS);
            if (tooLong) {
                showToast(`동영상은 ${MAX_SERVER_VIDEO_SECONDS}초 이하만 첨부할 수 있어요.`);
                return;
            }
            // 사진·동영상은 마지막으로 커서가 있던 위치에 넣습니다.
            const at = cursor.current;
            setBlocks((current) => {
                const inserted = insertBlocks(
                    current,
                    at,
                    picked.map((item) => ({ id: item.id, type: 'media', media: item })),
                );
                cursor.current = inserted.cursor;
                return inserted.blocks;
            });
        } catch {
            showToast('파일을 불러오지 못했어요.');
        }
    };

    const handleTool = (tool: ToolId) => {
        switch (tool) {
            case 'photo':
                pickMedia('image');
                break;
            case 'video':
                pickMedia('video');
                break;
            case 'divider':
                insertIntoBody('──────────\n', true);
                break;
            case 'place':
                if (placeCount >= MAX_PLACES) showToast(`장소는 최대 ${MAX_PLACES}개까지 넣을 수 있어요.`);
                else setOverlay('place');
                break;
            case 'poll':
                if (pollLocked) showToast(POLL_LOCKED_MESSAGE);
                else setOverlay('poll');
                break;
            default:
                setOverlay(tool);
        }
    };

    const submit = async () => {
        // 설정하지 않은 항목이 있으면 웹과 같은 문구로 알려 줍니다.
        const missing = [
            !title.trim() && '제목: 제목을 입력해주세요',
            !body.trim() && '내용: 사진, 장소 외에 글을 한 줄 이상 써주세요',
        ].filter(Boolean);
        if (missing.length > 0) {
            Alert.alert('안내', missing.join('\n'));
            return;
        }
        const draft: NewPost = {
            boardId,
            prefix,
            title: title.trim(),
            body,
            blocks: compactBlocks(blocks),
            // 사진을 앞에 두어 첫 번째 사진이 목록의 대표 사진이 되게 합니다.
            media: [...images, ...videos],
            poll,
        };
        if (server) {
            setSaving(true);
            try {
                await server.onSubmit(draft);
            } catch (error) {
                const fallback = `게시글을 ${isEditing ? '수정' : '등록'}하지 못했어요.`;
                showToast(error instanceof Error && error.message ? error.message : fallback);
                setSaving(false);
            }
            return;
        }
        if (editingPost) {
            updatePost(editingPost.id, draft);
            showToast('게시글을 수정했어요.');
            // 상세 화면으로 돌아갑니다.
            backToFeed();
        }
    };

    return (
        <CommunityLayout>
            <FormHeader
                submitLabel={saving ? '저장 중' : isEditing ? '수정' : '등록'}
                // 항목이 비어 있어도 누를 수 있어야 무엇이 빠졌는지 알려 줄 수 있습니다.
                canSubmit={!saving}
                onCancel={() => (saving ? undefined : isDirty ? setOverlay('discard') : backToFeed())}
                onSubmit={submit}
                // 안내 배너가 있는 기본 상태의 헤더가 시안에서 조금 더 높습니다.
                className={hasPhotos ? undefined : 'h-[56px]'}
            />

            <BlockEditor
                header={
                    <>
                        {!hasPhotos && bannerVisible && (
                            <View className="min-h-[61px] justify-center bg-quote">
                                <EncouragementBanner onClose={() => setBannerVisible(false)} />
                            </View>
                        )}

                        <SelectRow label={getBoard(boardId).label} onPress={() => setOverlay('board')} />
                        {/* 말머리는 게시판을 고르지 않아도 처음부터 보여 줍니다. */}
                        <SelectRow
                            label={prefix ?? '말머리를 선택해 주세요'}
                            onPress={() => setOverlay('prefix')}
                            className="h-[36px]"
                            textClassName={cn('font-pretendard text-[15px]', !prefix && 'text-muted')}
                        />

                        <TextInput
                            value={title}
                            onChangeText={setTitle}
                            maxLength={100}
                            accessibilityLabel="제목"
                            placeholder="어떤 이야기를 나누고 싶으세요?"
                            placeholderTextColor={colors.placeholder}
                            className={cn(
                                'border-b border-line py-0 text-ink outline-none',
                                hasPhotos ? 'h-[50px] px-[18px]' : 'h-[55px] px-[16px]',
                                title ? 'font-pretendard-bold text-[16px]' : 'font-pretendard text-[15px]',
                            )}
                        />
                    </>
                }
                blocks={blocks}
                onChangeText={(id, text) =>
                    setBlocks((current) =>
                        current.map((block) => (block.id === id && block.type === 'text' ? { ...block, text } : block)),
                    )
                }
                onCursorChange={(next) => (cursor.current = next)}
                onFocusText={(id, length) => {
                    setBodyFocused(true);
                    if (cursor.current?.id !== id) cursor.current = { id, start: length, end: length };
                }}
                onBlurText={() => setBodyFocused(false)}
                onMoveBlock={(id, direction) => setBlocks((current) => moveBlock(current, id, direction))}
                onRemoveBlock={(id) => setBlocks((current) => removeBlock(current, id))}
            />

            {/* 본문을 쓰는 동안에는 투표 첨부를 접어 두고, 키보드를 닫으면 다시 보여 줍니다. */}
            <PostAttachments
                poll={writingBody ? undefined : poll}
                onEditPoll={() => (pollLocked ? showToast(POLL_LOCKED_MESSAGE) : setOverlay('poll'))}
                onRemovePoll={() => (pollLocked ? showToast(POLL_LOCKED_MESSAGE) : setPoll(undefined))}
            />
            <WriteToolbar hasPhotos={hasPhotos} onSelect={handleTool} />

            <BoardSheet
                visible={overlay === 'board'}
                selectedId={boardId}
                onSelect={selectBoard}
                onClose={closeOverlay}
            />
            <BottomSheet visible={overlay === 'prefix'} title="말머리를 선택해 주세요" onClose={closeOverlay}>
                <View className="flex-row flex-wrap gap-[10px]">
                    {prefixOptions.map((item) => (
                        <Pressable
                            key={item ?? 'none'}
                            accessibilityRole="button"
                            onPress={() => {
                                setPrefix(item);
                                closeOverlay();
                            }}
                            className={cn(
                                'h-[40px] justify-center rounded-full border px-[18px]',
                                item === prefix ? 'border-ink bg-ink' : 'border-outline',
                            )}
                        >
                            <Text
                                className={cn('font-pretendard text-[12px]', item === prefix ? 'text-white' : 'text-ink')}
                            >
                                {item ?? '선택 안 함'}
                            </Text>
                        </Pressable>
                    ))}
                </View>
            </BottomSheet>
            <BottomSheet visible={overlay === 'sticker'} title="스티커" onClose={closeOverlay}>
                <View className="flex-row flex-wrap">
                    {STICKERS.map((sticker) => (
                        <Pressable
                            key={sticker}
                            accessibilityRole="button"
                            onPress={() => {
                                insertIntoBody(sticker);
                                closeOverlay();
                            }}
                            className="h-[44px] w-[12.5%] items-center justify-center active:opacity-60"
                        >
                            <Text className="text-[24px]">{sticker}</Text>
                        </Pressable>
                    ))}
                </View>
            </BottomSheet>
            <BottomSheet visible={overlay === 'discard'} title={isEditing ? '수정한 내용을 버릴까요?' : '작성 중인 글을 삭제할까요?'} onClose={closeOverlay}>
                <View className="flex-row gap-[10px]">
                    <Pressable
                        accessibilityRole="button"
                        onPress={closeOverlay}
                        className="h-[48px] flex-1 items-center justify-center rounded-full border border-outline"
                    >
                        <Text className="font-pretendard-bold text-[14px] text-ink">
                            {isEditing ? '계속 수정' : '계속 작성'}
                        </Text>
                    </Pressable>
                    <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                            closeOverlay();
                            backToFeed();
                        }}
                        className="h-[48px] flex-1 items-center justify-center rounded-full bg-like"
                    >
                        <Text className="font-pretendard-bold text-[14px] text-white">
                            {isEditing ? '버리기' : '삭제'}
                        </Text>
                    </Pressable>
                </View>
            </BottomSheet>
            {overlay === 'place' && <PlaceSearchSheet onSubmit={addPlace} onClose={closeOverlay} />}
            {overlay === 'poll' && (
                <PollEditor
                    initialPoll={poll}
                    onSubmit={setPoll}
                    onClose={closeOverlay}
                    maxOptions={server ? MAX_SERVER_POLL_OPTIONS : undefined}
                />
            )}
        </CommunityLayout>
    );
}
