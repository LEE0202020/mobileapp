import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getPosts } from '@/api/community/communityFeed.api';
import { getPregnancyHomeApi } from '@/api/pregnancies/pregnancy-home.api';
import { getCareContextApi, getMyDashboardApi } from '@/api/user/user.api';
import PullToRefresh from '@/components/common/PullToRefresh';
import HelpBanner from '@/components/protected/facilities/HelpBanner';
import GuardianReadOnlyBanner from '@/components/protected/GuardianReadOnlyBanner';
import HomeHeader from '@/components/protected/my/HomeHeader';
import { useGuardianView } from '@/hooks/pregnancy/useGuardianView';
import { useCountUp } from '@/hooks/use-count-up';
import { calendarDayHref, kstDateKey } from '@/lib/calendar/date';
import { getBabyMessage } from '@/lib/protected/pregnancy/baby-message';
import { guideArticles } from '@/lib/protected/pregnancy-guide/guide-articles';
import { shouldRetry } from '@/lib/query';
import { colors, layout } from '@/styles/tokens';
import type { PostFeedItemResponse } from '@/types/community/communityFeed.type';
import type { PregnancyHomeDTO } from '@/types/pregnancy/pregnancy-home.type';

const babyImage = require('@/assets/images/pregnancy/home-baby.png');
const statImages = {
    symptom: require('@/assets/images/pregnancy/stat-symptom.png'),
    record: require('@/assets/images/pregnancy/stat-record.png'),
    schedule: require('@/assets/images/pregnancy/stat-schedule.png'),
};
const journeyImage = require('@/assets/images/pregnancy/journey.png');
const careImages = {
    doctor: require('@/assets/images/pregnancy/care-doctor.png'),
    guardian: require('@/assets/images/pregnancy/care-guardian.png'),
};
/** 가족 이미지는 아래쪽이 무거워 보여 원 안에서 살짝 올립니다. */
const guardianLift = { transform: [{ translateY: -2 }] };

const POPULAR_COUNT = 3;
/** 인기글을 고르기 위해 서버에서 한 번에 가져올 글 수 */
const POPULAR_POOL = 30;
const GUIDE_COUNT = 3;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const go = (href: string) => router.push(href as Href);

/**
 * 좋아요가 가장 많은 글부터 고르고, 좋아요 수가 같으면 나중에 생성된 글을 먼저 보여 줍니다.
 * (최고 좋아요 글이 4개 이상이면 그중 가장 최근 3개가 됩니다.)
 */
function pickPopularPosts(items: PostFeedItemResponse[]): PostFeedItemResponse[] {
    return [...items]
        .sort(
            (a, b) =>
                b.likeCount - a.likeCount ||
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
                b.id - a.id,
        )
        .slice(0, POPULAR_COUNT);
}

const dotDate = (value: string) => value.slice(0, 10).replaceAll('-', '.');

