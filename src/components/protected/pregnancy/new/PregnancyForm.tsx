import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
    changeHistoryValue,
    REGISTRATION_BASELINE_FIELDS,
    formatDate,
    HISTORY_META,
    MAX_BABIES,
    type BabyForm,
    type History,
    type NewFormValues,
} from '@/lib/protected/pregnancy/newForm';
import PullToRefresh from '@/components/common/PullToRefresh';
import { cn } from '@/lib/utils';
import { colors, layout } from '@/styles/tokens';

import BabyCard from './BabyCard';
import CalendarSheet from './CalendarSheet';
import CountStepper from './CountStepper';

function Section({ title, badge, description, children }: {
    title: string;
    badge?: string;
    description?: string;
    children: ReactNode;
}) {
    return (
        <View className="bg-white px-[20px] pb-[24px] pt-[24px]">
            <View className="flex-row items-center gap-[8px]">
                <Text className="font-pretendard-bold text-[18px] leading-[26px] text-ink">{title}</Text>
                {badge && (
                    <View className="rounded-full bg-mint px-[8px] py-[2px]">
                        <Text className="font-pretendard-bold text-[12px] leading-[16px] text-brand-deep">{badge}</Text>
                    </View>
                )}
            </View>
            {description && (
                <Text className="mt-[4px] font-pretendard text-[13px] leading-[19px] text-muted">{description}</Text>
            )}
            <View className="mt-[16px]">{children}</View>
        </View>
    );
}

function Label({ text, required, optional }: { text: string; required?: boolean; optional?: boolean }) {
    return (
        <Text className="mb-[8px] font-pretendard-bold text-[13px] text-ink">
            {text}
            {required && <Text className="text-brand">{'  '}*</Text>}
            {optional && <Text className="font-pretendard text-[12px] text-muted">{'  '}(선택)</Text>}
        </Text>
    );
}

/** 숫자만 받는 입력칸 + 오른쪽 단위 ("주", "일") */
function UnitInput({ value, unit, onChangeText, label }: {
    value: string;
    unit: string;
    onChangeText: (text: string) => void;
    label: string;
}) {
    const [focused, setFocused] = useState(false);
    return (
        <View
            className={cn(
                'h-[52px] flex-1 flex-row items-center rounded-[12px] border bg-white px-[16px]',
                focused ? 'border-brand' : 'border-outline',
            )}
        >
            <TextInput
                accessibilityLabel={label}
                value={value}
                onChangeText={(text) => onChangeText(text.replace(/\D/g, ''))}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                keyboardType="number-pad"
                maxLength={2}
                className="h-full min-w-0 flex-1 font-pretendard text-[16px] text-ink"
            />
            <Text className="font-pretendard text-[15px] text-muted">{unit}</Text>
        </View>
    );
}

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** 뒤로 가기 버튼과 제목이 있는 상단 헤더. 안전 영역(상단 여백)은 바깥에서 줍니다. */
export function PregnancyFormHeader({ title }: { title: string }) {
    return (
        <View className="h-[51px] flex-row items-center justify-center border-b border-line-strong bg-white">
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="뒤로 가기"
                onPress={goBack}
                hitSlop={8}
                className="absolute left-[8px] p-[10px]"
            >
                <Ionicons name="chevron-back" size={24} color={colors.ink} />
            </Pressable>
            <Text className="font-pretendard-medium text-[16px] text-ink">{title}</Text>
        </View>
    );
}

interface PregnancyFormProps {
    /** 상단 헤더 제목 */
    headerTitle: string;
    heading: string;
    description: string;
    submitLabel: string;
    initialValues: NewFormValues;
    showRegistrationBaseline?: boolean;
    /** 검증·저장에 실패하면 Error 를 던집니다. 그 문구를 버튼 위에 보여 줍니다. */
    onSubmit: (values: NewFormValues) => Promise<void>;
}

