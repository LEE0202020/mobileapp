import FilterChip from '@/components/common/FilterChip';
import { cn } from '@/lib/utils';
import type { Board } from '@/types/community/community.type';

interface CategoryItemProps {
    board: Board;
    selected: boolean;
    onPress: () => void;
    className?: string;
}

/** 게시판 데이터만 공용 필터 버튼에 연결합니다. */
export default function CategoryItem({ board, selected, onPress, className }: CategoryItemProps) {
    return (
        <FilterChip
            label={board.label}
            selected={selected}
            onPress={onPress}
            // 선택한 게시판은 메인 컬러로 채웁니다. (지도 필터의 색은 그대로 둡니다)
            className={cn(selected && 'border-brand bg-brand', className)}
        />
    );
}
