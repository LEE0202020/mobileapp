import { ScrollView } from 'react-native';

import { BOARDS } from '@/constants/protected/community/feed';
import type { BoardId } from '@/types/community/community.type';

import CategoryItem from './CategoryItem';

interface CategoryListProps {
    selectedId: BoardId;
    onSelect: (id: BoardId) => void;
}

export default function CategoryList({ selectedId, onSelect }: CategoryListProps) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, flexShrink: 0 }}
            contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14 }}
        >
            {BOARDS.map((board) => (
                <CategoryItem
                    key={board.id}
                    board={board}
                    selected={board.id === selectedId}
                    // 선택된 게시판을 다시 누르면 전체 피드로 돌아갑니다.
                    onPress={() => onSelect(board.id === selectedId ? 'all' : board.id)}
                    className="min-w-[104px] justify-center"
                />
            ))}
        </ScrollView>
    );
}
