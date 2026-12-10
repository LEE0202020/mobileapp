import { Text, View } from 'react-native';

import type { Post } from '@/types/community/community.type';

import PostCard from './PostCard';

interface PostListProps {
    posts: Post[];
    emptyMessage?: string;
}

export default function PostList({ posts, emptyMessage }: PostListProps) {
    if (posts.length === 0 && emptyMessage) {
        return (
            <View className="items-center px-[16px] py-[48px]">
                <Text className="font-pretendard text-[13px] text-muted">{emptyMessage}</Text>
            </View>
        );
    }

    return (
        <View className="gap-[10px] px-[16px] py-[6px]">
            {posts.map((post) => (
                <PostCard key={post.id} post={post} />
            ))}
        </View>
    );
}
