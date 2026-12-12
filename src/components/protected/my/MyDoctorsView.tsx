import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getCareContextApi, getHospitalDoctorsApi, requestCareApi, searchCareHospitalsApi } from '@/api/user/user.api';
import AppHeader from '@/components/common/AppHeader';
import ErrorComponent from '@/components/common/ErrorComponent';
import Loading from '@/components/common/Loading';
import PullToRefresh from '@/components/common/PullToRefresh';
import Toast, { showToast } from '@/components/protected/community/Toast';
import HelpBanner from '@/components/protected/facilities/HelpBanner';
import { shouldRetry } from '@/lib/query';
import { colors, layout } from '@/styles/tokens';
import type { CareHospital, CareRequest, DoctorSearchItem } from '@/types/user/user.type';

const CARE_KEY = ['care-context'];
/** "더보기" 전에 보여 줄 항목 수 */
const PREVIEW_COUNT = 2;

/** 2026-07-02T... → 2026.07.02 */
const formatFull = (value: string | null) => (value ? value.slice(0, 10).replaceAll('-', '.') : '');
/** 2026-11-21T... → 11.21 */
const formatShort = (value: string | null) => (value ? value.slice(5, 10).replace('-', '.') : '');

function Section({ title, badge, description, children }: { title: string; badge: string; description: string; children: ReactNode }) {
    return (
        <View className="rounded-[16px] border border-line-strong bg-surface px-[16px] pb-[16px] pt-[20px]">
            <View className="flex-row items-center justify-between">
                <Text className="font-pretendard-bold text-[17px] text-ink">{title}</Text>
                <View className="rounded-[12px] bg-mint px-[9px] py-[5px]">
                    <Text className="font-pretendard-bold text-[12px] text-brand-deep">{badge}</Text>
                </View>
            </View>
            <Text className="mt-[5px] font-pretendard text-[12px] text-body">{description}</Text>
            <View className="mt-[12px] gap-[10px]">{children}</View>
        </View>
    );
}

function Avatar({ name, pending }: { name: string; pending?: boolean }) {
    return (
        <View
            className={`h-[32px] w-[32px] items-center justify-center rounded-full ${pending ? 'bg-[#FFF1CC]' : 'bg-mint'}`}
        >
            <Text className={`font-pretendard-bold text-[13px] ${pending ? 'text-[#D39400]' : 'text-brand-deep'}`}>
                {name.charAt(0)}
            </Text>
        </View>
    );
}

function Empty({ children, dashed }: { children: string; dashed?: boolean }) {
    return (
        <View
            className={`items-center rounded-[12px] py-[22px] ${dashed ? 'border border-dashed border-outline' : 'bg-field'}`}
        >
            <Text className="font-pretendard text-[13px] text-muted">{children}</Text>
        </View>
    );
}

function MoreButton({ open, onPress }: { open: boolean; onPress: () => void }) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            onPress={onPress}
            className="h-[40px] flex-row items-center justify-center gap-[4px] rounded-[12px] border border-outline bg-surface active:bg-field"
        >
            <Text className="font-pretendard text-[12px] text-body">{open ? '접기' : '더보기'}</Text>
            <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={12} color={colors.body} />
        </Pressable>
    );
}

function StepLabel({ step, children, active }: { step: number; children: string; active: boolean }) {
    return (
        <View className="flex-row items-center gap-[7px]">
            <View className={`h-[18px] w-[18px] items-center justify-center rounded-full ${active ? 'bg-brand' : 'bg-[#9FE8D6]'}`}>
                <Text className="font-pretendard-bold text-[11px] text-white">{step}</Text>
            </View>
            <Text className={`font-pretendard-bold text-[14px] ${active ? 'text-ink' : 'text-faint'}`}>{children}</Text>
        </View>
    );
}

