import { guideArticles } from '@/lib/protected/pregnancy-guide/guide-articles';
import type { SearchFilters } from '@/lib/protected/pregnancy-guide/policy-search';
import type { GuideArticle, GuideCategory } from '@/types/pregnancy-guide/pregnancy-guide.type';

// 상세정보의 분류(생애주기) 버튼과 안내 글 분류를 이어 줍니다.
const STAGE_ARTICLE_CATEGORY: Partial<Record<NonNullable<SearchFilters['stage']>, GuideCategory>> = {
    '임신 준비': '임신 준비', 임신: '임신 생활', 출산: '출산 준비',
};

/** 안내 글 본문에서 검색할 글. 검색 범위(제목·내용·출처)에 따라 달라집니다. */
function searchText(article: GuideArticle, scope: SearchFilters['scope']) {
    const texts = {
        제목: [article.title],
        내용: [article.summary, ...article.sections.flatMap((section) => [section.title, ...section.content])],
        출처: [article.source.name],
    };
    return (scope === '전체' ? Object.values(texts).flat() : texts[scope]).join(' ').toLocaleLowerCase();
}

/**
 * 조건에 맞는 안내 글(임신 준비·임신 생활·출산 준비). "지원 혜택"은 지원 정책 목록으로 보여 주므로 뺍니다.
 * 안내 글에는 지역·지원 분야가 없어, 그 조건을 고르면 보여 주지 않습니다.
 */
export function filterArticles(filters: SearchFilters, keyword: string): GuideArticle[] {
    if (filters.interests.length > 0 || (filters.sido && filters.sigungu)) return [];
    const category = filters.stage ? STAGE_ARTICLE_CATEGORY[filters.stage] : undefined;
    if (filters.stage && !category) return [];
    const word = keyword.trim().toLocaleLowerCase();
    return guideArticles.filter((article) =>
        article.category !== '지원 혜택'
        && (!category || article.category === category)
        && (!word || searchText(article, filters.scope).includes(word)));
}
