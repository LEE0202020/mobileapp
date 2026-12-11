import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';

import { getSymptomTodayApi, saveSymptomTodayApi } from '@/api/symptoms/symptom.api';
import { useGuardianView } from '@/hooks/pregnancy/useGuardianView';
import { symptomDetailHref, symptomListHref } from '@/lib/protected/symptom/symptom';
import { shouldRetry } from '@/lib/query';
import type { SymptomTodayResponseDTO } from '@/types/symptom/symptom.type';

import RecentRecords from './RecentRecords';
import SymptomRecordForm from './SymptomRecordForm';
import { SymptomStatus } from './SymptomScreenFrame';

/** 오늘의 증상 기록 화면: 오늘 기록과 최근 기록을 불러온 뒤 작성 폼을 보여 줍니다. */
export default function SymptomTodayScreen() {
    const { pregnancyId } = useLocalSearchParams<{ pregnancyId: string }>();
    const query = useQuery({
        queryKey: ['symptom', pregnancyId, 'today'],
        queryFn: ({ signal }) => getSymptomTodayApi(pregnancyId, signal),
        gcTime: 0, // 화면에 들어올 때마다 저장된 최신 기록으로 폼을 채웁니다.
        retry: shouldRetry,
    });

    const { guardian, ended } = useGuardianView(pregnancyId);

    // 보호자와 종료된 임신은 작성 화면 대신 목록을 봅니다.
    if (guardian || ended) return <Redirect href={symptomListHref(pregnancyId)} />;
    if (!query.data) return <SymptomStatus error={query.error} onRetry={() => query.refetch()} />;
    return <TodayForm pregnancyId={pregnancyId} data={query.data} />;
}

/** 작성 폼. 오늘 저장한 기록이 있으면 그 값으로 시작합니다. */
function TodayForm({ pregnancyId, data }: { pregnancyId: string; data: SymptomTodayResponseDTO }) {
    const queryClient = useQueryClient();

    // 저장: 서버에 기록한 뒤 목록·요약을 새로 불러오고 목록 화면으로 이동합니다.
    const save = useMutation({
        mutationFn: (dto: Parameters<typeof saveSymptomTodayApi>[1]) => saveSymptomTodayApi(pregnancyId, dto),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['symptom', pregnancyId],
                predicate: (item) => item.queryKey[2] !== 'today',
            });
            Alert.alert('저장 완료', '오늘의 증상 기록을 저장했어요.');
            router.dismissTo(symptomListHref(pregnancyId));
        },
    });

    return (
        <SymptomRecordForm
            initial={data.record}
            writable={data.writable}
            saving={save.isPending}
            errorMessage={save.error?.message ?? null}
            title="증상일지"
            caption="오늘의 컨디션과 증상을 기록해 주세요."
            onSubmit={(dto) => save.mutate(dto)}
        >
            <RecentRecords
                records={data.recent_records}
                onPressAll={() => router.dismissTo(symptomListHref(pregnancyId))}
                onPressRecord={(id) => router.push(symptomDetailHref(pregnancyId, id))}
            />
        </SymptomRecordForm>
    );
}
