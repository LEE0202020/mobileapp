import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/lib/utils';
import { colors } from '@/styles/tokens';

interface CalendarSheetProps {
    visible: boolean;
    selected: Date | null;
    /** 이 날짜 이후는 선택할 수 없습니다. 기본값은 오늘입니다. */
    maxDate?: Date;
    /** 이 날짜 이전은 선택할 수 없습니다. 지정하지 않으면 제한이 없습니다. */
    minDate?: Date;
    onSelect: (date: Date) => void;
    onClose: () => void;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** 날짜를 고르는 하단 달력 시트 */
export default function CalendarSheet({ visible, selected, maxDate = new Date(), minDate, onSelect, onClose }: CalendarSheetProps) {
    const insets = useSafeAreaInsets();
    const base = selected ?? maxDate;
    const [view, setView] = useState({ year: base.getFullYear(), month: base.getMonth() });

    const firstWeekday = new Date(view.year, view.month, 1).getDay();
    const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
    const cells: (number | null)[] = [
        ...Array.from({ length: firstWeekday }, () => null),
        ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
    const isLastMonth = view.year === maxDate.getFullYear() && view.month === maxDate.getMonth();

    const isFirstMonth =
        minDate !== undefined && view.year === minDate.getFullYear() && view.month === minDate.getMonth();

    const moveMonth = (delta: number) => {
        const next = new Date(view.year, view.month + delta, 1);
        setView({ year: next.getFullYear(), month: next.getMonth() });
    };

    const isFuture = (day: number) => {
        const date = new Date(view.year, view.month, day);
        const limit = new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate());
        return date.getTime() > limit.getTime();
    };

    const isTooEarly = (day: number) =>
        minDate !== undefined &&
        new Date(view.year, view.month, day) < new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate());

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
            <Pressable accessibilityLabel="달력 닫기" onPress={onClose} className="flex-1 bg-scrim" />
            <View
                className="rounded-t-[24px] bg-white px-[20px] pt-[20px]"
                style={{ paddingBottom: insets.bottom + 20 }}
            >
                <View className="mb-[12px] flex-row items-center justify-between">
                    <Pressable
                        accessibilityLabel="이전 달"
                        disabled={isFirstMonth}
                        onPress={() => moveMonth(-1)}
                        className={cn('p-[8px]', isFirstMonth && 'opacity-30')}
                    >
                        <Ionicons name="chevron-back" size={20} color={colors.ink} />
                    </Pressable>
                    <Text className="font-pretendard-bold text-[17px] text-ink">
                        {view.year}년 {view.month + 1}월
                    </Text>
                    <Pressable
                        accessibilityLabel="다음 달"
                        disabled={isLastMonth}
                        onPress={() => moveMonth(1)}
                        className={cn('p-[8px]', isLastMonth && 'opacity-30')}
                    >
                        <Ionicons name="chevron-forward" size={20} color={colors.ink} />
                    </Pressable>
                </View>

                <View className="flex-row">
                    {WEEKDAYS.map((label) => (
                        <Text key={label} className="flex-1 py-[8px] text-center font-pretendard text-[13px] text-muted">
                            {label}
                        </Text>
                    ))}
                </View>

                <View className="flex-row flex-wrap">
                    {cells.map((day, index) => {
                        if (day === null) return <View key={`blank-${index}`} className="h-[44px] w-[14.2857%]" />;
                        const date = new Date(view.year, view.month, day);
                        const on = selected !== null && sameDay(date, selected);
                        const disabled = isFuture(day) || isTooEarly(day);
                        return (
                            <View key={day} className="h-[44px] w-[14.2857%] items-center justify-center">
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: on, disabled }}
                                    disabled={disabled}
                                    onPress={() => onSelect(date)}
                                    className={cn('size-[38px] items-center justify-center rounded-full', on && 'bg-brand')}
                                >
                                    <Text
                                        className={cn(
                                            'font-pretendard text-[15px] text-ink',
                                            on && 'font-pretendard-bold text-white',
                                            disabled && 'text-disabled',
                                        )}
                                    >
                                        {day}
                                    </Text>
                                </Pressable>
                            </View>
                        );
                    })}
                </View>
            </View>
        </Modal>
    );
}