/** 의료진 관리: 연결된 의료진, 수락 대기 요청, 의료진 검색·연결 요청 */
export default function MyDoctorsView() {
    const insets = useSafeAreaInsets();
    const queryClient = useQueryClient();
    const [expanded, setExpanded] = useState({ approved: false, pending: false });

    const [hospitalQuery, setHospitalQuery] = useState('');
    const [settledKeyword, setSettledKeyword] = useState('');
    const [hospital, setHospital] = useState<CareHospital | null>(null);
    const [doctor, setDoctor] = useState<DoctorSearchItem | null>(null);
    const [doctorOpen, setDoctorOpen] = useState(false);

    const care = useQuery({
        queryKey: CARE_KEY,
        queryFn: ({ signal }) => getCareContextApi(signal),
        retry: shouldRetry,
    });

    const keyword = hospitalQuery.trim();
    const searchingHospitals = Boolean(keyword) && hospital === null;
    const canSearchHospitals = searchingHospitals && settledKeyword === keyword;

    useEffect(() => {
        if (!searchingHospitals) return;
        const timer = setTimeout(() => setSettledKeyword(keyword), 250);
        return () => clearTimeout(timer);
    }, [keyword, searchingHospitals]);

    const hospitalList = useQuery({
        queryKey: ['care-hospitals', canSearchHospitals ? keyword : ''],
        queryFn: ({ signal }) => searchCareHospitalsApi(keyword, signal),
        enabled: canSearchHospitals,
        staleTime: 5 * 60_000,
        retry: shouldRetry,
    });

    const matches = hospitalList.data ?? [];

    // 의료진 조회는 검색어에 매칭된 목록이 아니라 사용자가 선택한 병원의 ID로 실행합니다.
    const doctors = useQuery({
        queryKey: ['my-doctors', hospital?.id],
        queryFn: ({ signal }) => getHospitalDoctorsApi(hospital!.id, signal),
        enabled: hospital !== null,
        retry: shouldRetry,
    });
    const hospitalDoctors = doctors.data ?? [];

    const request = useMutation({
        mutationFn: ({ pregnancyId, doctorId }: { pregnancyId: number; doctorId: number }) =>
            requestCareApi(pregnancyId, doctorId),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: CARE_KEY });
            showToast('연결 요청을 보냈어요');
            resetSearch();
        },
        onError: (error) => showToast(error.message),
    });

    function resetSearch() {
        setHospitalQuery('');
        setHospital(null);
        setDoctor(null);
        setDoctorOpen(false);
    }

    function onChangeQuery(text: string) {
        setHospitalQuery(text);
        setHospital(null);
        setDoctor(null);
        setDoctorOpen(false);
    }

    function selectHospital(item: CareHospital) {
        setHospital(item);
        setHospitalQuery(item.hospital_name);
        setDoctor(null);
    }

    function submit() {
        const pregnancy = care.data?.pregnancies[0];
        if (!doctor) return showToast('담당 의사를 선택해 주세요.');
        if (!pregnancy) return showToast('진행 중인 임신이 있어야 연결을 요청할 수 있어요.');
        request.mutate({ pregnancyId: pregnancy.id, doctorId: doctor.id });
    }

    function renderBody(): ReactNode {
        if (care.isPending) return <Loading />;
        if (care.isError || !care.data) {
            return (
                <ErrorComponent
                    message={care.error?.message ?? '의료진 정보를 불러오지 못했어요.'}
                    onRetry={() => void care.refetch()}
                />
            );
        }

        const approved = care.data.requests.filter((item) => item.status === 'APPROVED');
        const pending = care.data.requests.filter((item) => item.status === 'PENDING');
        const shownApproved = expanded.approved ? approved : approved.slice(0, PREVIEW_COUNT);
        const shownPending = expanded.pending ? pending : pending.slice(0, PREVIEW_COUNT);
        const hospitalChosen = hospital !== null;

        const renderRow = (item: CareRequest, isPending: boolean) => (
            <View
                key={item.id}
                className={
                    isPending
                        ? 'h-[64px] flex-row items-center gap-[12px] rounded-[12px] border border-line-strong bg-surface pl-[7px] pr-[8px]'
                        : 'h-[62px] flex-row items-center gap-[12px] rounded-[12px] bg-field pl-[10px] pr-[8px]'
                }
            >
                <Avatar name={item.doctor_name} pending={isPending} />
                <View className="flex-1">
                    <Text numberOfLines={1} className="font-pretendard-bold text-[14px] text-ink">
                        {item.doctor_name}
                    </Text>
                    <Text numberOfLines={1} className="mt-[3px] font-pretendard text-[11px] text-muted">
                        {isPending
                            ? `${item.doctor_hospital} · ${formatShort(item.requested_at)} 요청`
                            : `${item.doctor_hospital} · ${formatFull(item.approved_at)} 연결`}
                    </Text>
                </View>
                {!isPending && (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${item.doctor_name} 연결 해제`}
                        // 서버에 연결 해제 API 가 아직 없습니다.
                        onPress={() => showToast('연결 해제는 준비 중이에요.')}
                        className="h-[32px] justify-center rounded-full border border-[#F3C1C1] bg-surface px-[13px] active:bg-[#FFF2F2]"
                    >
                        <Text className="font-pretendard-semibold text-[12px] text-[#E2453D]">해제</Text>
                    </Pressable>
                )}
            </View>
        );

        return (
            <ScrollView
                refreshControl={<PullToRefresh />}
                contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 + insets.bottom }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <Section
                    title="의료진 전체 보기"
                    badge={`연결됨 ${approved.length}`}
                    description="나와 연결된 의료진을 한눈에 확인할 수 있어요."
                >
                    {shownApproved.map((item) => renderRow(item, false))}
                    {approved.length === 0 && <Empty>연결된 의료진이 없어요.</Empty>}
                    {approved.length > PREVIEW_COUNT && (
                        <MoreButton open={expanded.approved} onPress={() => setExpanded((s) => ({ ...s, approved: !s.approved }))} />
                    )}
                </Section>

                <Section
                    title="수락 대기 중인 요청"
                    badge={`대기 ${pending.length}`}
                    description="내가 보낸 요청 중 아직 수락 대기 중인 요청이에요."
                >
                    {shownPending.map((item) => renderRow(item, true))}
                    {pending.length === 0 && <Empty dashed>대기 중인 요청이 없어요.</Empty>}
                    {pending.length > PREVIEW_COUNT && (
                        <MoreButton open={expanded.pending} onPress={() => setExpanded((s) => ({ ...s, pending: !s.pending }))} />
                    )}
                </Section>

                <View className="rounded-[16px] border border-line-strong bg-surface px-[16px] pb-[16px] pt-[20px]">
                    <Text className="font-pretendard-bold text-[17px] text-ink">의료진 검색</Text>
                    <Text className="mt-[6px] font-pretendard text-[12px] text-body">
                        병원을 검색하고 담당 의사를 선택해 연결 요청을 보내요.
                    </Text>

                    <View className="mt-[16px]">
                        <StepLabel step={1} active>
                            병원 검색
                        </StepLabel>
                        <View className="mt-[10px] h-[48px] flex-row items-center gap-[10px] rounded-[12px] border border-outline bg-field px-[14px]">
                            <Ionicons name="search-outline" size={18} color={colors.body} />
                            <TextInput
                                value={hospitalQuery}
                                onChangeText={onChangeQuery}
                                placeholder="병원 이름 또는 주소를 입력해 주세요"
                                maxLength={100}
                                placeholderTextColor={colors.placeholder}
                                returnKeyType="search"
                                autoCorrect={false}
                                className="flex-1 font-pretendard text-[14px] text-ink"
                            />
                        </View>

                        {searchingHospitals && (
                            <View className="mt-[8px] max-h-[260px] overflow-hidden rounded-[12px] border border-outline bg-surface">
                                {hospitalList.isPending ? (
                                    <Text className="px-[14px] py-[14px] font-pretendard text-[13px] text-muted">병원 목록을 불러오는 중이에요…</Text>
                                ) : hospitalList.isError ? (
                                    <Text className="px-[14px] py-[14px] font-pretendard text-[13px] text-muted">
                                        병원 목록을 불러오지 못했어요.
                                    </Text>
                                ) : matches.length === 0 ? (
                                    <Text className="px-[14px] py-[14px] font-pretendard text-[13px] text-muted">
                                        일치하는 병원이 없어요.
                                    </Text>
                                ) : (
                                    <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled">
                                        {matches.map((item) => (
                                            <Pressable
                                                key={item.id}
                                                accessibilityRole="button"
                                                onPress={() => selectHospital(item)}
                                                className="border-b border-line px-[14px] py-[11px] active:bg-field"
                                            >
                                                <Text numberOfLines={1} className="font-pretendard-semibold text-[14px] text-ink">
                                                    {item.hospital_name}
                                                </Text>
                                                <Text numberOfLines={1} className="mt-[2px] font-pretendard text-[11px] text-muted">
                                                    {item.hospital_address}
                                                </Text>
                                            </Pressable>
                                        ))}
                                    </ScrollView>
                                )}
                            </View>
                        )}
                    </View>

                    <View className="mt-[18px]">
                        <StepLabel step={2} active={hospitalChosen}>
                            담당 의사 선택
                        </StepLabel>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityState={{ disabled: !hospitalChosen || hospitalDoctors.length === 0, expanded: doctorOpen }}
                            disabled={!hospitalChosen || hospitalDoctors.length === 0}
                            onPress={() => setDoctorOpen((open) => !open)}
                            className={`mt-[10px] h-[48px] flex-row items-center justify-between rounded-[12px] border border-outline px-[14px] ${hospitalChosen ? 'bg-surface' : 'bg-field'}`}
                        >
                            <Text
                                numberOfLines={1}
                                className={`flex-1 font-pretendard text-[14px] ${doctor ? 'text-ink' : 'text-placeholder'}`}
                            >
                                {doctor
                                    ? doctor.doctor_name
                                    : !hospitalChosen
                                      ? '병원을 먼저 선택해 주세요'
                                      : doctors.isFetching
                                        ? '의료진을 불러오는 중…'
                                        : doctors.isError
                                          ? '의료진 조회 실패'
                                          : hospitalDoctors.length
                                            ? '담당 의사를 선택해 주세요'
                                            : '연결 가능한 의료진이 없어요'}
                            </Text>
                            <Ionicons name={doctorOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.faint} />
                        </Pressable>
                        {doctorOpen && (
                            <View className="mt-[8px] overflow-hidden rounded-[12px] border border-outline bg-surface">
                                {hospitalDoctors.map((item) => (
                                    <Pressable
                                        key={item.id}
                                        accessibilityRole="button"
                                        onPress={() => {
                                            setDoctor(item);
                                            setDoctorOpen(false);
                                        }}
                                        className="border-b border-line px-[14px] py-[13px] active:bg-field"
                                    >
                                        <Text className={`font-pretendard text-[14px] ${doctor?.id === item.id ? 'text-brand-deep' : 'text-ink'}`}>
                                            {item.doctor_name}
                                        </Text>
                                    </Pressable>
                                ))}
                            </View>
                        )}
                    </View>

                    <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ disabled: !doctor || request.isPending }}
                        disabled={!doctor || request.isPending}
                        onPress={submit}
                        className={`mt-[16px] h-[48px] items-center justify-center rounded-full ${doctor ? 'bg-brand-deep active:opacity-80' : 'bg-disabled'}`}
                    >
                        <Text className="font-pretendard-bold text-[14px] text-white">
                            {request.isPending ? '요청 중…' : '연결 요청 보내기'}
                        </Text>
                    </Pressable>
                </View>

                <HelpBanner />
            </ScrollView>
        );
    }

    return (
        <View className="flex-1 items-center bg-white">
            <View className="flex-1 bg-white" style={{ width: '100%', maxWidth: layout.maxWidth, paddingTop: insets.top }}>
                <AppHeader title="연결된 의료진" />
                {renderBody()}
                <Toast />
            </View>
        </View>
    );
}
