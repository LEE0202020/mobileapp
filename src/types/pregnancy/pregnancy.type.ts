// 백엔드 fetus_schema.py, pregnancy_schema.py 와 맞춘 타입입니다. (웹 프론트와 동일)
export type FetusGender = 'MALE' | 'FEMALE' | 'UNKNOWN';

export interface FetusCreateRequestDTO {
    fetus_name: string;
    fetus_gender: FetusGender;
}

export interface PregnancyCreateRequestDTO {
    baseline?: { height_cm?: number; prepregnancy_weight_kg?: number };
    pregnancy_previous_birth: number;
    pregnancy_gestational_weeks: number | null;
    pregnancy_gestational_days: number | null;
    // 임신 주수 기준일 (ISO 문자열)
    pregnancy_gestational_reference: string;
    pregnancy_due_date: string | null;
    pregnancy_premature_birth: number;
    pregnancy_miscarriage: number;
    fetuses: FetusCreateRequestDTO[];
}

export interface FetusVO {
    id: number;
    fetus_name: string;
    fetus_gender: FetusGender;
    pregnancy_id: number;
}

export interface PregnancyVO {
    id: number;
    pregnancy_previous_birth: number;
    pregnancy_gestational_weeks: number | null;
    pregnancy_gestational_days: number | null;
    pregnancy_created_at: string;
    pregnancy_weeks_updated_at: string | null;
    pregnancy_gestational_reference: string;
    pregnancy_due_date: string | null;
    pregnancy_status: string;
    pregnancy_ended_on: string | null;
    // 종료된 임신의 종료 종류. 임신 중에는 null 입니다.
    pregnancy_end_outcome: PregnancyEndOutcome | null;
    pregnancy_premature_birth: number;
    pregnancy_miscarriage: number;
    user_id: number;
}

export interface PregnancyCreateResponseDTO {
    pregnancy: PregnancyVO;
    fetuses: FetusVO[];
}

// 수정 요청: 이미 등록된 태아는 id 를 함께 보내고, 새로 추가한 태아는 id 없이 보냅니다.
export interface FetusUpdateRequestDTO extends FetusCreateRequestDTO {
    id?: number;
}

// 백엔드 PregnancyUpdateDTO 와 맞춘 타입입니다. 임신 상태(pregnancy_status)는 보내지 않습니다.
export interface PregnancyUpdateRequestDTO extends Omit<PregnancyCreateRequestDTO, 'fetuses'> {
    fetuses: FetusUpdateRequestDTO[];
}

// 임신 종료 종류: 조산 / 유산 / 만삭 (산모가 직접 선택)
export type PregnancyEndOutcome = 'PREMATUREBIRTH' | 'ABORTION' | 'FULLTERM';

// 임신 종료 요청. 백엔드 POST /pregnancies/{id}/end. 보내는 즉시 임신이 종료됩니다.
export interface PregnancyEndRequestDTO {
    outcome: PregnancyEndOutcome;
    ended_on: string; // YYYY-MM-DD
}

export type PregnancyUpdateResponseDTO = PregnancyCreateResponseDTO;

// 백엔드 GET /pregnancies/{id}/home 응답 중 수정 화면에서 쓰는 항목입니다.
export interface PregnancyHomeFetusesDTO {
    pregnancy_id: number;
    fetuses: FetusVO[];
}
