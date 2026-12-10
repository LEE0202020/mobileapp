import type {
    FetusGender,
    FetusVO,
    PregnancyCreateRequestDTO,
    PregnancyUpdateRequestDTO,
    PregnancyVO,
} from '@/types/pregnancy/pregnancy.type';

export type GenderIndex = -1 | 0 | 1 | 2;

export interface BabyForm {
    id: number;
    name: string;
    gender: GenderIndex;
}

export const GENDERS = ['남아', '여아', '아직 몰라요'] as const;
// GENDERS 순서(남아, 여아, 아직 몰라요)와 맞춘 서버 값. 선택하지 않으면 UNKNOWN 으로 보냅니다.
export const GENDER_VALUES: FetusGender[] = ['MALE', 'FEMALE', 'UNKNOWN'];
export const ORDINALS = ['첫째', '둘째', '셋째', '넷째', '다섯째'] as const;
export const MAX_BABIES = 5;

export const HISTORY_META = [
    { label: '유산 경험 횟수', description: '자연·인공 유산 포함' },
    { label: '이전 출산 횟수', description: '출산 경험 횟수' },
    { label: '조산 경험 횟수', description: '임신 37주 미만 출산' },
] as const;
// 임신 주수는 42주까지만 입력할 수 있습니다. (43주 이상은 등록 불가)
export const MAX_GESTATIONAL_WEEKS = 42;

export const REGISTRATION_BASELINE_FIELDS = [
    { key: 'height_cm', label: '키 (cm)', max: 300 },
    { key: 'prepregnancy_weight_kg', label: '임신 전 체중 (kg)', max: 500 },
] as const;

type RegistrationBaselineKey = (typeof REGISTRATION_BASELINE_FIELDS)[number]['key'];

/** 이전 임신·출산 이력: [유산, 출산, 조산] (웹 프론트와 같은 순서) */
export type History = [miscarriage: number, births: number, premature: number];

/**
 * 이력 값을 바꿉니다. 조산도 출산이므로 조산이 늘거나 줄면 출산도 같이 늘거나 줄고,
 * 출산은 조산 횟수보다 적어질 수 없습니다.
 */
export const changeHistoryValue = (history: History, index: 0 | 1 | 2, delta: number): History => {
    const next: History = [...history];
    next[index] = Math.max(0, next[index] + delta);
    if (index === 2) next[1] = Math.max(0, next[1] + (next[2] - history[2]));
    if (index === 1) next[1] = Math.max(next[1], next[2]);
    return next;
};

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const DAY_MS = 86_400_000;

/** 마지막 생리 시작일부터 오늘까지 경과한 일수를 임신 주·일로 계산합니다. */
export const getLmpGestation = (lmp: Date): { weeks: number; days: number } => {
    const elapsed = Math.max(0, Math.round((startOfDay(new Date()).getTime() - startOfDay(lmp).getTime()) / DAY_MS));
    return { weeks: Math.floor(elapsed / 7), days: elapsed % 7 };
};

const pad2 = (n: number) => String(n).padStart(2, '0');
export const formatDate = (d: Date) => `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`;

export interface NewFormValues {
    weeks: string;
    days: string;
    lmp: Date | null;
    babies: BabyForm[];
    history: History;
    baseline?: Partial<Record<RegistrationBaselineKey, string>>;
}

type Validated = { lmp: Date; weekCount: number | null; dayCount: number };

/**
 * 등록·수정이 함께 쓰는 입력값 검증. 문제가 있으면 안내 문구를 돌려줍니다.
 * action 은 오류 문구에 쓰는 동작 이름입니다. 웹 프론트와 같이 수정할 때도 마지막 생리 시작일 기준 43주 이상을 항상 막습니다.
 */
const validateForm = (
    values: NewFormValues,
    action: '등록' | '수정',
): Validated | { error: string } => {
    const { weeks, days, lmp, babies } = values;

    if (!lmp) return { error: '마지막 생리 시작일을 선택해 주세요.' };
    // 주수는 선택 입력입니다. 비워 두면 서버에는 null 로 보내고 마지막 생리 시작일 기준으로 계산합니다.
    const weekCount = weeks ? Number(weeks) : null;
    const dayCount = days ? Number(days) : 0;
    if (weekCount !== null && (weekCount < 0 || weekCount > MAX_GESTATIONAL_WEEKS)) {
        return { error: `임신 주수가 43주 이상이면 ${action}할 수 없어요. 0~42주 사이로 입력해 주세요.` };
    }
    if (getLmpGestation(lmp).weeks > MAX_GESTATIONAL_WEEKS) {
        return { error: `마지막 생리 시작일 기준 임신 주수가 43주 이상이라 ${action}할 수 없어요. 날짜를 다시 확인해 주세요.` };
    }
    if (dayCount > 6) return { error: '일수는 0~6일 사이로 입력해 주세요.' };
    if (weekCount === null && days) return { error: '일수를 입력할 때는 주수도 입력해 주세요.' };
    if (babies.length === 0 || babies.some((baby) => !baby.name.trim())) {
        return { error: '모든 태아의 태명을 입력해 주세요.' };
    }
    return { lmp, weekCount, dayCount };
};

