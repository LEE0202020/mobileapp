// 백엔드 지원 정책 API(/support-policies)의 응답 형식입니다.
export type SupportCategory = 'PREPARATION' | 'PREGNANCY' | 'BIRTH' | 'CHILDCARE';
export type SupportSort = 'LATEST' | 'DEADLINE';
export type SupportScope = 'ALL' | 'TITLE' | 'CONTENT' | 'AGENCY';

export interface SupportPolicyItem {
    id: number;
    title: string;
    category: SupportCategory;
    summary: string | null;
    agency: string | null;
    applyPeriodType: 'PERIOD' | 'ALWAYS' | 'UNTIL_BUDGET' | 'UNKNOWN';
    applyPeriodText: string | null;
    applyStartDate: string | null;
    applyEndDate: string | null;
    sourceUpdatedAt: string | null;
    sourceCreatedAt: string | null;
    lastSyncedAt: string;
}

export interface SupportPolicyDetail extends SupportPolicyItem {
    content: string | null;
    target: string | null;
    eligibility: string | null;
    applyMethod: string | null;
    contact: string | null;
    applyUrl: string | null;
    sourceUrl: string | null;
}

export interface SupportPolicyPage {
    total_count: number;
    total_pages: number;
    offset: number;
    limit: number;
    items: SupportPolicyItem[] | null;
}

export interface SupportListParams {
    category?: SupportCategory;
    region?: string;
    fields?: string[];
    scope?: SupportScope;
    keyword?: string;
    sort?: SupportSort;
    offset?: number;
    limit: number;
}
