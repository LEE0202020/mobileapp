import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import {
    cancelCalendarVisitApi,
    createCalendarScheduleApi,
    deleteCalendarScheduleApi,
    updateCalendarScheduleApi,
} from '@/api/calendar/calendar.api';
import {
    formatDayTitle,
    formatTimeLabel,
    getTodayKey,
    isPastTime,
    kstTimeValue,
    TIME_OPTIONS,
    toKstIso,
} from '@/lib/calendar/date';
import { colors, layout } from '@/styles/tokens';
import type { CalendarScheduleDTO, CalendarScheduleUpdatePayload } from '@/types/calendar/calendar.type';

interface ScheduleFormSheetProps {
    pregnancyId: string;
    /** 새 일정이면 null, 수정이면 저장된 일정(값이 미리 채워져 열립니다) */
    schedule: CalendarScheduleDTO | null;
    dateKey: string;
    gestation: string | null;
    onClose: () => void;
}

const MEMO_MAX_LENGTH = 200;
const DEFAULT_TIME = '10:00';

const fieldClass = 'h-[52px] flex-row items-center gap-[10px] rounded-[14px] border border-outline bg-surface px-[14px]';

function Label({ text, required }: { text: string; required?: boolean }) {
    return (
        <Text className="mb-[8px] font-pretendard-bold text-[14px] text-ink">
            {text}
            {required ? <Text className="text-brand"> *</Text> : null}
        </Text>
    );
}

