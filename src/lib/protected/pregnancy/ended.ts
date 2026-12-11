import type { Href } from 'expo-router';

import type { PregnancyEndOutcome } from '@/types/pregnancy/pregnancy.type';

export const ENDED_PREGNANCIES_HREF = '/pregnancies/ended' as Href;

export const END_OUTCOME_LABELS: Record<PregnancyEndOutcome, string> = {
    FULLTERM: '만삭 출산',
    PREMATUREBIRTH: '조산',
    ABORTION: '유산',
};
