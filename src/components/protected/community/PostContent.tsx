import { Text, View, type ViewStyle } from 'react-native';

import type { Post, PostBlock, PostMedia } from '@/types/community/community.type';

import PostMediaView from './PostMediaView';
import PostPlaceLink from './PostPlaceLink';

/** 블록 정보가 없는 글은 첨부 파일 다음에 본문을 보여줍니다. */
const fallbackBlocks = (post: Post): PostBlock[] => [
    ...post.media.map((media): PostBlock => ({ id: media.id, type: 'media', media })),
    { id: `${post.id}-body`, type: 'text', text: post.body },
];

/** 웹에서 정한 사진 크기와 정렬 */
const mediaStyle = ({ size, align }: PostMedia): ViewStyle | undefined =>
    size
        ? {
              width: `${size}%`,
              alignSelf: align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center',
          }
        : undefined;

/** 상세 화면의 본문. 작성한 순서대로 글과 사진·동영상·장소를 보여줍니다. */
export default function PostContent({ post }: { post: Post }) {
    return (
        <View className="gap-[14px] px-[16px]">
            {(post.blocks ?? fallbackBlocks(post)).map((block) =>
                block.type === 'place' ? (
                    <PostPlaceLink key={block.id} place={block.place} />
                ) : block.type === 'media' ? (
                    <View key={block.id} style={mediaStyle(block.media)}>
                        <PostMediaView media={block.media} />
                    </View>
                ) : (
                    <Text key={block.id} className="font-pretendard text-[15px] leading-[22px] text-body">
                        {block.text}
                    </Text>
                ),
            )}
        </View>
    );
}