function Row({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
    return (
        <View className="flex-row items-start gap-[8px] border-b border-line-strong py-[12px]">
            <View className="w-[104px] flex-row items-center gap-[6px]">
                <Ionicons name={icon} size={15} color={colors.muted} />
                <Text className="font-pretendard text-[13px] text-muted">{label}</Text>
            </View>
            <Text className="flex-1 font-pretendard-semibold text-[13px] text-ink">{value}</Text>
        </View>
    );
}

/** 일정 추가·수정 모달. 의료진 검진 방문 일정은 상세 보기와 취소만 가능합니다. */
export default function ScheduleFormSheet({ pregnancyId, schedule, dateKey, gestation, onClose }: ScheduleFormSheetProps) {
    const queryClient = useQueryClient();
    const isEdit = schedule !== null;
    const isVisit = Boolean(schedule?.reservation_id);

    const initial = useMemo(
        () => ({
            title: schedule?.calender_schedule_title ?? '',
            time: schedule ? kstTimeValue(schedule.calender_schedule_time) : DEFAULT_TIME,
            place: schedule?.calender_place ?? '',
            memo: schedule?.calender_schedule_memo ?? '',
        }),
        [schedule],
    );

    const [title, setTitle] = useState(initial.title);
    const [time, setTime] = useState(initial.time);
    const [place, setPlace] = useState(initial.place);
    const [memo, setMemo] = useState(initial.memo);
    const [picker, setPicker] = useState<'time' | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // 저장된 시간이 30분 간격이 아니어도 선택지에 보이도록 합니다.
    const timeOptions = useMemo(
        () =>
            TIME_OPTIONS.some((option) => option.value === initial.time)
                ? TIME_OPTIONS
                : [...TIME_OPTIONS, { value: initial.time, label: formatTimeLabel(initial.time) }].sort((a, b) =>
                      a.value.localeCompare(b.value),
                  ),
        [initial.time],
    );

    const handleSuccess = () => {
        void queryClient.invalidateQueries({ queryKey: ['calendar'] });
        void queryClient.invalidateQueries({ queryKey: ['pregnancy-home'] });
        onClose();
    };

    const save = useMutation({
        mutationFn: () => {
            const iso = toKstIso(dateKey, time);
            const trimmedTitle = title.trim();
            const nextPlace = place.trim() || null;
            const nextMemo = memo.trim() || null;

            if (!schedule) {
                return createCalendarScheduleApi(pregnancyId, {
                    calender_schedule_time: iso,
                    calender_schedule_title: trimmedTitle,
                    calender_schedule_memo: nextMemo,
                    calender_place: nextPlace,
                    calender_push: false,
                });
            }

            // 바뀐 필드만 보냅니다. 시간을 함께 보내면 서버가 과거 시각 여부를 다시 검사하기 때문입니다.
            const payload: CalendarScheduleUpdatePayload = {};
            if (trimmedTitle !== initial.title) payload.calender_schedule_title = trimmedTitle;
            if (time !== initial.time) payload.calender_schedule_time = iso;
            if (place.trim() !== initial.place.trim()) payload.calender_place = nextPlace;
            if (memo.trim() !== initial.memo.trim()) payload.calender_schedule_memo = nextMemo;
            if (Object.keys(payload).length === 0) return Promise.resolve(null);
            return updateCalendarScheduleApi(pregnancyId, schedule.id, payload);
        },
        onSuccess: (result) => {
            handleSuccess();
            if (!schedule) Alert.alert('등록 완료', '일정을 등록했어요.');
            // 바뀐 내용이 없으면 요청을 보내지 않으므로(result === null) 알림도 띄우지 않습니다.
            else if (result !== null) Alert.alert('수정 완료', '일정을 수정했어요.');
        },
        onError: (e) => setError(e.message),
    });

    // 방문 예약은 예약 상태를 취소하고, 산모 개인 일정은 일정 자체를 삭제합니다.
    const remove = useMutation({
        mutationFn: () =>
            schedule?.reservation_id
                ? cancelCalendarVisitApi(pregnancyId, schedule.reservation_id, schedule.version)
                : deleteCalendarScheduleApi(pregnancyId, schedule!.id),
        onSuccess: handleSuccess,
        onError: (e) => {
            setError(e.message);
            void queryClient.invalidateQueries({ queryKey: ['calendar'] });
        },
    });

    const pending = save.isPending || remove.isPending;

    function submit() {
        setError(null);
        if (!title.trim()) return setError('일정 제목을 입력해 주세요.');
        const timeChanged = !isEdit || time !== initial.time;
        if (timeChanged && isPastTime(toKstIso(dateKey, time))) return setError('일정 시간은 현재 시각 이후여야 해요.');
        save.mutate();
    }

    const dateHeader = (
        <>
            <View className="flex-row items-center justify-between border-b border-line-strong pb-[14px]">
                <Text accessibilityRole="header" className="font-pretendard-extrabold text-[20px] text-ink">
                    {isVisit ? '검진 방문 일정' : '일정 추가'}
                </Text>
                <View className="flex-row items-center gap-[12px]">
                    {dateKey === getTodayKey() && (
                        <View className="flex-row items-center gap-[4px] rounded-full bg-mint px-[10px] py-[5px]">
                            <Ionicons name="checkmark-circle" size={13} color={colors['brand-deep']} />
                            <Text className="font-pretendard-bold text-[12px] text-brand-deep">오늘</Text>
                        </View>
                    )}
                    <Pressable accessibilityRole="button" accessibilityLabel="닫기" hitSlop={10} onPress={onClose}>
                        <Ionicons name="close" size={24} color={colors.body} />
                    </Pressable>
                </View>
            </View>
            <Text className="mt-[16px] font-pretendard-extrabold text-[19px] text-ink">{formatDayTitle(dateKey)}</Text>
            <Text className="mt-[4px] font-pretendard text-[13px] text-muted">
                {gestation ? `${gestation} · ` : ''}
                {isVisit ? '검진 방문 일정이에요' : isEdit ? '일정을 수정해요' : '새 일정을 추가해요'}
            </Text>
        </>
    );

    let content;
    if (schedule && isVisit) {
        content = (
            <>
                {dateHeader}
                <Text className="mt-[16px] font-pretendard-extrabold text-[17px] text-ink">
                    {schedule.calender_schedule_title}
                </Text>
                <View className="mt-[8px] border-t border-line-strong">
                    <Row
                        icon="calendar-outline"
                        label="방문 일시"
                        value={`${formatDayTitle(dateKey)} · ${formatTimeLabel(kstTimeValue(schedule.calender_schedule_time))}`}
                    />
                    <Row icon="medkit-outline" label="검진 의료진" value={schedule.doctor_name || '등록된 정보 없음'} />
                    <Row
                        icon="location-outline"
                        label={schedule.calender_place || !schedule.doctor_hospital ? '방문 장소' : '소속 병원'}
                        value={schedule.calender_place || schedule.doctor_hospital || '등록된 정보 없음'}
                    />
                    {typeof schedule.created_by_mother === 'boolean' && (
                        <Row icon="person-outline" label="일정 등록" value={schedule.created_by_mother ? '내가 등록' : '의료진이 등록'} />
                    )}
                </View>
                {schedule.calender_schedule_memo ? (
                    <View className="mt-[14px] rounded-[12px] bg-mint px-[14px] py-[12px]">
                        <Text className="font-pretendard-bold text-[13px] text-brand-deep">내 메모</Text>
                        <Text className="mt-[4px] font-pretendard text-[13px] leading-[19px] text-ink">
                            {schedule.calender_schedule_memo}
                        </Text>
                    </View>
                ) : null}
                {error ? <Text className="mt-[12px] font-pretendard text-[13px] text-danger">{error}</Text> : null}
                {confirmDelete ? (
                    <Text className="mt-[14px] font-pretendard text-[12px] text-muted">
                        취소하면 해당 의료진의 방문 일정에도 반영돼요.
                    </Text>
                ) : null}
                <View className="mt-[20px] flex-row gap-[10px]">
                    <Pressable
                        accessibilityRole="button"
                        disabled={pending}
                        onPress={() => (confirmDelete ? setConfirmDelete(false) : onClose())}
                        className="h-[48px] flex-1 items-center justify-center rounded-full border border-outline bg-surface"
                    >
                        <Text className="font-pretendard-bold text-[14px] text-ink">{confirmDelete ? '돌아가기' : '닫기'}</Text>
                    </Pressable>
                    <Pressable
                        accessibilityRole="button"
                        disabled={pending}
                        onPress={() => (confirmDelete ? remove.mutate() : setConfirmDelete(true))}
                        className="h-[48px] flex-[1.4] items-center justify-center rounded-full bg-danger disabled:opacity-40"
                    >
                        <Text className="font-pretendard-bold text-[14px] text-white">
                            {remove.isPending ? '취소하는 중…' : confirmDelete ? '방문 일정 취소 확정' : '방문 일정 취소'}
                        </Text>
                    </Pressable>
                </View>
            </>
        );
    } else {
        content = (
            <>
                {dateHeader}

                <View className="mt-[20px] gap-[18px]">
                    <View>
                        <Label text="일정 제목" required />
                        <View className={fieldClass}>
                            <Ionicons name="create-outline" size={16} color={colors.muted} />
                            <TextInput
                                value={title}
                                onChangeText={setTitle}
                                maxLength={100}
                                placeholder="예) 정밀 초음파 검사"
                                placeholderTextColor={colors.placeholder}
                                className="flex-1 font-pretendard text-[14px] text-ink"
                            />
                        </View>
                    </View>

                    <View>
                        <Label text="시간" required />
                        <Pressable
                            accessibilityRole="button"
                            onPress={() => setPicker(picker === 'time' ? null : 'time')}
                            className={fieldClass}
                        >
                            <Ionicons name="time-outline" size={16} color={colors.muted} />
                            <Text className="flex-1 font-pretendard text-[14px] text-ink">{formatTimeLabel(time)}</Text>
                            <Ionicons name={picker === 'time' ? 'chevron-up' : 'chevron-down'} size={16} color={colors.muted} />
                        </Pressable>
                        {picker === 'time' && (
                            <ScrollView
                                nestedScrollEnabled
                                className="mt-[6px] max-h-[200px] rounded-[14px] border border-outline bg-surface"
                            >
                                {timeOptions.map((option) => (
                                    <Pressable
                                        key={option.value}
                                        accessibilityRole="button"
                                        onPress={() => {
                                            setTime(option.value);
                                            setPicker(null);
                                        }}
                                        className="h-[42px] flex-row items-center justify-between px-[14px] active:bg-field"
                                    >
                                        <Text
                                            className={`text-[14px] ${
                                                option.value === time ? 'font-pretendard-bold text-brand-deep' : 'font-pretendard text-ink'
                                            }`}
                                        >
                                            {option.label}
                                        </Text>
                                        {option.value === time && <Ionicons name="checkmark" size={16} color={colors['brand-deep']} />}
                                    </Pressable>
                                ))}
                            </ScrollView>
                        )}
                    </View>

                    <View>
                        <Label text="방문 장소" />
                        <View className={fieldClass}>
                            <Ionicons name="location-outline" size={16} color={colors.muted} />
                            <TextInput
                                value={place}
                                onChangeText={setPlace}
                                maxLength={200}
                                placeholder="병원 또는 장소를 입력해 주세요"
                                placeholderTextColor={colors.placeholder}
                                className="flex-1 font-pretendard text-[14px] text-ink"
                            />
                        </View>
                    </View>

                    <View>
                        <Label text="메모" />
                        <View className="rounded-[14px] border border-outline bg-surface px-[14px] py-[12px]">
                            <TextInput
                                value={memo}
                                onChangeText={setMemo}
                                multiline
                                maxLength={MEMO_MAX_LENGTH}
                                textAlignVertical="top"
                                placeholder="진료 때 물어볼 내용이나 준비물을 적어 두세요"
                                placeholderTextColor={colors.placeholder}
                                className="min-h-[64px] font-pretendard text-[14px] text-ink"
                            />
                            <Text className="mt-[6px] font-pretendard text-[12px] text-muted">
                                {memo.length} / {MEMO_MAX_LENGTH}
                            </Text>
                        </View>
                    </View>
                </View>

                {error ? <Text className="mt-[14px] font-pretendard text-[13px] text-danger">{error}</Text> : null}

                <View className="mt-[20px] flex-row gap-[10px]">
                    <Pressable
                        accessibilityRole="button"
                        onPress={onClose}
                        className="h-[52px] w-[104px] items-center justify-center rounded-full border border-brand/30 bg-surface"
                    >
                        <Text className="font-pretendard-bold text-[15px] text-brand-deep">취소</Text>
                    </Pressable>
                    <Pressable
                        accessibilityRole="button"
                        disabled={pending}
                        onPress={submit}
                        className="h-[52px] flex-1 flex-row items-center justify-center gap-[6px] rounded-full bg-brand disabled:opacity-40"
                    >
                        {!isEdit && <Ionicons name="add" size={18} color="#FFFFFF" />}
                        <Text className="font-pretendard-bold text-[15px] text-white">
                            {save.isPending ? '저장하는 중' : '일정 저장하기'}
                        </Text>
                    </Pressable>
                </View>

                {isEdit && (
                    <Pressable
                        accessibilityRole="button"
                        disabled={pending}
                        onPress={() => (confirmDelete ? remove.mutate() : setConfirmDelete(true))}
                        className="mt-[16px] items-center py-[4px] disabled:opacity-40"
                    >
                        <Text className="font-pretendard-bold text-[13px] text-danger">
                            {remove.isPending ? '삭제하는 중' : confirmDelete ? '한 번 더 누르면 일정이 삭제돼요' : '이 일정 삭제'}
                        </Text>
                    </Pressable>
                )}
            </>
        );
    }

    return (
        <Modal visible transparent animationType="fade" onRequestClose={onClose}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
                <View className="flex-1 items-center justify-center bg-scrim px-[16px] py-[40px]">
                    <View
                        className="max-h-full w-full rounded-[24px] bg-surface"
                        style={{ maxWidth: layout.maxWidth - 32 }}
                    >
                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{ padding: 20 }}
                        >
                            {content}
                        </ScrollView>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}
