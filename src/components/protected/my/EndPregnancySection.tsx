import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { endPregnancyApi } from '@/api/pregnancies/pregnancy.api';
import { getPregnancyHomeApi } from '@/api/pregnancies/pregnancy-home.api';
import CalendarSheet from '@/components/protected/pregnancy/new/CalendarSheet';
import { diffDays, getTodayKey, parseDateKey, toDateKey } from '@/lib/calendar/date';
import { shouldRetry } from '@/lib/query';
import { cn } from '@/lib/utils';
import { colors } from '@/styles/tokens';
import type { PregnancyEndOutcome } from '@/types/pregnancy/pregnancy.type';

// 만삭은 임신 37주 0일부터 선택할 수 있습니다. (서버도 같은 기준으로 막습니다)
const FULLTERM_DAYS = 37 * 7;

const OUTCOMES: { value: PregnancyEndOutcome; label: string; description: string }[] = [
    { value: 'FULLTERM', label: '만삭 출산', description: '37주 이후에 출산했어요' },
    { value: 'PREMATUREBIRTH', label: '조산', description: '37주 이전에 출산했어요' },
    { value: 'ABORTION', label: '유산', description: '임신이 중단되었어요' },
];

const toDate = (key: string) => {
    const { year, month, day } = parseDateKey(key);
    return new Date(year, month - 1, day);
};
const toKey = (date: Date) => toDateKey(date.getFullYear(), date.getMonth() + 1, date.getDate());
const formatFullDate = (key: string) => {
    const [year, month, day] = key.split('-');
    return `${year}년 ${month}월 ${day}일`;
};

interface EndPregnancySectionProps {
    pregnancyId: number;
    /** 입력란이 펼쳐져 화면에 그려진 뒤 호출합니다. (입력란이 보이도록 스크롤) */
    onExpanded: () => void;
    onEnded: () => void;
}

