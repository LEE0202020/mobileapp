import { Feather } from '@expo/vector-icons';
import { useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
    type ScrollViewInstance,
    type TextInputProps,
} from 'react-native';

import PullToRefresh from '@/components/common/PullToRefresh';
import { moveBlock, type MoveDirection, type TextCursor } from '@/lib/protected/community/blocks';
import { cn } from '@/lib/utils';
import { colors } from '@/styles/tokens';
import type { PostBlock, PostPlace } from '@/types/community/community.type';

import PostMediaView from './PostMediaView';
import PostPlaceMap from './PostPlaceMap';

/** 입력한 내용만큼 높이가 늘어나는 글 칸 */
function GrowingTextInput(props: TextInputProps) {
    const ref = useRef<ComponentRef<typeof TextInput>>(null);

    const [width, setWidth] = useState(0);

    // 네이티브는 여러 줄 입력칸이 스스로 늘어나지만, 웹은 높이를 직접 맞춰야 합니다.
    // 내용이나 너비가 바뀔 때만 다시 계산합니다.
    useLayoutEffect(() => {
        if (Platform.OS !== 'web' || !ref.current) return;
        const element = ref.current as unknown as HTMLTextAreaElement;
        const { flexGrow } = element.style;
        element.style.flexGrow = '0';
        element.style.height = '0px';
        element.style.height = `${element.scrollHeight}px`;
        element.style.flexGrow = flexGrow;
    }, [props.value, width]);

    return (
        <TextInput
            ref={ref}
            multiline
            scrollEnabled={false}
            onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
            {...props}
        />
    );
}

function MediaButton({
    icon,
    label,
    disabled,
    onPress,
}: {
    icon: 'arrow-up' | 'arrow-down' | 'x';
    label: string;
    disabled?: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled }}
            disabled={disabled}
            hitSlop={4}
            onPress={onPress}
            className={cn(
                'h-[32px] w-[32px] items-center justify-center rounded-full bg-black/60 active:opacity-70',
                disabled && 'opacity-40',
            )}
        >
            <Feather name={icon} size={17} color="#FFFFFF" />
        </Pressable>
    );
}

/** 본문에 넣은 장소의 미리보기 */
function PlacePreview({ place, children }: { place: PostPlace; children: ReactNode }) {
    return (
        <View className="overflow-hidden rounded-[13px] border border-outline">
            {place.latitude != null && place.longitude != null && (
                // 지도(WebView)가 스크롤을 가로채지 않게 합니다.
                <View pointerEvents="none">
                    <PostPlaceMap name={place.name} latitude={place.latitude} longitude={place.longitude} />
                </View>
            )}
            <View className="flex-row items-center gap-[8px] px-[12px] py-[10px]">
                <View className="flex-1">
                    <Text numberOfLines={1} className="font-pretendard-bold text-[13px] text-body">
                        📍 {place.name}
                    </Text>
                    {place.address ? (
                        <Text numberOfLines={1} className="mt-[2px] font-pretendard text-[12px] text-muted">
                            {place.address}
                        </Text>
                    ) : null}
                </View>
                {children}
            </View>
        </View>
    );
}

interface BlockEditorProps {
    /** 본문 위에 두는 내용. 본문과 함께 스크롤되어 글이 길어지면 위로 올라갑니다. */
    header?: ReactNode;
    blocks: PostBlock[];
    onChangeText: (id: string, text: string) => void;
    onCursorChange: (cursor: TextCursor) => void;
    onFocusText: (id: string, length: number) => void;
    /** 본문 글 칸에서 포커스가 빠졌을 때 */
    onBlurText?: () => void;
    onMoveBlock: (id: string, direction: MoveDirection) => void;
    onRemoveBlock: (id: string) => void;
}

