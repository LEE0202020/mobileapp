import type { SupportCategory, SupportPolicyItem } from '@/types/support/support.type';

/** 분류 태그의 글자와 색 */
export const CATEGORY_TAG: Record<SupportCategory, { label: string; bg: string; color: string }> = {
    PREGNANCY: { label: '임신', bg: '#E6EEFD', color: '#3E6FD8' },
    BIRTH: { label: '출산', bg: '#FFF0E6', color: '#E07A3C' },
    PREPARATION: { label: '임신 준비', bg: '#E1F9F1', color: '#12A57F' },
    CHILDCARE: { label: '육아', bg: '#F0ECFD', color: '#7359D9' },
};

const DAY_MS = 86_400_000;
const DEADLINE_SOON_DAYS = 7;
const NEW_DAYS = 30;

/** 한국 시간의 오늘 날짜 (YYYY-MM-DD) */
function today(): string {
    return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** 마감이 7일 이내면 "D-3" 같은 표시를, 아니면 null 을 돌려줍니다. */
export function deadlineBadge(endDate: string | null): string | null {
    if (!endDate) return null;
    const days = Math.round((Date.parse(endDate) - Date.parse(today())) / DAY_MS);
    if (days < 0 || days > DEADLINE_SOON_DAYS) return null;
    return days === 0 ? 'D-DAY' : `D-${days}`;
}

/** 원본에 등록된 지 30일 이내면 신규 정책입니다. */
export function isNewPolicy(createdAt: string | null): boolean {
    return createdAt !== null && Date.now() - Date.parse(createdAt) <= NEW_DAYS * DAY_MS;
}

/** 신청 기간은 원문을 우선 보여 줍니다. */
export function periodText(policy: SupportPolicyItem): string {
    if (policy.applyPeriodText) return policy.applyPeriodText;
    if (policy.applyStartDate && policy.applyEndDate) return `${policy.applyStartDate} ~ ${policy.applyEndDate}`;
    return '공식 안내에서 확인';
}
