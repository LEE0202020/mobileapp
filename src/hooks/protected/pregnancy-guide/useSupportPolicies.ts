import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { getSupportPolicies, getSupportPolicy } from '@/api/support/support.api';
import { shouldRetry } from '@/lib/query';
import type { SupportListParams, SupportPolicyItem } from '@/types/support/support.type';

const PAGE_SIZE = 10;
type FeedParams = Omit<SupportListParams, 'offset' | 'limit'>;

/** 가장 최근에 수정된 지원 정책 몇 건 (홈) */
export function useLatestPolicies(limit: number) {
    return useQuery({
        queryKey: ['support-policies', 'latest', limit],
        queryFn: ({ signal }) => getSupportPolicies({ sort: 'LATEST', limit }, signal),
        retry: shouldRetry,
    });
}

/** 전체보기 목록. fetchNextPage 로 다음 페이지를 이어 붙입니다. */
export function usePolicyFeed(params: FeedParams | null) {
    return useInfiniteQuery({
        queryKey: ['support-policies', 'feed', params],
        queryFn: ({ pageParam, signal }) =>
            getSupportPolicies({ ...params, offset: pageParam, limit: PAGE_SIZE }, signal),
        initialPageParam: 0,
        getNextPageParam: (last) => {
            const next = last.offset + last.limit;
            return next < last.total_count ? next : undefined;
        },
        select: (data) => {
            // 그사이 정책이 갱신되면 같은 정책이 다음 페이지에도 올 수 있습니다.
            const unique = new Map<number, SupportPolicyItem>();
            data.pages.forEach((page) => page.items?.forEach((item) => unique.set(item.id, item)));
            return { policies: [...unique.values()], totalCount: data.pages[0]?.total_count ?? 0 };
        },
        enabled: params !== null,
        retry: shouldRetry,
    });
}

/** 필터 시트의 "검색하기 N건"에 쓰는 결과 수 */
export function usePolicyCount(params: FeedParams | null, enabled: boolean) {
    return useQuery({
        queryKey: ['support-policies', 'count', params],
        queryFn: async ({ signal }) => (await getSupportPolicies({ ...params, limit: 1 }, signal)).total_count,
        enabled: enabled && params !== null,
        placeholderData: keepPreviousData,
        retry: shouldRetry,
    });
}

/** 상세. 카드를 펼치거나 상세 화면에 들어갈 때 불러옵니다. */
export function useSupportPolicy(policyId: number, enabled = true) {
    return useQuery({
        queryKey: ['support-policy', policyId],
        queryFn: ({ signal }) => getSupportPolicy(policyId, signal),
        enabled,
        retry: shouldRetry,
    });
}
