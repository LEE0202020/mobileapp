import type { PregnancyEndOutcome } from '@/types/pregnancy/pregnancy.type';

/** 마이페이지(GET /users/me/dashboard) 응답 */
export interface PregnancySummary {
    id: number;
    names: string[];
    active: boolean;
    status: string;
    /** 임신 중인 경우의 임신 일수 */
    days: number | null;
    due_date: string | null;
    created_at: string;
    ended_on: string | null;
    /** 종료 사유. 진행 중이거나 사유를 입력받기 전에 종료된 임신은 없습니다. */
    end_outcome?: PregnancyEndOutcome | null;
    reference_date: string;
}

export interface MyDashboard {
    user_profile_image_url: string | null;
    profile: {
        user_name: string;
        user_nickname: string;
        user_email: string;
        user_phone: string;
        user_birth: string;
        user_provider: string;
        user_created_at: string;
        user_code: string;
    };
    pregnancies: PregnancySummary[];
    guardians: {
        id: number;
        name: string;
        names: string[];
        approved: boolean;
        approved_at: string | null;
    }[];
    linked: { id: number; name: string; approved_at: string | null; pregnancy: PregnancySummary }[];
}

/** GET /pregnancies/care-context */
export interface CareRequest {
    id: number;
    pregnancy_id: number;
    doctor_id: number;
    doctor_name: string;
    doctor_hospital: string;
    /** PENDING | APPROVED | REJECTED | CANCELLED | REVOKED */
    status: string;
    doctor_available: boolean;
    requested_at: string;
    approved_at: string | null;
}

export interface CareContext {
    pregnancies: { id: number; baby_names: string[]; due_date: string | null }[];
    requests: CareRequest[];
}

/** GET /pregnancies/doctors */
export interface CareHospital {
    id: number;
    hospital_name: string;
    hospital_address: string;
}

export interface DoctorSearchItem {
    id: number;
    doctor_name: string;
    doctor_hospital: string;
}

export interface ProfileEditPayload {
    user_nickname: string;
    user_phone: string;
}