const toFetusGender = (gender: GenderIndex): FetusGender => (gender === -1 ? 'UNKNOWN' : GENDER_VALUES[gender]);

/** 입력값을 검증하고 등록 요청으로 바꿉니다. 문제가 있으면 안내 문구를 돌려줍니다. */
export const buildCreateRequest = (
    values: NewFormValues,
): { dto: PregnancyCreateRequestDTO } | { error: string } => {
    const checked = validateForm(values, '등록');
    if ('error' in checked) return checked;
    const { lmp, weekCount, dayCount } = checked;
    const { babies, history } = values;
    const baseline: NonNullable<PregnancyCreateRequestDTO['baseline']> = {};
    for (const { key, label, max } of REGISTRATION_BASELINE_FIELDS) {
        const input = values.baseline?.[key]?.trim();
        if (!input) continue;
        const value = Number(input.replace(',', '.'));
        if (!Number.isFinite(value) || value < 1 || value > max) {
            return { error: `${label}는 1~${max} 사이로 입력해 주세요.` };
        }
        baseline[key] = value;
    }

    return {
        dto: {
            pregnancy_gestational_weeks: weekCount,
            pregnancy_gestational_days: weekCount === null ? null : dayCount,
            // 마지막 생리 시작일이 임신 주수 기준일입니다.
            pregnancy_gestational_reference: lmp.toISOString(),
            pregnancy_due_date: null,
            pregnancy_miscarriage: history[0],
            pregnancy_previous_birth: history[1],
            pregnancy_premature_birth: history[2],
            baseline,
            fetuses: babies.map((baby) => ({
                fetus_name: baby.name.trim(),
                fetus_gender: toFetusGender(baby.gender),
            })),
        },
    };
};

/** 서버의 태아 정보를 입력 폼 형태로 바꿉니다. 새로 추가하는 태아 id 와 겹치지 않도록 서버 id 를 그대로 씁니다. */
export const toBabyForm = (fetus: FetusVO): BabyForm => ({
    id: fetus.id,
    name: fetus.fetus_name,
    gender: Math.max(-1, GENDER_VALUES.indexOf(fetus.fetus_gender)) as GenderIndex,
});

/** 서버에 저장된 임신 정보를 수정 폼의 초기값으로 바꿉니다. 주·일 입력란은 저장된 값 그대로 채웁니다. */
export const toFormValues = (pregnancy: PregnancyVO, fetuses: FetusVO[]): NewFormValues => {
    const lmp = new Date(pregnancy.pregnancy_gestational_reference);
    return {
        weeks: pregnancy.pregnancy_gestational_weeks === null ? '' : String(pregnancy.pregnancy_gestational_weeks),
        days: pregnancy.pregnancy_gestational_days === null ? '' : String(pregnancy.pregnancy_gestational_days),
        lmp: Number.isNaN(lmp.getTime()) ? null : lmp,
        babies: fetuses.map(toBabyForm),
        history: [
            pregnancy.pregnancy_miscarriage,
            pregnancy.pregnancy_previous_birth,
            pregnancy.pregnancy_premature_birth,
        ],
    };
};

/**
 * 입력값을 검증하고 수정 요청(PUT /pregnancies/{id})으로 바꿉니다.
 * 이미 등록된 태아만 id 를 보내 서버가 수정 대상으로 인식하게 하고, 목록에서 빠진 기존 태아는 서버가 삭제합니다.
 */
export const buildUpdateRequest = (
    values: NewFormValues,
    pregnancy: PregnancyVO,
    existingFetusIds: ReadonlySet<number>,
): { dto: PregnancyUpdateRequestDTO } | { error: string } => {
    const checked = validateForm(values, '수정');
    if ('error' in checked) return checked;
    const { lmp, weekCount, dayCount } = checked;
    const { babies, history } = values;

    return {
        dto: {
            // 주·일 입력란의 값이 있으면 그대로 저장(우선)되고, 비워 두면 서버가 마지막 생리 시작일로 자동 계산합니다.
            pregnancy_gestational_weeks: weekCount,
            pregnancy_gestational_days: weekCount === null ? null : dayCount,
            pregnancy_gestational_reference: lmp.toISOString(),
            pregnancy_due_date: pregnancy.pregnancy_due_date,
            pregnancy_miscarriage: history[0],
            pregnancy_previous_birth: history[1],
            pregnancy_premature_birth: history[2],
            fetuses: babies.map((baby) => ({
                ...(existingFetusIds.has(baby.id) ? { id: baby.id } : {}),
                fetus_name: baby.name.trim(),
                fetus_gender: toFetusGender(baby.gender),
            })),
        },
    };
};
