import { apiRequest } from '@/api/client';
import type {
    SymptomDetailResponseDTO,
    SymptomListResponseDTO,
    SymptomRecordResponseDTO,
    SymptomSummaryResponseDTO,
    SymptomTodayResponseDTO,
    SymptomTodaySaveDTO,
    SymptomType,
} from '@/types/symptom/symptom.type';

// 증상 기록은 임신 정보(pregnancy_id)에 속합니다. 로그인 토큰은 apiRequest 가 붙입니다.
const basePath = (pregnancyId: string) => `/pregnancies/${encodeURIComponent(pregnancyId)}`;

/** 증상 목록 한 페이지. periodDays 가 null 이면 전체 기간입니다. */
export function getSymptomListApi(
    pregnancyId: string,
    params: { periodDays: number | null; symptoms: SymptomType[]; offset: number; limit: number },
    signal?: AbortSignal,
) {
    // symptoms 는 같은 이름을 여러 번 보내야 해서 쿼리 문자열을 직접 만듭니다.
    const query = [
        `offset=${params.offset}`,
        `limit=${params.limit}`,
        ...(params.periodDays === null ? [] : [`period_days=${params.periodDays}`]),
        ...params.symptoms.map((symptom) => `symptoms=${symptom}`),
    ].join('&');
    return apiRequest<SymptomListResponseDTO>(`${basePath(pregnancyId)}/symptoms?${query}`, { signal });
}

/** 월 증상 요약. 연·월을 주지 않으면 이번 달입니다. */
export const getSymptomSummaryApi = (
    pregnancyId: string,
    signal?: AbortSignal,
    yearMonth?: { year: number; month: number },
) => apiRequest<SymptomSummaryResponseDTO>(`${basePath(pregnancyId)}/symptoms/summary`, { query: yearMonth, signal });

/** 오늘의 기록 + 최근 증상 기록 */
export const getSymptomTodayApi = (pregnancyId: string, signal?: AbortSignal) =>
    apiRequest<SymptomTodayResponseDTO>(`${basePath(pregnancyId)}/symptoms/today`, { signal });

/**
 * 증상 기록 저장: 오늘 기록이 있으면 수정, 없으면 등록합니다. (웹과 같은 API)
 * dto.record_date 가 지난 날짜면 그날의 기존 기록을 수정합니다.
 */
export const saveSymptomTodayApi = (pregnancyId: string, dto: SymptomTodaySaveDTO) =>
    apiRequest<SymptomRecordResponseDTO>(`${basePath(pregnancyId)}/symptoms/today`, {
        method: 'PUT',
        body: dto,
    });

/** 증상 기록 상세 */
export const getSymptomDetailApi = (pregnancyId: string, recordId: string, signal?: AbortSignal) =>
    apiRequest<SymptomDetailResponseDTO>(
        `${basePath(pregnancyId)}/symptoms/${encodeURIComponent(recordId)}`,
        { signal },
    );

/** 증상 기록 삭제 */
export const deleteSymptomRecordApi = (pregnancyId: string, recordId: string) =>
    apiRequest<null>(`${basePath(pregnancyId)}/symptoms/${encodeURIComponent(recordId)}`, {
        method: 'DELETE',
    });

/** 상세 화면의 "임신 N주 N일" 계산에 필요한 값만 조회합니다. */
export const getPregnancyGestationApi = (pregnancyId: string, signal?: AbortSignal) =>
    apiRequest<{ as_of_date: string; gestational_weeks: number; gestational_days: number }>(
        `${basePath(pregnancyId)}/home`,
        { signal },
    );
