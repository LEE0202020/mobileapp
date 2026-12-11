import type { FetusVO } from './pregnancy.type';

export interface PregnancyHomeSchedule {
    id: number;
    source: 'calendar' | 'reservation';
    title: string;
    scheduled_at: string;
    place: string | null;
    gestational_weeks: number;
}

/** GET /pregnancies/{id}/home */
export interface PregnancyHomeDTO {
    pregnancy_id: number;
    pregnancy_status: string;
    as_of_date: string;
    gestational_weeks: number;
    gestational_days: number;
    due_date: string;
    /** 종료된 임신의 종료일(YYYY-MM-DD) */
    ended_on?: string | null;
    /** 종료된 임신의 마지막 일정 날짜(YYYY-MM-DD) */
    last_schedule_date?: string | null;
    fetuses: FetusVO[];
    counts: {
        symptom_records: number;
        prenatal_records: number;
        photos: number | null;
        month_schedules: number;
    };
    upcoming_schedules: PregnancyHomeSchedule[];
}
