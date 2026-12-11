import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
    getCareContextApi,
    getMyDashboardApi,
    updateProfileApi,
    uploadProfileImageApi,
} from '@/api/user/user.api';
import { logoutApi } from '@/api/auth/auth.api';
import { getNotifications, NOTIFICATION_KEY } from '@/api/user/notification.api';
import ErrorComponent from '@/components/common/ErrorComponent';
import Loading from '@/components/common/Loading';
import PullToRefresh from '@/components/common/PullToRefresh';
import EndPregnancySection from '@/components/protected/my/EndPregnancySection';
import { formatPhone } from '@/lib/format';
import { shouldRetry } from '@/lib/query';
import type { ProfileEditPayload } from '@/types/user/user.type';
import { colors, layout } from '@/styles/tokens';

const DASHBOARD_KEY = ['my-dashboard'];
const NICKNAME_PATTERN = /^[가-힣A-Za-z0-9]{2,10}$/;
const PHONE_PATTERN = /^[0-9]{10,11}$/;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
/** 가입 방법별 이름과 배지 색 */
const PROVIDERS: Record<string, { name: string; background: string; color: string }> = {
    KAKAO: { name: '카카오', background: colors.banner, color: '#191600' },
    NAVER: { name: '네이버', background: '#03C75A', color: '#FFFFFF' },
    GOOGLE: { name: '구글', background: '#4285F4', color: '#FFFFFF' },
};

const onlyDigits = (value: string) => value.replace(/\D/g, '');

const formatDate = (value: string | null) => (value ? value.slice(0, 10).replaceAll('-', '.') : '—');

function Label({ children }: { children: string }) {
    return <Text className="mb-[12px] font-pretendard-bold text-[15px] text-ink">{children}</Text>;
}

/** 수정할 수 없는 항목 */
function ReadOnlyField({ value }: { value: string }) {
    return (
        <View className="h-[48px] justify-center rounded-[12px] border border-outline bg-field px-[16px]">
            <Text className="font-pretendard text-[15px] text-muted">{value}</Text>
        </View>
    );
}

interface MenuCardProps {
    title: string;
    description: string;
    badge?: string;
    onPress: () => void;
}

function MenuCard({ title, description, badge, onPress }: MenuCardProps) {
    return (
        <Pressable
            accessibilityRole="button"
            onPress={onPress}
            className="h-[76px] flex-row items-center gap-[10px] rounded-[14px] border border-outline px-[16px] active:bg-field"
        >
            <View className="flex-1">
                <View className="flex-row items-center gap-[6px]">
                    <Text className="font-pretendard-bold text-[15px] text-ink">{title}</Text>
                    {badge ? (
                        <View className="rounded-[4px] bg-mint px-[6px] py-[3px]">
                            <Text className="font-pretendard-semibold text-[10.5px] text-brand-deep">{badge}</Text>
                        </View>
                    ) : null}
                </View>
                <Text numberOfLines={1} className="mt-[7px] font-pretendard text-[11.5px] text-body">
                    {description}
                </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
        </Pressable>
    );
}

