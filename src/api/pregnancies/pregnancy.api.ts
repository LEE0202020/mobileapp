import { apiRequest } from '@/api/client';
import { authFetch } from '@/lib/authFetch';
import type { ApiResponseDTO } from '@/types/common/common.type';
import type {
    FetusVO,
    PregnancyCreateRequestDTO,
    PregnancyCreateResponseDTO,
    PregnancyEndRequestDTO,
    PregnancyHomeFetusesDTO,
    PregnancyUpdateRequestDTO,
    PregnancyUpdateResponseDTO,
    PregnancyVO,
} from '@/types/pregnancy/pregnancy.type';

/** 로그인한 사용자의 현재 임신 정보를 조회합니다. 등록된 임신 정보가 없으면 data 가 null 입니다. */
export const getCurrentPregnancyApi = async (): Promise<ApiResponseDTO<PregnancyVO | null>> => {
    const response = await authFetch('/pregnancies/current', { method: 'GET' });
    if (!response.ok) throw new Error('임신 정보를 불러오지 못했습니다.');
    return response.json();
};

/** 임신 정보 + 태아 정보를 한 번에 등록합니다. user_id 는 서버가 토큰에서 읽습니다. */
export const createPregnancyApi = async (
    dto: PregnancyCreateRequestDTO,
): Promise<ApiResponseDTO<PregnancyCreateResponseDTO>> => {
    const response = await authFetch('/pregnancies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
    });
    if (!response.ok) {
        // 409(이미 등록됨) 등 HTTPException 의 detail 을 그대로 보여줍니다. 422 는 detail 이 배열입니다.
        const error = await response.json().catch(() => null);
        throw new Error(typeof error?.detail === 'string' ? error.detail : '임신 정보 등록에 실패했습니다.');
    }
    return response.json();
};

/** HTTPException 의 detail 문자열을 오류 문구로 씁니다. 422 처럼 detail 이 배열이면 첫 항목의 msg 를 씁니다. */
const readErrorMessage = async (response: Response, fallback: string): Promise<string> => {
    const error = await response.json().catch(() => null);
    if (typeof error?.detail === 'string') return error.detail;
    const first = Array.isArray(error?.detail) ? error.detail[0] : null;
    if (typeof first?.msg === 'string') return first.msg.replace(/^Value error, /, '');
    return fallback;
};

/** 해당 임신의 태아 목록을 조회합니다. 별도 API 가 없어 홈 요약 API(/home)의 fetuses 를 사용합니다. (웹과 동일) */
export const getPregnancyFetusesApi = async (pregnancyId: number | string): Promise<FetusVO[]> => {
    const response = await authFetch(`/pregnancies/${encodeURIComponent(String(pregnancyId))}/home`, { method: 'GET' });
    if (!response.ok) throw new Error(await readErrorMessage(response, '태아 정보를 불러오지 못했습니다.'));
    const result: ApiResponseDTO<PregnancyHomeFetusesDTO> = await response.json();
    return result.data?.fetuses ?? [];
};

/**
 * 임신 정보 + 태아 정보를 한 번에 수정합니다. 백엔드 PUT /pregnancies/{id}.
 * 본인 임신만 수정할 수 있고, 목록에 없는 기존 태아는 삭제됩니다(기록이 있는 태아는 409).
 */
export const updatePregnancyApi = async (
    pregnancyId: number | string,
    dto: PregnancyUpdateRequestDTO,
): Promise<ApiResponseDTO<PregnancyUpdateResponseDTO>> => {
    const response = await authFetch(`/pregnancies/${encodeURIComponent(String(pregnancyId))}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto),
    });
    if (!response.ok) throw new Error(await readErrorMessage(response, '임신 정보 수정에 실패했습니다.'));
    return response.json();
};

/** 임신을 종료합니다. 종료 사유와 종료일을 보내면 바로 종료되고, 되돌릴 수 없습니다. */
export const endPregnancyApi = ({ pregnancyId, ...body }: PregnancyEndRequestDTO & { pregnancyId: number }) =>
    apiRequest<PregnancyCreateResponseDTO>(`/pregnancies/${pregnancyId}/end`, { method: 'POST', body });
