import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import ErrorComponent from '@/components/common/ErrorComponent';
import { formatDayTitle, formatIsoTime, formatSymptoms } from '@/lib/calendar/date';
import { colors } from '@/styles/tokens';
import type { CalendarDayDTO, CalendarKind, CalendarScheduleDTO } from '@/types/calendar/calendar.type';

import { CALENDAR_KINDS } from './calendarKinds';

interface DayDetailCardProps {
    pregnancyId: string;
    dateKey: string;
    isToday: boolean;
    gestation: string | null;
    day: CalendarDayDTO | undefined;
    loading: boolean;
    error: string | null;
    onRetry: () => void;
    onSelectSchedule: (schedule: CalendarScheduleDTO) => void;
    onAdd: () => void;
    /** 오늘 이전 날짜에는 일정을 추가할 수 없어 버튼을 비활성화합니다. */
    addDisabled?: boolean;
    /** 볼 수만 있는 경우 일정 추가 버튼을 숨깁니다. */
    readOnly?: boolean;
}

function SectionHeader({ kind, count }: { kind: CalendarKind; count: number }) {
    const { label, color } = CALENDAR_KINDS[kind];
    return (
        <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-[7px]">
                <View className="h-[8px] w-[8px] rounded-full" style={{ backgroundColor: color }} />
                <Text className="font-pretendard-bold text-[15px] text-ink">{label}</Text>
            </View>
            <Text className="font-pretendard text-[12px] text-muted">{count}건</Text>
        </View>
    );
}

function ItemBox({
    kind,
    title,
    subtitle,
    onPress,
}: {
    kind: CalendarKind;
    title: string;
    subtitle?: string;
    onPress: () => void;
}) {
    const { color, soft } = CALENDAR_KINDS[kind];
    return (
        <Pressable
            accessibilityRole="button"
            onPress={onPress}
            className="mt-[8px] flex-row items-center rounded-[12px] border px-[14px] py-[11px] active:opacity-70"
            style={{ borderColor: color, backgroundColor: soft }}
        >
            <View className="flex-1">
                <Text numberOfLines={1} className="font-pretendard-bold text-[14px] text-ink">
                    {title}
                </Text>
                {subtitle ? (
                    <Text numberOfLines={1} className="mt-[3px] font-pretendard text-[12px] text-body">
                        {subtitle}
                    </Text>
                ) : null}
            </View>
            <Ionicons name="chevron-forward" size={14} color={colors.muted} />
        </Pressable>
    );
}

const scheduleSubtitle = (schedule: CalendarScheduleDTO) =>
    [schedule.calender_place, formatIsoTime(schedule.calender_schedule_time)].filter(Boolean).join(' · ');

/** 선택한 날짜의 일정·진료기록·증상일지 */
export default function DayDetailCard({
    pregnancyId,
    dateKey,
    isToday,
    gestation,
    day,
    loading,
    error,
    onRetry,
    onSelectSchedule,
    onAdd,
    addDisabled = false,
    readOnly = false,
}: DayDetailCardProps) {
    const base = `/pregnancies/${pregnancyId}`;
    const schedules = day?.schedules ?? [];
    const records = day?.prenatal_records ?? [];
    const symptoms = day?.symptom_records ?? [];
    const total = schedules.length + records.length + symptoms.length;

    let body: ReactNode = null;
    if (error) {
        body = <ErrorComponent message={error} onRetry={onRetry} />;
    } else if (day) {
        body = (
            <View className="mt-[16px] gap-[16px]">
                <View>
                    <SectionHeader kind="schedule" count={schedules.length} />
                    {schedules.map((schedule) => (
                        <ItemBox
                            key={schedule.id}
                            kind="schedule"
                            title={schedule.calender_schedule_title}
                            subtitle={scheduleSubtitle(schedule)}
                            onPress={() => onSelectSchedule(schedule)}
                        />
                    ))}
                </View>
                <View>
                    <SectionHeader kind="record" count={records.length} />
                    {records.map((record) => (
                        <ItemBox
                            key={record.id}
                            kind="record"
                            title={record.pren_record_title}
                            onPress={() => router.push(`${base}/records/${record.id}` as Href)}
                        />
                    ))}
                </View>
                <View>
                    <SectionHeader kind="symptom" count={symptoms.length} />
                    {symptoms.map((symptom) => (
                        <ItemBox
                            key={symptom.id}
                            kind="symptom"
                            title={formatSymptoms(symptom.symptoms)}
                            onPress={() => router.push(`${base}/symptoms/${symptom.id}` as Href)}
                        />
                    ))}
                </View>
                {total === 0 && (
                    <Text className="py-[4px] font-pretendard text-[13px] text-muted">이 날은 기록된 내용이 없어요.</Text>
                )}
            </View>
        );
    }

    return (
        <View className="rounded-[18px] border border-line-strong bg-surface px-[20px] pb-[20px] pt-[22px]">
            <View className="flex-row items-center justify-between gap-[8px]">
                <Text accessibilityRole="header" className="flex-1 font-pretendard-extrabold text-[19px] text-ink">
                    {formatDayTitle(dateKey)}
                </Text>
                {isToday && (
                    <View className="flex-row items-center gap-[4px] rounded-full bg-mint px-[10px] py-[5px]">
                        <Ionicons name="checkmark-circle" size={13} color={colors['brand-deep']} />
                        <Text className="font-pretendard-bold text-[12px] text-brand-deep">오늘</Text>
                    </View>
                )}
            </View>
            <Text className="mt-[4px] font-pretendard text-[13px] text-muted">
                {gestation ? `${gestation} · ` : ''}
                {day ? `일정 ${schedules.length}개` : ' '}
            </Text>

            {loading && !day && !error ? <Text className="mt-[16px] font-pretendard text-[13px] text-muted">불러오는 중이에요.</Text> : body}

            {!readOnly && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: addDisabled }}
                    disabled={addDisabled}
                    onPress={onAdd}
                    className="mt-[20px] h-[52px] flex-row items-center justify-center gap-[8px] rounded-full bg-brand active:opacity-80 disabled:opacity-40"
                >
                    <Ionicons name="create-outline" size={17} color="#FFFFFF" />
                    <Text className="font-pretendard-bold text-[16px] text-white">일정 추가</Text>
                </Pressable>
            )}
        </View>
    );
}