/** 마이페이지 맨 아래의 임신 종료. 종료 사유와 종료일을 고르고 확인하면 바로 종료되며 되돌릴 수 없습니다. */
export default function EndPregnancySection({ pregnancyId, onExpanded, onEnded }: EndPregnancySectionProps) {
    const queryClient = useQueryClient();
    const [open, setOpen] = useState(false);
    const [selected, setSelected] = useState<PregnancyEndOutcome | null>(null);
    const [endedOn, setEndedOn] = useState(getTodayKey);
    const [calendarOpen, setCalendarOpen] = useState(false);
    const [confirming, setConfirming] = useState(false);

    // 마이페이지 응답의 주수는 예정일 기준이라, 서버의 종료 검사와 같은 기준인 임신 홈의 주수를 씁니다.
    const home = useQuery({
        queryKey: ['pregnancy-home', String(pregnancyId)],
        queryFn: ({ signal }) => getPregnancyHomeApi(pregnancyId, signal),
        enabled: open,
        retry: shouldRetry,
    });

    const end = useMutation({
        mutationFn: endPregnancyApi,
        onSuccess: () => {
            setConfirming(false);
            onEnded();
            // 홈으로 갈 때 방금 종료한 임신으로 다시 이동하지 않게 합니다.
            queryClient.setQueryData(['current-pregnancy'], null);
            // 종료된 임신은 홈·캘린더 등 여러 화면에 쓰이므로 모두 다시 불러옵니다.
            void queryClient.invalidateQueries();
        },
    });

    // 주수는 오늘이 아니라 종료일 기준입니다. 지난 날짜로 종료할 때도 그날의 주수로 판단합니다.
    const daysOn = (key: string) =>
        home.data
            ? home.data.gestational_weeks * 7 + home.data.gestational_days + diffDays(home.data.as_of_date, key)
            : 0;
    const fullTermDisabled = daysOn(endedOn) < FULLTERM_DAYS;
    const outcome = selected === 'FULLTERM' && fullTermDisabled ? null : selected;
    const label = OUTCOMES.find((item) => item.value === outcome)?.label;

    function startDate() {
        const date = toDate(endedOn);
        date.setDate(date.getDate() - daysOn(endedOn));
        return date;
    }

    function closeConfirm() {
        // 종료 요청을 보내는 동안에는 창을 닫지 않습니다.
        if (!end.isPending) setConfirming(false);
    }

    return (
        <View className="mt-[30px] border-t border-line-strong pt-[24px]">
            <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                onPress={() => setOpen((value) => !value)}
                className="h-[50px] flex-row items-center justify-center gap-[6px] rounded-full border border-danger bg-surface active:bg-field"
            >
                <Text className="font-pretendard-bold text-[15px] text-danger">현재 임신 종료하기</Text>
                <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.danger} />
            </Pressable>

            {open && home.isPending ? (
                <Text className="mt-[16px] text-center font-pretendard text-[13px] text-muted">임신 정보를 불러오고 있어요.</Text>
            ) : null}
            {open && !home.data && home.isError ? (
                <Pressable accessibilityRole="button" onPress={() => void home.refetch()} className="mt-[16px] items-center">
                    <Text className="font-pretendard text-[13px] text-danger">{home.error.message}</Text>
                    <Text className="mt-[6px] font-pretendard-semibold text-[13px] text-body underline">다시 시도</Text>
                </Pressable>
            ) : null}

            {open && home.data ? (
                <View className="pt-[20px]" onLayout={onExpanded}>
                    <Text className="mb-[12px] font-pretendard-bold text-[15px] text-ink">종료 사유</Text>
                    <View accessibilityRole="radiogroup" className="gap-[10px]">
                        {OUTCOMES.map((item) => {
                            const disabled = item.value === 'FULLTERM' && fullTermDisabled;
                            const on = outcome === item.value;
                            return (
                                <Pressable
                                    key={item.value}
                                    accessibilityRole="radio"
                                    accessibilityState={{ checked: on, disabled }}
                                    disabled={disabled}
                                    onPress={() => setSelected(item.value)}
                                    className={cn(
                                        'rounded-[12px] border px-[16px] py-[12px]',
                                        on ? 'border-brand bg-mint' : 'border-outline bg-surface',
                                        disabled && 'opacity-40',
                                    )}
                                >
                                    <Text className="font-pretendard-bold text-[15px] text-ink">{item.label}</Text>
                                    <Text className="mt-[4px] font-pretendard text-[13px] text-muted">{item.description}</Text>
                                </Pressable>
                            );
                        })}
                    </View>
                    {fullTermDisabled ? (
                        <Text className="mt-[10px] font-pretendard text-[12px] text-muted">
                            종료일이 임신 37주 이전이면 만삭 출산을 선택할 수 없어요.
                        </Text>
                    ) : null}

                    <Text className="mb-[12px] mt-[24px] font-pretendard-bold text-[15px] text-ink">종료일</Text>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`종료일 선택, 현재 ${formatFullDate(endedOn)}`}
                        onPress={() => setCalendarOpen(true)}
                        className="h-[50px] flex-row items-center rounded-[12px] border border-outline bg-surface px-[16px]"
                    >
                        <Text className="flex-1 font-pretendard text-[15px] text-ink">{endedOn.replaceAll('-', '.')}</Text>
                        <Ionicons name="calendar-outline" size={20} color={colors.brand} />
                    </Pressable>

                    <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ disabled: outcome === null }}
                        disabled={outcome === null}
                        onPress={() => {
                            end.reset();
                            setConfirming(true);
                        }}
                        className={cn(
                            'mt-[24px] h-[50px] items-center justify-center rounded-full',
                            outcome === null ? 'bg-disabled' : 'bg-danger active:opacity-80',
                        )}
                    >
                        <Text className="font-pretendard-bold text-[15px] text-white">임신 종료</Text>
                    </Pressable>

                    <CalendarSheet
                        visible={calendarOpen}
                        selected={toDate(endedOn)}
                        minDate={startDate()}
                        maxDate={toDate(getTodayKey())}
                        onSelect={(date) => {
                            setEndedOn(toKey(date));
                            setCalendarOpen(false);
                        }}
                        onClose={() => setCalendarOpen(false)}
                    />
                </View>
            ) : null}

            <Modal transparent animationType="fade" visible={confirming && outcome !== null} onRequestClose={closeConfirm}>
                <Pressable onPress={closeConfirm} className="flex-1 items-center justify-center bg-scrim">
                    <Pressable className="w-[296px] rounded-[18px] bg-surface px-[20px] pb-[18px] pt-[26px]">
                        <Text accessibilityRole="header" className="text-center font-pretendard-bold text-[17px] text-ink">
                            정말 종료하시겠습니까?
                        </Text>
                        <View className="mt-[16px] gap-[10px] rounded-[12px] bg-field px-[16px] py-[14px]">
                            {[
                                { name: '종료 사유', value: label ?? '' },
                                { name: '종료일', value: formatFullDate(endedOn) },
                            ].map((row) => (
                                <View key={row.name} className="flex-row">
                                    <Text className="w-[72px] font-pretendard text-[14px] text-body">{row.name}</Text>
                                    <Text className="flex-1 font-pretendard-bold text-[14px] text-ink">{row.value}</Text>
                                </View>
                            ))}
                        </View>
                        <Text className="mt-[12px] text-center font-pretendard text-[13px] text-body">종료하면 되돌릴 수 없어요.</Text>
                        {end.error ? (
                            <Text accessibilityRole="alert" className="mt-[8px] text-center font-pretendard text-[13px] text-danger">
                                {end.error.message}
                            </Text>
                        ) : null}
                        <View className="mt-[20px] flex-row gap-[8px]">
                            <Pressable
                                accessibilityRole="button"
                                disabled={end.isPending}
                                onPress={closeConfirm}
                                className="h-[46px] flex-1 items-center justify-center rounded-[12px] bg-field"
                            >
                                <Text className="font-pretendard-semibold text-[15px] text-body">취소</Text>
                            </Pressable>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityState={{ disabled: end.isPending, busy: end.isPending }}
                                disabled={end.isPending}
                                onPress={() => outcome && end.mutate({ pregnancyId, outcome, ended_on: endedOn })}
                                className={cn('h-[46px] flex-1 items-center justify-center rounded-[12px] bg-danger', end.isPending && 'opacity-50')}
                            >
                                <Text className="font-pretendard-semibold text-[15px] text-white">
                                    {end.isPending ? '처리 중...' : '종료하기'}
                                </Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>
        </View>
    );
}
