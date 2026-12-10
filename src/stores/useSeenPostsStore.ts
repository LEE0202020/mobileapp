import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** 기억해 둘 인기글 id 수 */
const MAX_POPULAR_IDS = 200;

interface SeenPostsState {
    /** 최신글 탭에서 확인한 가장 새 글의 id */
    latestId: number;
    /** 인기글 탭에서 확인한 글 id */
    popularIds: string[];
    /** 저장한 값을 불러왔는지. 불러오기 전에는 새 글 표시를 하지 않습니다. */
    loaded: boolean;
    seeLatest: (id: number) => void;
    seePopular: (ids: string[]) => void;
}

/** 새 글 표시(빨간 점)를 위해 사용자가 어디까지 확인했는지 기기에 저장합니다. */
export const useSeenPostsStore = create<SeenPostsState>()(
    persist(
        (set) => ({
            latestId: 0,
            popularIds: [],
            loaded: false,
            seeLatest: (id) => set((state) => ({ latestId: Math.max(state.latestId, id) })),
            seePopular: (ids) =>
                set((state) => ({
                    popularIds: [...new Set([...ids, ...state.popularIds])].slice(0, MAX_POPULAR_IDS),
                })),
        }),
        {
            name: 'community-seen-posts',
            storage: createJSONStorage(() => AsyncStorage),
            partialize: ({ latestId, popularIds }) => ({ latestId, popularIds }),
            onRehydrateStorage: () => () => useSeenPostsStore.setState({ loaded: true }),
        },
    ),
);
