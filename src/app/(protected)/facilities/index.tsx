import { Feather } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";

import {
    getHospitals,
    getNestepHospitals,
} from "@/api/facilities/facilities.api";
import AppHeader from "@/components/common/AppHeader";
import FilterChip from "@/components/common/FilterChip";
import PullToRefresh from '@/components/common/PullToRefresh';
import FacilityDetailsCard from "@/components/protected/facilities/FacilityDetailsCard";
import EmergencyNotice from "@/components/protected/facilities/EmergencyNotice";
import HelpBanner from "@/components/protected/facilities/HelpBanner";
import KakaoMap from "@/components/protected/facilities/KakaoMap";
import { mergeMapFacilities } from "@/lib/facilities";
import { colors } from "@/styles/tokens";
import type { FacilityFilter } from "@/types/facilities/facilities.type";

const FILTERS: { value: FacilityFilter; label: string }[] = [
    { value: "all", label: "전체" },
    { value: "delivery", label: "분만 가능" },
    { value: "nestep", label: "NESTEP" },
];

const MAP_LEGEND = [
    { label: "분만 가능", color: colors["map-delivery"] },
    { label: "NESTEP 의료진 소속", color: colors["map-nestep"] },
    { label: "두 조건 모두", color: colors["map-both"] },
];

export default function FacilitiesScreen() {
    const [legendOpen, setLegendOpen] = useState(false);
    const [mapInteracting, setMapInteracting] = useState(false);
    const [filter, setFilter] = useState<FacilityFilter>("all");
    const [selectedId, setSelectedId] = useState<number | null>(null);

    const hospitalsQuery = useQuery({
        queryKey: ["facilities", "hospitals"],
        queryFn: ({ signal }) => getHospitals(signal),
        staleTime: 5 * 60 * 1000,
        retry: false,
    });

    const nestepQuery = useQuery({
        queryKey: ["facilities", "nestep-hospitals"],
        queryFn: ({ signal }) => getNestepHospitals(signal),
        staleTime: 5 * 60 * 1000,
        retry: false,
    });

    const allFacilities = useMemo(
        () =>
            mergeMapFacilities(
                hospitalsQuery.data ?? [],
                nestepQuery.data ?? [],
            ),
        [hospitalsQuery.data, nestepQuery.data],
    );

    const facilities = useMemo(
        () =>
            allFacilities.filter((facility) => {
                if (filter === "delivery") {
                    return facility.isDeliveryHospital;
                }

                if (filter === "nestep") {
                    return facility.hasNestepDoctor;
                }

                return true;
            }),
        [allFacilities, filter],
    );

    const selected =
        facilities.find((facility) => facility.id === selectedId) ?? null;

    async function openLink(url: string) {
        try {
            await Linking.openURL(url);
        } catch {
            console.warn("연결할 앱을 열지 못했습니다.");
        }
    }

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
            <AppHeader title="주변 의료기관" />
            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ padding: 16, gap: 16 }}
                scrollEnabled={!mapInteracting}
                // 지도를 움직이는 동안에는 새로고침이 끼어들지 않게 합니다.
                refreshControl={<PullToRefresh enabled={!mapInteracting} />}
                canCancelContentTouches={false}
                keyboardShouldPersistTaps="handled"
            >
                <View className="relative z-10 flex-row items-center gap-2">
                    <View className="flex-1 flex-row flex-wrap items-center gap-2">
                        {FILTERS.map((item) => (
                            <FilterChip
                                key={item.value}
                                label={item.label}
                                selected={filter === item.value}
                                onPress={() => {
                                    setFilter(item.value);
                                    setSelectedId(null);
                                    setLegendOpen(false);
                                }}
                            />
                        ))}
                    </View>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="지도 핀 안내"
                        accessibilityState={{ expanded: legendOpen }}
                        onPress={() => setLegendOpen((open) => !open)}
                        className="h-11 w-11 shrink-0 items-center justify-center rounded-full active:bg-field"
                    >
                        <Feather name="help-circle" size={21} color={colors.ink} />
                    </Pressable>
                    {legendOpen && (
                        <View className="absolute right-0 top-full z-10 mt-2 w-[200px] max-w-full gap-2.5 rounded-xl border border-line-strong bg-surface p-3 shadow-md">
                            <Text className="font-pretendard-semibold text-[13px] text-ink">
                                지도 핀 안내
                            </Text>
                            {MAP_LEGEND.map(({ label, color }) => (
                                <View key={label} className="flex-row items-center gap-2">
                                    <Feather name="map-pin" size={16} color={color} />
                                    <Text className="font-pretendard text-[12px] text-body">{label}</Text>
                                </View>
                            ))}
                            <View className="gap-1 border-t border-line-strong pt-2">
                                <Text className="font-pretendard text-[11px] leading-4 text-body">
                                    NESTEP은 자격 승인이 완료된 의료진이 소속된 기관을 뜻해요.
                                </Text>
                                <Text className="font-pretendard-semibold text-[11px] leading-4 text-ink">
                                    방문 전 병원에 전화해 산전 진료와 분만 가능 여부를 확인해 주세요.
                                </Text>
                            </View>
                        </View>
                    )}
                </View>

                <View
                    style={{
                        height: 350,
                        flexShrink: 0,
                        width: "100%",
                        borderRadius: 16,
                        overflow: "hidden",
                        backgroundColor: colors.surface,
                    }}>
                    <KakaoMap
                        facilities={facilities}
                        selectedId={selected?.id ?? null}
                        onSelect={setSelectedId}
                        onInteractionChange={setMapInteracting}
                    />
                </View>
                <View style={{ gap: 16 }}>
                    {(hospitalsQuery.isPending || nestepQuery.isPending) && (
                        <Text style={{ color: colors.body }}>의료기관 정보를 불러오는 중입니다.</Text>
                    )}

                    {hospitalsQuery.isError && (
                        <Text style={{ color: colors.danger }}>
                            분만 가능 병원 조회: {hospitalsQuery.error.message}
                        </Text>
                    )}

                    {nestepQuery.isError && (
                        <Text style={{ color: colors.danger }}>
                            의료진 소속 병원 조회: {nestepQuery.error.message}
                        </Text>
                    )}

                    {selected ? (
                        <FacilityDetailsCard
                            facility={selected}
                            onClose={() => setSelectedId(null)}
                            onOpenLink={openLink}
                        />
                    ) : (
                        <View className="items-center gap-2 rounded-2xl border border-line-strong bg-surface px-5 py-6">
                            <Text className="font-pretendard-bold text-[14px] text-ink">
                                지도에서 병원을 선택해 주세요
                            </Text>
                            <Text className="text-center font-pretendard text-[12px] leading-5 text-muted">
                                병원 위치와 연락처를 확인할 수 있어요.
                            </Text>
                        </View>
                    )}

                    <EmergencyNotice />
                </View>

                <HelpBanner />
            </ScrollView>
        </SafeAreaView>
    );
}
