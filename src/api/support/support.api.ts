import { apiRequest } from '@/api/client';
import type { SupportListParams, SupportPolicyDetail, SupportPolicyPage } from '@/types/support/support.type';

/** 지원 정책 목록. 비어 있는 조건은 보내지 않습니다. */
export function getSupportPolicies(params: SupportListParams, signal?: AbortSignal) {
    const { category, region, fields = [], scope, keyword, sort = 'LATEST', offset = 0, limit } = params;
    // field 는 여러 번 보내야 해서 apiRequest 의 query 대신 주소를 직접 만듭니다.
    const pairs: [string, string | undefined][] = [
        ['sort', sort],
        ['offset', String(offset)],
        ['limit', String(limit)],
        ['category', category],
        ['region', region],
        ['scope', scope],
        ['keyword', keyword],
        ...fields.map((field): [string, string] => ['field', field]),
    ];
    const query = pairs
        .flatMap(([key, value]) => (value ? [`${key}=${encodeURIComponent(value)}`] : []))
        .join('&');
    return apiRequest<SupportPolicyPage>(`/support-policies?${query}`, { signal });
}

/** 지원 정책 상세 */
export function getSupportPolicy(policyId: number, signal?: AbortSignal) {
    return apiRequest<SupportPolicyDetail>(`/support-policies/${policyId}`, { signal });
}