/** 임신 등록·수정 화면이 함께 쓰는 입력 폼 (웹 프론트의 NewInput 과 같은 항목·규칙) */
export default function PregnancyForm({
    headerTitle,
    heading,
    description,
    submitLabel,
    initialValues,
    showRegistrationBaseline = false,
    onSubmit,
}: PregnancyFormProps) {
    const insets = useSafeAreaInsets();
    const [weeks, setWeeks] = useState(initialValues.weeks);
    const [days, setDays] = useState(initialValues.days);
    const [lmp, setLmp] = useState<Date | null>(initialValues.lmp);
    const [calendarOpen, setCalendarOpen] = useState(false);
    const [babies, setBabies] = useState<BabyForm[]>(initialValues.babies);
    // 기존 태아 id 는 서버 값이므로, 새 태아는 그보다 큰 번호부터 부여합니다.
    const [nextId, setNextId] = useState(() => Math.max(0, ...initialValues.babies.map((baby) => baby.id)) + 1);
    const [history, setHistory] = useState<History>(initialValues.history);
    const [baseline, setBaseline] = useState(initialValues.baseline ?? {});
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');

    const updateBaby = (id: number, patch: Partial<BabyForm>) =>
        setBabies((prev) => prev.map((baby) => (baby.id === id ? { ...baby, ...patch } : baby)));

    const addBaby = () => {
        if (babies.length >= MAX_BABIES) return;
        setBabies((prev) => [...prev, { id: nextId, name: '', gender: -1 }]);
        setNextId((prev) => prev + 1);
    };

    const removeBaby = (id: number) => setBabies((prev) => prev.filter((baby) => baby.id !== id));

    const handleSubmit = async () => {
        if (submitting) return;
        setSubmitting(true);
        setSubmitError('');
        try {
            await onSubmit({ weeks, days, lmp, babies, history, baseline });
        } catch (e) {
            setSubmitError(e instanceof Error ? e.message : '요청을 처리하지 못했습니다.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <View className="flex-1 items-center bg-canvas">
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1, width: '100%', maxWidth: layout.maxWidth }}
            >
                <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
                    <PregnancyFormHeader title={headerTitle} />

                    <ScrollView
                        className="flex-1 bg-canvas"
                        refreshControl={<PullToRefresh />}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{ paddingBottom: insets.bottom }}
                    >
                        <View className="bg-white px-[20px] pb-[20px] pt-[20px]">
                            <Text className="font-pretendard-bold text-[22px] leading-[30px] text-ink">{heading}</Text>
                            <Text className="mt-[4px] font-pretendard text-[13px] leading-[19px] text-muted">
                                {description}
                            </Text>
                        </View>

                        <View className="mt-[8px]">
                            <Section title="임신 정보">
                                <Label text="마지막 생리 시작일" required />
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="마지막 생리 시작일 선택"
                                    onPress={() => setCalendarOpen(true)}
                                    className="h-[52px] flex-row items-center rounded-[12px] border border-outline bg-white px-[16px]"
                                >
                                    <Text
                                        className={cn(
                                            'flex-1 font-pretendard text-[16px]',
                                            lmp ? 'text-ink' : 'text-faint',
                                        )}
                                    >
                                        {lmp ? formatDate(lmp) : 'YYYY.MM.DD'}
                                    </Text>
                                    <Ionicons name="calendar-outline" size={20} color={lmp ? colors.brand : colors.muted} />
                                </Pressable>

                                <View className="mt-[20px]">
                                    <Label text="현재 임신 주수" optional />
                                </View>
                                <View className="flex-row gap-[8px]">
                                    <UnitInput label="임신 주수" value={weeks} unit="주" onChangeText={setWeeks} />
                                    <UnitInput label="임신 일수" value={days} unit="일" onChangeText={setDays} />
                                </View>
                                <View className="mt-[10px] gap-[4px]">
                                    {[
                                        '마지막 진료 때 안내받은 주수를 입력해 주세요.',
                                        '입력값이 없을 시 마지막 생리 시작일 기준으로 자동 계산됩니다.',
                                    ].map((text) => (
                                        <View key={text} className="flex-row items-center gap-[4px]">
                                            <Ionicons name="information-circle" size={14} color={colors.faint} />
                                            <Text className="flex-1 font-pretendard text-[12px] text-muted">{text}</Text>
                                        </View>
                                    ))}
                                </View>
                            </Section>
                        </View>

                        <View className="mt-[8px]">
                            <Section title="태아 정보" badge={`${babies.length}명`} description="쌍둥이 이상이라면 태아를 추가해 주세요.">
                                <View className="gap-[12px]">
                                    {babies.map((baby, i) => (
                                        <BabyCard
                                            key={baby.id}
                                            baby={baby}
                                            index={i}
                                            onChange={(patch) => updateBaby(baby.id, patch)}
                                            onRemove={i > 0 ? () => removeBaby(baby.id) : undefined}
                                        />
                                    ))}
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityState={{ disabled: babies.length >= MAX_BABIES }}
                                        disabled={babies.length >= MAX_BABIES}
                                        onPress={addBaby}
                                        className={cn(
                                            'h-[52px] flex-row items-center justify-center gap-[6px] rounded-[16px] border-[1.5px] border-dashed border-brand/50 bg-white',
                                            babies.length >= MAX_BABIES && 'opacity-50',
                                        )}
                                    >
                                        <Ionicons name="add-circle" size={22} color={colors.brand} />
                                        <Text className="font-pretendard-bold text-[15px] text-brand-deep">태아 추가</Text>
                                    </Pressable>
                                </View>
                            </Section>
                        </View>

                        <View className="mt-[8px]">
                            <Section title="이전 임신·출산 이력" description="이번 임신은 제외하고 입력해 주세요.">
                                {HISTORY_META.map(({ label, description }, k) => (
                                    <View key={label}>
                                        {k > 0 && <View className="h-px bg-line" />}
                                        <CountStepper
                                            label={label}
                                            description={description}
                                            value={history[k]}
                                            min={k === 1 ? history[2] : 0}
                                            onChange={(delta) =>
                                                setHistory((prev) => changeHistoryValue(prev, k as 0 | 1 | 2, delta))
                                            }
                                        />
                                    </View>
                                ))}
                            </Section>
                        </View>

                        {showRegistrationBaseline && (
                            <View className="mt-[8px]">
                                <Section title="산모 기본 정보 (선택)" description="알고 있는 값만 입력해 주세요.">
                                    <View className="gap-[10px]">
                                        {REGISTRATION_BASELINE_FIELDS.map(({ key, label }) => (
                                            <View key={key}>
                                                <Text className="mb-[4px] font-pretendard-medium text-[14px] text-ink">{label}</Text>
                                                <TextInput
                                                    accessibilityLabel={label}
                                                    keyboardType="decimal-pad"
                                                    value={baseline[key] ?? ''}
                                                    onChangeText={(value) => setBaseline((current) => ({ ...current, [key]: value }))}
                                                    className="min-h-[44px] rounded-[10px] border border-outline px-[12px] font-pretendard text-[15px] text-ink"
                                                />
                                            </View>
                                        ))}
                                    </View>
                                </Section>
                            </View>
                        )}

                        <View className="bg-white px-[20px] pb-[32px] pt-[8px]">
                            {submitError !== '' && (
                                <Text accessibilityRole="alert" className="mb-[12px] text-center font-pretendard text-[13px] leading-[19px] text-red-500">
                                    {submitError}
                                </Text>
                            )}
                            <Pressable
                                accessibilityRole="button"
                                accessibilityState={{ disabled: submitting, busy: submitting }}
                                disabled={submitting}
                                onPress={handleSubmit}
                                className={cn('h-[56px] items-center justify-center rounded-full bg-brand', submitting && 'opacity-60')}
                            >
                                {submitting ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text className="font-pretendard-bold text-[17px] text-white">{submitLabel}</Text>
                                )}
                            </Pressable>
                        </View>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>

            <CalendarSheet
                visible={calendarOpen}
                selected={lmp}
                onSelect={(date) => {
                    setLmp(date);
                    setCalendarOpen(false);
                }}
                onClose={() => setCalendarOpen(false)}
            />
        </View>
    );
}