/** 글과 사진·동영상·장소를 원하는 순서로 배치하는 본문 편집기 */
export default function BlockEditor({
    header,
    blocks,
    onChangeText,
    onCursorChange,
    onFocusText,
    onBlurText,
    onMoveBlock,
    onRemoveBlock,
}: BlockEditorProps) {
    const attached = blocks.flatMap((block) => (block.type === 'media' ? [block.media] : []));
    const placeIds = blocks.flatMap((block) => (block.type === 'place' ? [block.id] : []));
    const hasInserted = blocks.some((block) => block.type !== 'text');

    /** 사진·동영상·장소의 이동·삭제 버튼 */
    const controls = (id: string, name: string) => (
        <>
            <MediaButton
                icon="arrow-up"
                label={`${name} 위로 이동`}
                disabled={moveBlock(blocks, id, 'up') === blocks}
                onPress={() => onMoveBlock(id, 'up')}
            />
            <MediaButton
                icon="arrow-down"
                label={`${name} 아래로 이동`}
                disabled={moveBlock(blocks, id, 'down') === blocks}
                onPress={() => onMoveBlock(id, 'down')}
            />
            <MediaButton icon="x" label={`${name} 삭제`} onPress={() => onRemoveBlock(id)} />
        </>
    );
    const cover = attached.find((media) => media.type === 'image');
    const scrollRef = useRef<ScrollViewInstance>(null);
    const contentHeight = useRef(0);
    /** 본문 맨 끝에서 입력하는 중인지 */
    const typingAtEnd = useRef(false);

    return (
        <ScrollView
            ref={scrollRef}
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            refreshControl={<PullToRefresh />}
            contentContainerStyle={{ flexGrow: 1 }}
            // 맨 끝에서 줄이 늘어나면 따라 내려가, 입력하는 줄이 키보드에 가리지 않게 합니다.
            onContentSizeChange={(_, height) => {
                const grew = height > contentHeight.current;
                contentHeight.current = height;
                if (grew && typingAtEnd.current) scrollRef.current?.scrollToEnd({ animated: true });
            }}
        >
            {header}
            <View className="grow gap-[8px] px-[16px] pb-[12px] pt-[13px]">
                {blocks.map((block, index) => {
                    if (block.type === 'text') {
                        const isLast = index === blocks.length - 1;
                        return (
                            <GrowingTextInput
                                key={block.id}
                                value={block.text}
                                onChangeText={(text) => onChangeText(block.id, text)}
                                onFocus={() => onFocusText(block.id, block.text.length)}
                                onBlur={() => {
                                    typingAtEnd.current = false;
                                    onBlurText?.();
                                }}
                                onSelectionChange={(event) => {
                                    const { selection } = event.nativeEvent;
                                    typingAtEnd.current = isLast && selection.end >= block.text.length;
                                    onCursorChange({ id: block.id, ...selection });
                                }}
                                textAlignVertical="top"
                                accessibilityLabel="본문"
                                placeholder={
                                    !hasInserted
                                        ? '경험이나 궁금한 점을 자유롭게 적어주세요.'
                                        : isLast
                                          ? '이어서 적어주세요.'
                                          : ''
                                }
                                placeholderTextColor={colors.placeholder}
                                // 마지막 칸은 남은 공간을 채워, 빈 곳을 눌러도 입력할 수 있게 합니다.
                                style={isLast ? { flexGrow: 1 } : undefined}
                                className="min-h-[34px] resize-none overflow-hidden py-[6px] font-pretendard text-[15px] leading-[22px] text-ink outline-none"
                            />
                        );
                    }

                    if (block.type === 'place') {
                        return (
                            <PlacePreview key={block.id} place={block.place}>
                                {controls(block.id, `장소 ${placeIds.indexOf(block.id) + 1}`)}
                            </PlacePreview>
                        );
                    }

                    const { media } = block;
                    // 사진과 동영상은 종류별로 번호를 매깁니다.
                    const sameType = attached.filter((item) => item.type === media.type);
                    const name = `${media.type === 'video' ? '동영상' : '사진'} ${sameType.indexOf(media) + 1}`;
                    return (
                        <PostMediaView key={block.id} media={media}>
                            <View className="absolute right-[8px] top-[8px] flex-row gap-[8px]">
                                {controls(block.id, name)}
                            </View>
                            {media === cover && (
                                <View className="absolute left-[8px] top-[8px] h-[22px] justify-center rounded-[5px] bg-black/60 px-[7px]">
                                    <Text className="font-pretendard-bold text-[11px] text-white">대표</Text>
                                </View>
                            )}
                        </PostMediaView>
                    );
                })}
            </View>
        </ScrollView>
    );
}
