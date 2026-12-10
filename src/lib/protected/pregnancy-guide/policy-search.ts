import type { SupportCategory, SupportListParams, SupportScope } from '@/types/support/support.type';

export const LIFE_STAGES = ['결혼', '임신 준비', '임신', '출산', '육아'] as const;
export const INTERESTS = ['주거지원', '건강지원', '생활지원', '교육지원', '돌봄지원', '여가지원'] as const;
export const KEYWORD_SCOPES = ['전체', '제목', '내용', '출처'] as const;

export type LifeStage = (typeof LIFE_STAGES)[number];
export type Interest = (typeof INTERESTS)[number];
export type KeywordScope = (typeof KEYWORD_SCOPES)[number];

export interface SearchFilters {
    stage: LifeStage | null;
    interests: Interest[];
    sido: string;
    sigungu: string;
    scope: KeywordScope;
}

export const EMPTY_FILTERS: SearchFilters = { stage: null, interests: [], sido: '', sigungu: '', scope: '전체' };

// 화면의 선택값을 정부 데이터의 분류로 바꿉니다. "결혼"에 해당하는 분류는 없습니다.
const STAGE_CATEGORY: Partial<Record<LifeStage, SupportCategory>> = {
    '임신 준비': 'PREPARATION', 임신: 'PREGNANCY', 출산: 'BIRTH', 육아: 'CHILDCARE',
};
const INTEREST_FIELD: Record<Interest, string> = {
    주거지원: '주거·자립', 건강지원: '보건·의료', 생활지원: '생활안정', 교육지원: '보육·교육', 돌봄지원: '보호·돌봄', 여가지원: '문화·환경',
};
const SCOPE: Record<KeywordScope, SupportScope> = { 전체: 'ALL', 제목: 'TITLE', 내용: 'CONTENT', 출처: 'AGENCY' };

/** 검색 조건을 API 조건으로 바꿉니다. 선택한 생애주기에 해당하는 분류가 없으면 null 입니다. */
export function toPolicyParams({ stage, interests, sido, sigungu, scope }: SearchFilters, keyword: string) {
    const category = stage ? STAGE_CATEGORY[stage] : undefined;
    if (stage && !category) return null;
    // 지역은 시·도와 시·군·구를 모두 골라야 적용됩니다. '전체'는 시·도 전체입니다.
    const region = sido && sigungu ? (sigungu === '전체' ? sido : `${sido} ${sigungu}`) : undefined;
    return {
        category,
        region,
        fields: interests.map((item) => INTEREST_FIELD[item]),
        scope: SCOPE[scope],
        keyword: keyword.trim().slice(0, 50),
    } satisfies Partial<SupportListParams>;
}
