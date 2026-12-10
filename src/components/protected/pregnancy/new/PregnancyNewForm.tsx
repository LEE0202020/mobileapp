import { router } from 'expo-router';
import { useEffect } from 'react';

import { createPregnancyApi, getCurrentPregnancyApi } from '@/api/pregnancies/pregnancy.api';
import { buildCreateRequest, type NewFormValues } from '@/lib/protected/pregnancy/newForm';

import PregnancyForm from './PregnancyForm';

const INITIAL_VALUES: NewFormValues = {
    weeks: '',
    days: '',
    lmp: null,
    babies: [{ id: 1, name: '', gender: -1 }],
    history: [0, 0, 0],
};

/** 임신 등록 화면 (웹 프론트의 임신 등록과 같은 항목·규칙) */
export default function PregnancyNewForm() {
    // 이미 임신 정보가 등록되어 있으면 등록 화면 대신 상세 화면으로 보냅니다.
    useEffect(() => {
        let cancelled = false;
        getCurrentPregnancyApi()
            .then((result) => {
                if (!cancelled && result.data) router.replace(`/pregnancies/${result.data.id}`);
            })
            .catch(() => {
                // 조회에 실패해도 등록은 시도할 수 있습니다. (서버가 중복 등록을 막습니다)
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const handleSubmit = async (values: NewFormValues) => {
        const built = buildCreateRequest(values);
        if ('error' in built) throw new Error(built.error);

        const result = await createPregnancyApi(built.dto);
        const pregnancyId = result.data?.pregnancy.id;
        if (pregnancyId === undefined) throw new Error('등록 결과를 확인할 수 없습니다.');
        // 등록 화면이 히스토리에 남지 않도록 replace 로 이동합니다.
        router.replace(`/pregnancies/${pregnancyId}`);
    };

    return (
        <PregnancyForm
            headerTitle="임신 등록"
            heading="우리 아이를 등록해 주세요"
            description="아기와 함께하는 소중한 여정을 시작해 보세요."
            submitLabel="등록하기"
            initialValues={INITIAL_VALUES}
            showRegistrationBaseline
            onSubmit={handleSubmit}
        />
    );
}