function scheduleDate(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${month}.${day} (${WEEKDAYS[date.getDay()]})`;
}

function daysUntil(dueDate: string): number {
    const today = new Date();
    const due = new Date(`${dueDate.slice(0, 10)}T00:00:00`);
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return Math.max(0, Math.round((due.getTime() - start.getTime()) / 86_400_000));
}

function Card({ children }: { children: ReactNode }) {
    return <View className="rounded-[20px] bg-surface px-[16px] pb-[20px] pt-[24px]">{children}</View>;
}

function SectionHeader({ title, onMore }: { title: string; onMore?: () => void }) {
    return (
        <View className="flex-row items-center justify-between">
            <Text className="font-pretendard-bold text-[17px] text-ink">{title}</Text>
            {onMore && (
                <Pressable accessibilityRole="link" hitSlop={8} onPress={onMore}>
                    <Text className="font-pretendard-bold text-[12px] text-brand-deep">전체 보기 ›</Text>
                </Pressable>
            )}
        </View>
    );
}

function IconCircle({ name, size = 44, color = colors['brand-deep'], bg = colors.mint }: {
    name: keyof typeof Ionicons.glyphMap;
    size?: number;
    color?: string;
    bg?: string;
}) {
    return (
        <View className="items-center justify-center rounded-full" style={{ width: size, height: size, backgroundColor: bg }}>
            <Ionicons name={name} size={size * 0.45} color={color} />
        </View>
    );
}

function Stat({ image, imageSize = 30, bg, label, value, onPress }: {
    image: number;
    imageSize?: number;
    bg: string;
    label: string;
    value: number | null;
    onPress: () => void;
}) {
    return (
        <Pressable accessibilityRole="button" onPress={onPress} className="flex-1 items-center gap-[6px] active:opacity-70">
            <View className="h-[42px] w-[42px] items-center justify-center rounded-[12px]" style={{ backgroundColor: bg }}>
                <Image source={image} contentFit="contain" style={{ width: imageSize, height: imageSize }} />
            </View>
            <Text className="font-pretendard-medium text-[12px] text-ink">{label}</Text>
            <Text className="font-pretendard-bold text-[15px] text-ink">{value ?? '-'}</Text>
        </Pressable>
    );
}

/** "00주 0일 만나기까지 000일". 홈에 들어올 때마다 숫자가 0부터 올라갑니다. */
function MeetCountdown({ weeks, days, dday }: { weeks: number; days: number; dday: number }) {
    const progress = useCountUp();
    const count = (value: number) => Math.round(value * progress);

    return (
        <View
            accessible
            accessibilityLabel={`${weeks}주 ${days}일, 만나기까지 ${dday}일`}
            className="-mt-[4px] flex-row items-end justify-end gap-[10px] px-[24px] pb-[18px]"
        >
            <View className="items-end pb-[8px]">
                <Text className="font-pretendard-medium text-[12px] text-body">{count(weeks)}주 {count(days)}일</Text>
                <Text className="font-pretendard-bold text-[15px] text-ink">만나기까지</Text>
            </View>
            {/* 숫자 폭을 고정해 올라가는 동안 글자가 흔들리지 않게 합니다. */}
            <Text className="font-pretendard-extrabold text-[52px] leading-[56px] text-ink" style={{ fontVariant: ['tabular-nums'] }}>
                {count(dday)}
            </Text>
            <Text className="pb-[6px] font-pretendard-bold text-[16px] text-ink">일</Text>
        </View>
    );
}

function PregnancySection({ home, canWrite }: { home: PregnancyHomeDTO; canWrite: boolean }) {
    const weeks = `${home.gestational_weeks}주 ${home.gestational_days}일`;
    const progress = Math.min(100, Math.max(0, ((home.gestational_weeks * 7 + home.gestational_days) / 280) * 100));
    const next = home.upcoming_schedules[0];
    const calendar = `/pregnancies/${home.pregnancy_id}/calendar`;
    const babyNames = home.fetuses.map((fetus) => fetus.fetus_name).join(' & ');

    return (
        <>
            <View className="flex-row rounded-[20px] bg-surface px-[8px] py-[16px]">
                <Stat image={statImages.symptom} imageSize={24} bg="#FDE8EC" label="증상일지" value={home.counts.symptom_records} onPress={() => go(`/pregnancies/${home.pregnancy_id}/symptoms`)} />
                <Stat image={statImages.record} bg={colors.mint} label="병원 기록" value={home.counts.prenatal_records} onPress={() => go(`/pregnancies/${home.pregnancy_id}/records`)} />
                <Stat image={statImages.schedule} bg="#E6EEFD" label="이달 일정" value={home.counts.month_schedules} onPress={() => go(calendar)} />
            </View>

            <Card>
                <View className="flex-row items-center justify-between">
                    <Text className="font-pretendard-bold text-[17px] text-ink">우리의 40주 여정</Text>
                    {/* 보호자는 조회만 가능하므로 산모 본인에게만 수정 진입점을 보여 줍니다. */}
                    {canWrite && (
                        <Pressable
                            accessibilityRole="button"
                            hitSlop={8}
                            onPress={() => go(`/pregnancies/${home.pregnancy_id}/update`)}
                            className="flex-row items-center gap-[4px] active:opacity-70"
                        >
                            <Ionicons name="create-outline" size={14} color={colors['brand-deep']} />
                            <Text className="font-pretendard-bold text-[12px] text-brand-deep">임신 정보 수정</Text>
                        </Pressable>
                    )}
                </View>
                <Text className="mt-[18px] font-pretendard text-[12px] text-muted">
                    지금 {babyNames || '아기'}는
                </Text>
                <Text className="mt-[6px] font-pretendard-extrabold text-[21px] text-ink">{weeks} 이에요</Text>
                <View className="mx-[12px] mt-[22px]">
                    {/* 폭이 0인 칸 위에 말풍선과 동그라미를 가운데 맞춰, 진행률 위치에 정확히 놓습니다. */}
                    <View className="h-[36px] flex-row">
                        <View style={{ flex: progress }} />
                        <View className="w-0">
                            {/* 폭 0인 칸 안에서는 글자가 눌리므로, 넉넉한 폭을 절대 위치로 잡고 가운데 정렬합니다. */}
                            <View className="absolute top-0 items-center" style={{ left: -50, width: 100 }}>
                                <View className="rounded-full bg-ink px-[10px] py-[5px]">
                                    <Text numberOfLines={1} className="font-pretendard-bold text-[12px] text-white">{weeks}</Text>
                                </View>
                                <View className="h-[8px] w-[8px] bg-ink" style={{ marginTop: -4, transform: [{ rotate: '45deg' }] }} />
                            </View>
                        </View>
                        <View style={{ flex: 100 - progress }} />
                    </View>
                    <View className="mt-[2px] h-[22px] justify-center">
                        <View className="h-[5px] rounded-[3px] bg-line-strong" />
                        <View className="absolute left-0 h-[5px] rounded-[3px] bg-brand" style={{ width: `${progress}%` }} />
                        <View className="absolute left-0 right-0 flex-row">
                            <View style={{ flex: progress }} />
                            <View className="w-0 items-center">
                                <View className="h-[22px] w-[22px] rounded-full border-[3px] border-brand bg-surface" />
                            </View>
                            <View style={{ flex: 100 - progress }} />
                        </View>
                    </View>
                </View>
                <View className="mt-[6px] flex-row justify-between px-[4px]">
                    {['1주', '10주', '20주', '30주', '40주'].map((label) => (
                        <Text key={label} className="font-pretendard text-[10.5px] text-faint">{label}</Text>
                    ))}
                </View>
                <Pressable accessibilityRole="link" onPress={() => go('/pregnancy-guide')} className="mt-[18px] items-center">
                    <Text className="font-pretendard-bold text-[13px] text-brand-deep">주차별 가이드 보기 ›</Text>
                </Pressable>
            </Card>

            <Card>
                <SectionHeader title="다가오는 일정" onMore={() => go(calendar)} />
                {next ? (
                    <Pressable
                        accessibilityRole="button"
                        onPress={() => router.push(calendarDayHref(home.pregnancy_id, kstDateKey(next.scheduled_at)))}
                        className="mt-[16px] flex-row items-center gap-[16px] active:opacity-70"
                    >
                        <View className="h-[62px] w-[62px] items-center justify-center rounded-full bg-mint">
                            <Image source={statImages.schedule} contentFit="contain" style={{ width: 44, height: 44 }} />
                        </View>
                        <View className="flex-1">
                            <Text numberOfLines={1} className="font-pretendard-bold text-[16px] text-ink">{next.title}</Text>
                            <Text numberOfLines={1} className="mt-[6px] font-pretendard-bold text-[12px] text-ink">
                                일정 예정일 {scheduleDate(next.scheduled_at)}
                                {next.place ? ` · ${next.place}` : ''}
                            </Text>
                            <Text className="mt-[6px] font-pretendard text-[11px] text-muted">
                                이 달의 일정 {home.counts.month_schedules}건
                            </Text>
                        </View>
                    </Pressable>
                ) : (
                    <View className="mt-[16px] items-center rounded-[14px] bg-[#F3F5F4] py-[24px]">
                        <Text className="font-pretendard text-[13px] text-muted">예정된 일정이 없어요.</Text>
                    </View>
                )}
            </Card>
        </>
    );
}

function EmptyPregnancySection() {
    const perks: { image: number; title: string; desc: string; bg: string }[] = [
        { image: journeyImage, title: '40주 여정', desc: '주차별 아기 성장과 몸의 변화를 알려 드려요', bg: colors.mint },
        { image: statImages.schedule, title: '다가오는 일정', desc: '검진·초음파 일정을 미리 챙겨 드려요', bg: colors.mint },
        { image: careImages.guardian, title: '우리 아이 케어팀', desc: '보호자·담당 의료진과 기록을 함께 볼 수 있어요', bg: '#ECEBFC' },
    ];
    return (
        <>
            <Card>
                <Text className="font-pretendard-bold text-[17px] text-ink">나의 임신 프로필</Text>
                <View className="mt-[22px] items-center">
                    <IconCircle name="add" size={80} color={colors.brand} />
                    <Text className="mt-[24px] font-pretendard-bold text-[17px] text-ink">아직 등록된 임신 정보가 없어요</Text>
                    <Text className="mt-[10px] text-center font-pretendard text-[13px] leading-[21px] text-muted">
                        임신 정보를 등록하면 주차별 정보와{'\n'}검진 일정을 한눈에 볼 수 있어요.
                    </Text>
                    <Pressable
                        accessibilityRole="button"
                        onPress={() => go('/pregnancies/new')}
                        className="mt-[24px] h-[48px] w-full items-center justify-center rounded-full bg-brand active:opacity-80"
                    >
                        <Text className="font-pretendard-bold text-[15px] text-white">+ 임신 등록하기</Text>
                    </Pressable>
                </View>
            </Card>
            <Card>
                <Text className="font-pretendard-bold text-[17px] text-ink">임신을 등록하면 이런 걸 볼 수 있어요</Text>
                <View className="mt-[18px] gap-[16px]">
                    {perks.map((perk) => (
                        <View key={perk.title} className="flex-row items-center gap-[14px]">
                            <View className="h-[44px] w-[44px] items-center justify-center rounded-full" style={{ backgroundColor: perk.bg }}>
                                <Image
                                    source={perk.image}
                                    contentFit="contain"
                                    style={[{ width: 32, height: 32 }, perk.image === careImages.guardian && guardianLift]}
                                />
                            </View>
                            <View className="flex-1">
                                <Text className="font-pretendard-bold text-[14px] text-ink">{perk.title}</Text>
                                <Text className="mt-[4px] font-pretendard text-[11.5px] text-muted">{perk.desc}</Text>
                            </View>
                        </View>
                    ))}
                </View>
            </Card>
        </>
    );
}

function CareTeamCard() {
    const dashboard = useQuery({ queryKey: ['my-dashboard'], queryFn: ({ signal }) => getMyDashboardApi(signal), retry: shouldRetry });
    const care = useQuery({ queryKey: ['care-context'], queryFn: ({ signal }) => getCareContextApi(signal), retry: false });

    const guardians = (dashboard.data?.guardians ?? []).filter((item) => item.approved);
    const doctors = (care.data?.requests ?? []).filter((item) => item.status === 'APPROVED');
    const members = [
        ...guardians.map((item) => ({ key: `g${item.id}`, name: item.name, role: '보호자', mom: false })),
        ...doctors.map((item, index) => ({ key: `d${item.id ?? index}`, name: item.doctor_name, role: item.doctor_hospital || '담당 의료진', mom: true })),
    ];

    return (
        <Card>
            <SectionHeader title="우리 아이 케어팀" onMore={() => go('/my?scroll=bottom')} />
            <View className="mt-[16px] gap-[14px]">
                {members.length === 0 && (
                    <View className="items-center rounded-[14px] bg-[#F3F5F4] py-[22px]">
                        <Text className="font-pretendard text-[13px] text-muted">연결된 보호자와 의료진이 없어요.</Text>
                    </View>
                )}
                {members.slice(0, 3).map((member) => (
                    <Pressable
                        key={member.key}
                        accessibilityRole="button"
                        onPress={() => go(member.mom ? '/my/my-doctors' : '/my/my-guardians')}
                        className="flex-row items-center gap-[12px] active:opacity-70"
                    >
                        <View
                            className="h-[42px] w-[42px] items-center justify-center rounded-full"
                            style={{ backgroundColor: member.mom ? colors.mint : '#ECEBFC' }}
                        >
                            <Image
                                source={member.mom ? careImages.doctor : careImages.guardian}
                                contentFit="contain"
                                style={[{ width: 28, height: 28 }, !member.mom && guardianLift]}
                            />
                        </View>
                        <View className="flex-1">
                            <Text numberOfLines={1} className="font-pretendard-bold text-[13px] text-ink">{member.name}</Text>
                            <Text numberOfLines={1} className="mt-[3px] font-pretendard text-[11px] text-muted">{member.role}</Text>
                        </View>
                    </Pressable>
                ))}
            </View>
        </Card>
    );
}

function PopularPosts() {
    const query = useQuery({
        queryKey: ['home-popular-posts'],
        queryFn: ({ signal }) => getPosts({ category: 'all', sort: 'popular', page: 1, size: POPULAR_POOL }, signal),
        retry: shouldRetry,
    });
    const posts = pickPopularPosts(query.data?.items ?? []);

    return (
        <Card>
            <Text className="font-pretendard-bold text-[17px] text-ink">이런 글이 인기있어요</Text>
            <Text className="mt-[6px] font-pretendard text-[12px] text-muted">다른 산모들의 관심사를 한눈에</Text>
            <View className="mt-[20px] gap-[14px]">
                {query.isPending && <Text className="py-[24px] text-center font-pretendard text-[13px] text-muted">불러오는 중이에요.</Text>}
                {query.isError && (
                    <Pressable onPress={() => void query.refetch()} className="items-center py-[24px]">
                        <Text className="font-pretendard text-[13px] text-muted">인기글을 불러오지 못했어요. 다시 시도</Text>
                    </Pressable>
                )}
                {query.isSuccess && posts.length === 0 && (
                    <Text className="py-[24px] text-center font-pretendard text-[13px] text-muted">아직 인기글이 없어요.</Text>
                )}
                {posts.map((post, index) => (
                    <Pressable
                        key={post.id}
                        accessibilityRole="button"
                        onPress={() => go(`/community/${post.id}`)}
                        className="flex-row items-center gap-[14px] active:opacity-70"
                    >
                        <View className="h-[76px] w-[76px] overflow-hidden rounded-[12px] bg-thumb">
                            {post.thumbnailUrl ? (
                                <Image source={{ uri: post.thumbnailUrl }} contentFit="cover" style={{ width: '100%', height: '100%' }} />
                            ) : (
                                <View className="flex-1 items-center justify-center">
                                    <Ionicons name="chatbubble-ellipses-outline" size={24} color={colors.faint} />
                                </View>
                            )}
                        </View>
                        <View className="min-w-0 flex-1">
                            <View className="flex-row items-center gap-[6px]">
                                <Text numberOfLines={1} className="shrink font-pretendard-bold text-[14px] text-ink">{post.title}</Text>
                                {index === 0 && <Text className="font-pretendard-bold text-[10px] text-[#F26B4B]">HOT</Text>}
                            </View>
                            <Text className="mt-[8px] font-pretendard text-[11.5px] text-faint">
                                <Text className="font-pretendard-bold text-brand-deep">{post.prefix}</Text>
                                {'  '}댓글 {post.commentCount} · 좋아요 {post.likeCount}
                            </Text>
                        </View>
                    </Pressable>
                ))}
            </View>
            <Pressable
                accessibilityRole="button"
                onPress={() => go('/community')}
                className="mt-[18px] h-[44px] items-center justify-center rounded-full border border-outline bg-surface active:bg-field"
            >
                <Text className="font-pretendard-semibold text-[13px] text-ink">더보기 ›</Text>
            </Pressable>
        </Card>
    );
}

function GuideInfo() {
    const articles = guideArticles.slice(0, GUIDE_COUNT);
    return (
        <View className="rounded-[20px] bg-surface px-[16px] pb-[12px] pt-[24px]">
            <SectionHeader title="새로 올라온 임신·지원 정보" onMore={() => go('/pregnancy-guide')} />
            <Text className="mt-[6px] font-pretendard text-[12px] text-muted">최근 업데이트된 정보와 혜택을 모았어요</Text>
            <View className="mt-[10px]">
                {articles.map((article, index) => {
                    const benefit = article.category === '지원 혜택';
                    return (
                        <Pressable
                            key={article.id}
                            accessibilityRole="button"
                            onPress={() => go(`/pregnancy-guide?id=${encodeURIComponent(article.id)}`)}
                            className={`flex-row items-center gap-[10px] py-[16px] active:opacity-70 ${index ? 'border-t border-line' : ''}`}
                        >
                            <View className="min-w-0 flex-1">
                                <View className="flex-row items-center gap-[6px]">
                                    <View className="rounded-[5px] px-[6px] py-[3px]" style={{ backgroundColor: benefit ? '#E6EEFD' : colors.mint }}>
                                        <Text className="font-pretendard-bold text-[10.5px]" style={{ color: benefit ? '#3E6FD8' : '#12A57F' }}>
                                            {article.category}
                                        </Text>
                                    </View>
                                    <Text className="font-pretendard text-[10.5px] text-faint">{article.source.name}</Text>
                                    {index === 0 && <Text className="font-pretendard-bold text-[10px] text-[#F05A5A]">NEW</Text>}
                                </View>
                                <Text numberOfLines={2} className="mt-[8px] font-pretendard-bold text-[14px] text-ink">{article.title}</Text>
                                <Text numberOfLines={2} className="mt-[6px] font-pretendard text-[11.5px] text-muted">{article.summary}</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={14} color={colors.faint} />
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
}

/** 홈: 임신 요약, 다가오는 일정, 인기글, 임신·지원 정보. pregnancyId 가 없으면 임신 정보가 없는 버전입니다. */
export default function MyHomeView({ pregnancyId: routePregnancyId }: { pregnancyId?: string }) {
    const insets = useSafeAreaInsets();
    const now = new Date();

    // 주소로 임신이 정해지면 임신 정보가 있는 화면, 없으면 임신 정보가 없는 화면입니다.
    const pregnancyId = routePregnancyId;
    const home = useQuery({
        queryKey: ['pregnancy-home', pregnancyId],
        queryFn: ({ signal }) => getPregnancyHomeApi(pregnancyId as string, signal),
        enabled: pregnancyId !== undefined,
        retry: shouldRetry,
    });

    const { canWrite } = useGuardianView(pregnancyId);

    const registered = pregnancyId !== undefined;
    const data = home.data;
    const title = registered ? (data?.fetuses.map((fetus) => fetus.fetus_name).join(' & ') || '우리 아기') : '반가워요!';
    const dday = data ? daysUntil(data.due_date) : null;
    const bubble = registered
        ? `${data?.gestational_weeks ?? ''}주차, ${getBabyMessage(data?.gestational_weeks ?? 1)}`
        : `임신 정보를 등록하면${'\n'}매주 아기 소식을 전해드릴게요!`;

    return (
        <View className="flex-1 items-center bg-canvas">
            <View className="flex-1 bg-mint-soft" style={{ width: '100%', maxWidth: layout.maxWidth }}>
                <HomeHeader pregnancyId={pregnancyId} />
                <GuardianReadOnlyBanner pregnancyId={pregnancyId} className="mx-[16px] mt-[4px]" />
                <ScrollView
                    refreshControl={<PullToRefresh />}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingTop: 12, paddingBottom: 40 + insets.bottom }}
                >
                    <View className="flex-row items-end gap-[14px] px-[24px]">
                        <View>
                            <Text className="font-pretendard-medium text-[11px] tracking-[0.5px] text-body">{MONTHS[now.getMonth()]}</Text>
                            <Text className="mt-[4px] font-pretendard-bold text-[21px] text-ink">{String(now.getDate()).padStart(2, '0')}</Text>
                        </View>
                        <Text numberOfLines={1} className="shrink font-pretendard-extrabold text-[32px] text-ink">{title}</Text>
                    </View>

                    {registered && data && (
                        <View className="mt-[12px] flex-row px-[24px]">
                            <View className="flex-row items-center gap-[6px] rounded-full bg-surface px-[12px] py-[6px]">
                                <Ionicons name="calendar-outline" size={13} color={colors['brand-deep']} />
                                <Text className="font-pretendard-semibold text-[12px] text-ink">예정일 {dotDate(data.due_date)}</Text>
                            </View>
                        </View>
                    )}

                    <View className="mt-[4px] h-[310px]">
                        <View className="absolute left-1/2 top-[20px] h-[272px] w-[272px] rounded-full bg-white/35" style={{ marginLeft: -136 }} />
                        <View className="absolute left-1/2 top-[50px] h-[212px] w-[212px] rounded-full bg-white/75" style={{ marginLeft: -106 }} />
                        <View
                            className="absolute left-1/2 top-[59px] h-[194px] w-[194px] items-center justify-center overflow-hidden rounded-full"
                            style={{ marginLeft: -97 }}
                        >
                            <Image source={babyImage} contentFit="contain" accessibilityLabel="아기 캐릭터" style={{ width: 194, height: 194 }} />
                        </View>
                        <View className="absolute right-[16px] top-0 items-center">
                            <View className="max-w-[210px] rounded-[14px] bg-brand px-[14px] py-[9px]">
                                <Text className="text-center font-pretendard-semibold text-[13px] leading-[18px] text-white">{bubble}</Text>
                            </View>
                            <View className="mr-[62px] h-[14px] w-[14px] self-end rounded-[2px] bg-brand" style={{ marginTop: -7, transform: [{ rotate: '45deg' }] }} />
                        </View>
                    </View>

                    {registered && data && (
                        <MeetCountdown weeks={data.gestational_weeks} days={data.gestational_days} dday={dday ?? 0} />
                    )}

                    <View className="gap-[16px] px-[16px]">
                        {!registered && <EmptyPregnancySection />}
                        {registered && home.isError && (
                            <Pressable onPress={() => void home.refetch()} className="items-center rounded-[20px] bg-surface py-[28px]">
                                <Text className="font-pretendard text-[13px] text-muted">
                                    {home.error.message} 다시 시도
                                </Text>
                            </Pressable>
                        )}
                        {data && (
                            <>
                                <PregnancySection home={data} canWrite={canWrite} />
                                {/* 케어팀은 내 정보라서 산모의 홈에서는 숨깁니다. */}
                                {canWrite && <CareTeamCard />}
                            </>
                        )}
                        <PopularPosts />
                        <GuideInfo />
                        <HelpBanner />
                    </View>
                </ScrollView>

                {/* 스크롤해도 오른쪽 아래(푸터 바로 위)에 떠 있는 바로가기 버튼 */}
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="주변 산부인과 찾기"
                    onPress={() => router.push('/facilities')}
                    className="absolute bottom-[16px] right-[16px] h-[84px] w-[84px] items-center justify-center rounded-full bg-brand active:opacity-80"
                    style={{
                        shadowColor: '#000',
                        shadowOpacity: 0.15,
                        shadowRadius: 6,
                        shadowOffset: { width: 0, height: 2 },
                        elevation: 4,
                    }}
                >
                    <Ionicons name="map-outline" size={24} color="#FFFFFF" />
                    <Text className="mt-[4px] text-center font-pretendard-bold text-[11px] leading-[14px] text-white">
                        {'주변 산부인과\n찾기'}
                    </Text>
                </Pressable>
            </View>
        </View>
    );
}
