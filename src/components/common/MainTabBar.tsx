import { Feather, Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import type { Href } from 'expo-router';
import { useEffect } from 'react';
import { Alert, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getCurrentPregnancyApi } from '@/api/pregnancies/pregnancy.api';
import BottomNavigation, { type BottomNavigationItem } from '@/components/common/BottomNavigation';
import { useDefaultMother } from '@/hooks/pregnancy/useDefaultMother';
import { shouldRetry } from '@/lib/query';
import { layout } from '@/styles/tokens';

export type MainTabKey = 'home' | 'records' | 'shop' | 'symptoms' | 'community';

const PREGNANCY_PATH = /^\/pregnancies\/(\d+)(?:\/(records|symptoms)(?:\/\d+)?)?\/?$/;

/**
 * 공통 푸터를 보여줄 5개 화면(홈·진료기록·베이비샵·증상일지·커뮤니티)인지 판별합니다.
 * 상세·작성 같은 하위 화면은 null 이라 푸터가 숨겨집니다.
 */
export function getMainTab(pathname: string): { tab: MainTabKey; pregnancyId?: string } | null {
    const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
    if (path === '/pregnancies') return { tab: 'home' };
    if (path === '/shop') return { tab: 'shop' };
    if (path === '/community') return { tab: 'community' };
    const match = PREGNANCY_PATH.exec(path);
    if (!match) return null;
    const [, pregnancyId, section] = match;
    return { tab: section === 'records' ? 'records' : section === 'symptoms' ? 'symptoms' : 'home', pregnancyId };
}

/**
 * 레이아웃에 한 번만 두는 공통 푸터.
 * 화면과 함께 넘어가지 않으므로, 이동할 때는 선택된 탭 표시만 바뀝니다.
 */
export default function MainTabBar({ pathname = '', ended = false }: { pathname?: string; ended?: boolean }) {
    const insets = useSafeAreaInsets();
    const current = getMainTab(pathname);
    const pathPregnancyId = current?.pregnancyId;

    // 주소에 임신 ID 가 없는 화면(커뮤니티, 베이비샵 등)에서는 현재 임신 정보로 이동 주소를 만듭니다.
    const currentPregnancy = useQuery({
        queryKey: ['current-pregnancy'],
        queryFn: async () => (await getCurrentPregnancyApi()).data,
        enabled: pathPregnancyId === undefined,
        retry: shouldRetry,
    });
    // 내 임신 정보가 없는 보호자는 디폴트 산모의 기록으로 이동합니다.
    const { defaultPregnancyId } = useDefaultMother();
    const ownId = currentPregnancy.data?.id;
    const fallbackId = ownId ?? (currentPregnancy.data === null ? defaultPregnancyId : undefined);
    const pregnancyId = pathPregnancyId ?? (fallbackId === undefined ? undefined : String(fallbackId));

    // 임신 정보를 새로 등록한 직후에는 캐시가 비어 있을 수 있어, 아직 없으면 화면을 옮길 때 다시 확인합니다.
    const { refetch } = currentPregnancy;
    useEffect(() => {
        if (pathPregnancyId === undefined && !currentPregnancy.data && !currentPregnancy.isFetching) {
            void refetch();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname]);

    const needPregnancy = () => Alert.alert('안내', '임신 정보를 먼저 등록해 주세요.');
    const pregnancyHref = (section?: 'records' | 'symptoms'): Href | undefined =>
        pregnancyId === undefined
            ? undefined
            : ((section ? `/pregnancies/${pregnancyId}/${section}` : `/pregnancies/${pregnancyId}`) as Href);

    const items: readonly BottomNavigationItem[] = [
        {
            key: 'home',
            label: '홈',
            renderIcon: (color) => <Feather name="home" size={21} color={color} />,
            href: pregnancyHref() ?? '/pregnancies',
        },
        {
            key: 'records',
            label: '진료기록',
            renderIcon: (color) => <Ionicons name="document-text-outline" size={22} color={color} />,
            href: pregnancyHref('records'),
            onPress: pregnancyId === undefined ? needPregnancy : undefined,
        },
        {
            key: 'shop',
            label: '베이비샵',
            renderIcon: (color) => <Feather name="shopping-bag" size={21} color={color} />,
            href: '/shop',
        },
        {
            key: 'symptoms',
            label: '증상일지',
            renderIcon: (color) => <Feather name="heart" size={21} color={color} />,
            href: pregnancyHref('symptoms'),
            onPress: pregnancyId === undefined ? needPregnancy : undefined,
        },
        {
            key: 'community',
            label: '커뮤니티',
            renderIcon: (color) => <Feather name="message-square" size={21} color={color} />,
            href: '/community',
        },
    ];

    // 종료된 임신에서는 그 임신의 기록을 오가는 메뉴만 보여 줍니다. 현재 임신으로는 뒤로 가기로 돌아갑니다.
    const endedItems: readonly BottomNavigationItem[] = [
        {
            key: 'home',
            label: '임신 기록',
            renderIcon: (color) => <Ionicons name="folder-open-outline" size={21} color={color} />,
            href: pregnancyHref(),
        },
        {
            key: 'symptoms',
            label: '증상일지',
            renderIcon: (color) => <Feather name="heart" size={21} color={color} />,
            href: pregnancyHref('symptoms'),
        },
        {
            key: 'records',
            label: '검진 기록',
            renderIcon: (color) => <Ionicons name="document-text-outline" size={22} color={color} />,
            href: pregnancyHref('records'),
        },
    ];

    return (
        <View className="items-center bg-canvas">
            <View
                className="w-full bg-surface web:border-x web:border-line-strong"
                style={{ maxWidth: layout.maxWidth, paddingBottom: insets.bottom }}
            >
                <BottomNavigation items={ended ? endedItems : items} activeKey={current?.tab ?? null} />
            </View>
        </View>
    );
}
