import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getCalendarDayApi } from '@/api/calendar/calendar.api';
import { getPregnancyHomeApi } from '@/api/pregnancies/pregnancy-home.api';
import AppHeader from '@/components/common/AppHeader';
import ErrorComponent from '@/components/common/ErrorComponent';
import PullToRefresh from '@/components/common/PullToRefresh';
import ReadOnlyBanner from '@/components/protected/ReadOnlyBanner';
import { useGuardianView } from '@/hooks/pregnancy/useGuardianView';
import { formatGestation, getTodayKey, isDateKey, kstDateKey } from '@/lib/calendar/date';
import { shouldRetry } from '@/lib/query';
import { layout } from '@/styles/tokens';
import type { CalendarScheduleDTO } from '@/types/calendar/calendar.type';

import DayDetailCard from './DayDetailCard';
import ScheduleFormSheet from './ScheduleFormSheet';

interface DayScheduleViewProps {
    pregnancyId: string;
    /** YYYY-MM-DD */
    dateKey: string;
}

/** 일정 상세: 한 날짜의 일정·진료기록·증상일지를 보고 일정을 추가·수정·삭제합니다. */
export default function DayScheduleView({ pregnancyId, dateKey }: DayScheduleViewProps) {
    const insets = useSafeAreaInsets();
    const valid = /^\d+$/.test(pregnancyId) && Number(pregnancyId) > 0 && isDateKey(dateKey);
    // undefined: 닫힘, null: 새 일정, 값: 그 일정 수정
    const [editing, setEditing] = useState<CalendarScheduleDTO | null | undefined>(undefined);

    const dayQuery = useQuery({
        queryKey: ['calendar', 'day', pregnancyId, dateKey],
        queryFn: ({ signal }) => getCalendarDayApi(pregnancyId, dateKey, signal),
        enabled: valid,
        retry: shouldRetry,
    });
    // 임신 주수 계산용(기준일의 주·일). 실패해도 일정은 그대로 보여 줍니다.
    const homeQuery = useQuery({
        queryKey: ['pregnancy-home', pregnancyId],
        queryFn: ({ signal }) => getPregnancyHomeApi(pregnancyId, signal),
        enabled: valid,
        retry: false,
    });

    const { canWrite } = useGuardianView(valid ? pregnancyId : undefined);
    const openForm = (schedule: CalendarScheduleDTO | null) => {
        if (canWrite) setEditing(schedule);
    };

    const home = homeQuery.data;
    const gestationOf = (key: string) =>
        home ? formatGestation(home.gestational_weeks, home.gestational_days, home.as_of_date, key) : null;
    const formDateKey = editing ? kstDateKey(editing.calender_schedule_time) : dateKey;

    return (
        <View className="flex-1 items-center bg-white">
            <View className="flex-1 bg-white" style={{ width: '100%', maxWidth: layout.maxWidth, paddingTop: insets.top }}>
                <AppHeader title="일정 상세" />
                <ReadOnlyBanner pregnancyId={valid ? pregnancyId : undefined} className="mx-[16px] mt-[12px]" />
                {valid ? (
                    <ScrollView
                        contentContainerStyle={{ padding: 16, paddingBottom: 40 + insets.bottom }}
                        showsVerticalScrollIndicator={false}
                        refreshControl={<PullToRefresh />}
                    >
                        <DayDetailCard
                            pregnancyId={pregnancyId}
                            dateKey={dateKey}
                            isToday={dateKey === getTodayKey()}
                            gestation={gestationOf(dateKey)}
                            day={dayQuery.data}
                            loading={dayQuery.isPending}
                            error={dayQuery.isError ? (dayQuery.error.message || '날짜별 일정을 불러오지 못했어요.') : null}
                            onRetry={() => void dayQuery.refetch()}
                            readOnly={!canWrite}
                            onSelectSchedule={openForm}
                            onAdd={() => openForm(null)}
                            addDisabled={dateKey < getTodayKey()}
                        />
                    </ScrollView>
                ) : (
                    <ErrorComponent message="일정을 찾을 수 없어요." onRetry={() => undefined} />
                )}
            </View>

            {editing !== undefined && (
                <ScheduleFormSheet
                    key={editing?.id ?? 'new'}
                    pregnancyId={pregnancyId}
                    schedule={editing}
                    dateKey={formDateKey}
                    gestation={gestationOf(formDateKey)}
                    onClose={() => setEditing(undefined)}
                />
            )}
        </View>
    );
}