/** 마이페이지: 프로필·회원 정보 수정과 보호자/산모/의료진 관리 메뉴 */
export default function MyPageView() {
    const insets = useSafeAreaInsets();
    const queryClient = useQueryClient();
    // 홈의 "우리 아이 케어팀 > 전체보기"는 ?scroll=bottom 으로 들어와 화면 맨 아래를 보여 줍니다.
    const { scroll } = useLocalSearchParams<{ scroll?: string }>();
    const scrollRef = useRef<ScrollViewInstance>(null);

    function handleContentSizeChange() {
        if (scroll !== 'bottom') return;
        scrollRef.current?.scrollToEnd({ animated: true });
        // 한 번만 이동하고, 다음에 같은 링크로 들어오면 다시 이동하도록 파라미터를 지웁니다.
        router.setParams({ scroll: undefined });
    }

    const dashboard = useQuery({
        queryKey: DASHBOARD_KEY,
        queryFn: ({ signal }) => getMyDashboardApi(signal),
        retry: shouldRetry,
    });
    // 의료진 수는 보조 정보이므로 실패해도 화면은 그대로 보여 줍니다.
    const care = useQuery({
        queryKey: ['care-context'],
        queryFn: ({ signal }) => getCareContextApi(signal),
        retry: false,
    });

    // 알림 화면 1쪽과 같은 키를 써서 캐시를 공유합니다. 개수는 보조 정보라 실패하면 표시하지 않습니다.
    const notifications = useQuery({
        queryKey: [...NOTIFICATION_KEY, 1],
        queryFn: ({ signal }) => getNotifications(1, signal),
        retry: false,
    });
    const unreadCount = notifications.data?.items.filter((item) => !item.read).length ?? 0;
    const unreadBadge = unreadCount > 0 ? `새 알림 ${unreadCount}${notifications.data?.has_more ? '+' : ''}` : undefined;

    const profile = dashboard.data?.profile;
    // 입력 중인 값만 보관하고, 건드리지 않은 칸은 서버 값을 그대로 보여 줍니다.
    const [edits, setEdits] = useState<{ nickname?: string; phone?: string; photoUri?: string }>({});
    const nickname = edits.nickname ?? profile?.user_nickname ?? '';
    const phone = edits.phone ?? formatPhone(profile?.user_phone ?? '');
    const setNickname = (value: string) => setEdits((current) => ({ ...current, nickname: value }));
    const setPhone = (value: string) => setEdits((current) => ({ ...current, phone: value }));
    const [leaveOpen, setLeaveOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [toast, setToast] = useState('');
    const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    const showToast = useCallback((message: string) => {
        setToast(message);
        clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(''), 2000);
    }, []);
    useEffect(() => () => clearTimeout(toastTimer.current), []);

    const profileChanged =
        profile !== undefined &&
        (nickname.trim() !== profile.user_nickname || onlyDigits(phone) !== onlyDigits(profile.user_phone));
    const dirty = profileChanged || edits.photoUri !== undefined;

    // 고른 사진과 바뀐 회원 정보를 "완료"에서 한 번에 저장합니다.
    const saveMutation = useMutation({
        mutationFn: async (values: { photoUri?: string; profile?: ProfileEditPayload }) => {
            if (values.photoUri) await uploadProfileImageApi(values.photoUri);
            if (values.profile) await updateProfileApi(values.profile);
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY });
            setEdits({});
            showToast('저장되었어요');
        },
        onError: (error) => showToast(error.message),
    });

    async function handleLogout() {
        if (loggingOut) return;
        setLoggingOut(true);
        // 토큰을 지우고 로그아웃 상태로 바뀌면 루트 레이아웃이 로그인 화면으로 보냅니다.
        await logoutApi();
        // 다음에 로그인하는 사람에게 이전 회원의 정보가 보이지 않도록 캐시를 비웁니다.
        queryClient.clear();
    }

    function save() {
        if (!dirty || saveMutation.isPending) return;
        const trimmed = nickname.trim();
        const digits = onlyDigits(phone);
        if (profileChanged) {
            if (!NICKNAME_PATTERN.test(trimmed)) {
                showToast('닉네임은 한글·영문·숫자 2~10자로 입력해 주세요.');
                return;
            }
            if (!PHONE_PATTERN.test(digits)) {
                showToast('휴대폰 번호를 확인해 주세요.');
                return;
            }
        }
        saveMutation.mutate({
            photoUri: edits.photoUri,
            profile: profileChanged ? { user_nickname: trimmed, user_phone: digits } : undefined,
        });
    }

    function cancel() {
        setEdits({});
        if (dirty) showToast('변경 내용을 취소했어요');
        else if (router.canGoBack()) router.back();
        else router.replace('/');
    }

    async function pickPhoto() {
        if (saveMutation.isPending) return;
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
            });
            if (result.canceled) return;
            const asset = result.assets[0];
            const type = asset.mimeType ?? 'image/jpeg';
            if (!IMAGE_TYPES.includes(type) || (asset.fileSize ?? 0) > MAX_IMAGE_BYTES) {
                showToast('5MB 이하의 JPG·PNG·WEBP 사진을 선택해 주세요.');
                return;
            }
            setEdits((current) => ({ ...current, photoUri: asset.uri }));
        } catch {
            showToast('사진을 불러오지 못했어요.');
        }
    }

    function renderBody(): ReactNode {
        if (dashboard.isPending) return <Loading />;
        if (dashboard.isError || !dashboard.data || !profile) {
            return (
                <ErrorComponent
                    message={dashboard.error?.message ?? '마이페이지를 불러오지 못했어요.'}
                    onRetry={() => void dashboard.refetch()}
                />
            );
        }

        const { guardians, linked, pregnancies, user_profile_image_url: imageUrl } = dashboard.data;
        const ongoing = pregnancies.find((item) => item.active);
        const approvedGuardians = guardians.filter((item) => item.approved).length;
        const pendingGuardians = guardians.length - approvedGuardians;
        const doctors = care.data?.requests.filter((item) => item.status === 'APPROVED').length ?? 0;
        const provider = PROVIDERS[profile.user_provider];
        const providerColor = provider?.color ?? colors.ink;

        return (
            <ScrollView
                ref={scrollRef}
                refreshControl={<PullToRefresh />}
                onContentSizeChange={handleContentSizeChange}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: 40 + insets.bottom }}
            >
                <View className="items-center pt-[32px]">
                    <View className="h-[104px] w-[104px]">
                        <View className="h-[104px] w-[104px] overflow-hidden rounded-full border-[2.5px] border-brand bg-mint p-[2px]">
                            {edits.photoUri ?? imageUrl ? (
                                <Image
                                    source={{ uri: edits.photoUri ?? imageUrl ?? undefined }}
                                    contentFit="cover"
                                    style={{ width: '100%', height: '100%', borderRadius: 999 }}
                                />
                            ) : (
                                <View className="flex-1 items-center justify-center rounded-full bg-mint">
                                    <Ionicons name="person" size={44} color={colors['brand-deep']} />
                                </View>
                            )}
                        </View>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="프로필 사진 변경"
                            disabled={saveMutation.isPending}
                            onPress={() => void pickPhoto()}
                            className="absolute bottom-0 right-[-4px] h-[34px] w-[34px] items-center justify-center rounded-full border-[2.5px] border-surface bg-[#13284D] active:opacity-70"
                        >
                            <Ionicons name="camera-outline" size={15} color="#fff" />
                        </Pressable>
                    </View>
                    <Text className="mt-[18px] font-pretendard-bold text-[19px] text-ink">{profile.user_nickname}</Text>
                    <Text className="mt-[10px] font-pretendard text-[13px] text-body">
                        {profile.user_name} · {formatPhone(profile.user_phone)}
                    </Text>
                    {ongoing?.days != null && (
                        <View className="mt-[9px] rounded-full bg-mint px-[10px] py-[4px]">
                            <Text className="font-pretendard-bold text-[11px] text-brand-deep">
                                임신 {Math.floor(ongoing.days / 7)}주 {ongoing.days % 7}일 · 예정일 {formatDate(ongoing.due_date)}
                            </Text>
                        </View>
                    )}
                </View>

                <View className="px-[20px] pt-[26px]">
                    <Label>닉네임</Label>
                    <TextInput
                        value={nickname}
                        onChangeText={setNickname}
                        maxLength={10}
                        autoCapitalize="none"
                        autoCorrect={false}
                        placeholder="닉네임"
                        placeholderTextColor={colors.placeholder}
                        className="h-[50px] rounded-[12px] border border-outline px-[16px] font-pretendard text-[15px] text-ink"
                    />

                    <View className="mt-[28px]">
                        <Label>이름(실명)</Label>
                        <ReadOnlyField value={profile.user_name} />
                    </View>

                    <View className="mt-[30px]">
                        <Label>휴대폰 번호</Label>
                        <TextInput
                            value={phone}
                            onChangeText={(value) => setPhone(formatPhone(value))}
                            keyboardType="phone-pad"
                            maxLength={13}
                            placeholder="010-0000-0000"
                            placeholderTextColor={colors.placeholder}
                            className="h-[50px] rounded-[12px] border border-outline px-[16px] font-pretendard text-[16px] text-ink"
                        />
                    </View>

                    <View className="mt-[30px]">
                        <Label>이메일</Label>
                        <ReadOnlyField value={profile.user_email} />
                    </View>

                    <View className="mt-[28px]">
                        <Label>가입 방법</Label>
                        <View
                            className="h-[27px] flex-row items-center gap-[8px] self-start rounded-full px-[13px] pl-[11px]"
                            style={{ backgroundColor: provider?.background ?? colors.field }}
                        >
                            <View className="h-[7px] w-[7px] rounded-full" style={{ backgroundColor: providerColor }} />
                            <Text className="font-pretendard-bold text-[13px]" style={{ color: providerColor }}>
                                {provider ? `${provider.name} 계정으로 가입` : profile.user_provider}
                            </Text>
                        </View>
                    </View>

                    <View className="mt-[30px]">
                        <Label>가입일</Label>
                        <ReadOnlyField value={formatDate(profile.user_created_at)} />
                    </View>

                    <View className="mt-[30px] gap-[13px]">
                        <MenuCard
                            title="보호자 관리"
                            description={`연결된 보호자 ${approvedGuardians}명 · 초대와 요청을 관리해요`}
                            badge={pendingGuardians > 0 ? `새 요청 ${pendingGuardians}` : undefined}
                            onPress={() => router.push('/my/my-guardians' as Href)}
                        />
                        <MenuCard
                            title="연결된 산모 관리"
                            description={`연결된 산모 ${linked.length}명 · 연결 상태와 공유 정보를 관리해요`}
                            onPress={() => router.push('/my/my-pregnancies' as Href)}
                        />
                        <MenuCard
                            title="의료진 관리"
                            description={
                                care.isPending
                                    ? '연결된 의료진을 확인하고 있어요'
                                    : care.isError
                                      ? '연결된 의료진을 불러오지 못했어요'
                                      : `연결된 의료진 ${doctors}명 · 병원과 담당 의사를 관리해요`
                            }
                            onPress={() => router.push('/my/my-doctors' as Href)}
                        />
                        <MenuCard
                            title="알림 모아보기"
                            description="받은 알림을 한곳에서 확인해요"
                            badge={unreadBadge}
                            onPress={() => router.push('/notifications')}
                        />
                    </View>

                    <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ disabled: loggingOut, busy: loggingOut }}
                        disabled={loggingOut}
                        onPress={() => void handleLogout()}
                        className={`mt-[30px] h-[50px] flex-row items-center justify-center gap-[8px] rounded-full border border-outline bg-surface active:bg-field ${loggingOut ? 'opacity-50' : ''}`}
                    >
                        <Ionicons name="log-out-outline" size={18} color={colors.body} />
                        <Text className="font-pretendard-bold text-[15px] text-body">{loggingOut ? '로그아웃 중...' : '로그아웃'}</Text>
                    </Pressable>

                    <View className="mt-[40px] flex-row flex-wrap items-center justify-center gap-[8px]">
                        <Text className="font-pretendard text-[12px] text-muted">더 이상 NESTEP을 이용하지 않으시나요?</Text>
                        <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setLeaveOpen(true)}>
                            <Text className="font-pretendard-semibold text-[12px] text-body underline">회원 탈퇴</Text>
                        </Pressable>
                    </View>

                    {ongoing ? (
                        <EndPregnancySection
                            key={ongoing.id}
                            pregnancyId={ongoing.id}
                            onExpanded={() => scrollRef.current?.scrollToEnd({ animated: true })}
                            onEnded={() => showToast('임신을 종료했어요')}
                        />
                    ) : null}
                </View>
            </ScrollView>
        );
    }

    return (
        <View className="flex-1 items-center bg-white">
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1, width: '100%', maxWidth: layout.maxWidth }}
            >
                <View className="flex-1 bg-surface" style={{ paddingTop: insets.top }}>
                    <View className="h-[58px] flex-row items-center justify-between border-b border-line-strong px-[20px]">
                        <Pressable accessibilityRole="button" hitSlop={8} onPress={cancel} className="w-[40px]">
                            <Text className="font-pretendard text-[15px] text-muted">취소</Text>
                        </Pressable>
                        <Text accessibilityRole="header" className="font-pretendard-bold text-[16px] text-ink">
                            마이페이지
                        </Text>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityState={{ disabled: !dirty }}
                            hitSlop={8}
                            onPress={save}
                            className="w-[40px] items-end"
                        >
                            <Text
                                className={`text-[15px] ${dirty ? 'font-pretendard-bold text-brand-deep' : 'font-pretendard text-disabled'}`}
                            >
                                {saveMutation.isPending ? '저장중' : '완료'}
                            </Text>
                        </Pressable>
                    </View>
                    {renderBody()}

                    {toast ? (
                        <View pointerEvents="none" className="absolute bottom-[40px] left-0 right-0 items-center px-[20px]">
                            <View className="rounded-full bg-[#1D2530]/90 px-[18px] py-[11px]">
                                <Text className="font-pretendard text-[13px] text-white">{toast}</Text>
                            </View>
                        </View>
                    ) : null}
                </View>
            </KeyboardAvoidingView>

            <Modal transparent animationType="fade" visible={leaveOpen} onRequestClose={() => setLeaveOpen(false)}>
                <Pressable
                    onPress={() => setLeaveOpen(false)}
                    className="flex-1 items-center justify-center bg-scrim"
                >
                    <Pressable className="w-[296px] rounded-[18px] bg-surface px-[20px] pb-[18px] pt-[26px]">
                        <Text className="text-center font-pretendard-bold text-[17px] text-ink">정말 탈퇴하시겠어요?</Text>
                        <Text className="mt-[10px] text-center font-pretendard text-[13px] leading-[20px] text-body">
                            탈퇴하면 기록된 임신 정보와 연결된 보호자·산모·의료진 정보가 모두 삭제돼요.
                        </Text>
                        <View className="mt-[22px] flex-row gap-[8px]">
                            <Pressable
                                accessibilityRole="button"
                                onPress={() => setLeaveOpen(false)}
                                className="h-[46px] flex-1 items-center justify-center rounded-[12px] bg-field"
                            >
                                <Text className="font-pretendard-semibold text-[15px] text-body">취소</Text>
                            </Pressable>
                            <Pressable
                                accessibilityRole="button"
                                onPress={() => {
                                    setLeaveOpen(false);
                                    // 서버에 회원 탈퇴 API 가 아직 없어 안내만 합니다.
                                    showToast('앱에서는 아직 탈퇴할 수 없어요. 고객센터로 문의해 주세요.');
                                }}
                                className="h-[46px] flex-1 items-center justify-center rounded-[12px] bg-danger"
                            >
                                <Text className="font-pretendard-semibold text-[15px] text-white">탈퇴하기</Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>
        </View>
    );
}
