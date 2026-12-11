import { StyleSheet, Text, View } from 'react-native';

import { CONDITION_OPTIONS, getConditionOption, getSymptomLabel } from '@/lib/protected/symptom/symptom';
import type { SymptomSummaryResponseDTO } from '@/types/symptom/symptom.type';

import ConditionIcon from './ConditionIcon';
import IntensityBar from './IntensityBar';
import SymptomButton from './SymptomButton';
import { common, fonts, palette } from './symptomStyles';

interface SymptomMonthSummaryProps {
    month: number;
    summary: SymptomSummaryResponseDTO | undefined;
    /** 제목 아래 설명 */
    caption?: string;
    /** 없으면 기록하기 버튼을 숨깁니다. */
    onRecord?: () => void;
}

/** 상위 증상 막대의 진하기 (1위가 가장 진함) */
const RANK_OPACITY = [1, 0.65, 0.5, 0.4];

/** "N월 증상 요약" 카드: 기록한 날, 평균 컨디션·강도, 자주 나타난 증상, 컨디션 분포 */
export default function SymptomMonthSummary({ month, summary, caption = '이번 달 기록을 모아서 보여드려요', onRecord }: SymptomMonthSummaryProps) {
    const recordedDays = summary?.recorded_days ?? 0;
    const averageCondition = summary?.average_condition ?? null;
    const averageIntensity = summary?.average_intensity ?? null;
    const top = summary?.top_symptoms ?? [];
    const maxTop = top[0]?.count ?? 1;
    const counts = CONDITION_OPTIONS.map((option) => summary?.condition_distribution[option.value] ?? 0);
    const maxCount = Math.max(...counts);
    const highlighted = maxCount > 0 ? counts.indexOf(maxCount) : -1;

    return (
        <View style={common.card}>
            <Text style={common.sectionTitle}>{month}월 증상 요약</Text>
            <Text style={common.caption}>{caption}</Text>

            {/* 노란색 요약 상자 */}
            <View style={styles.yellow}>
                <View style={styles.statRow}>
                    <View style={styles.stat}>
                        <Text style={common.caption}>기록한 날</Text>
                        <Text style={styles.days}>
                            {recordedDays}<Text style={styles.unit}> 일</Text>
                        </Text>
                    </View>
                    <View style={styles.stat}>
                        <Text style={common.caption}>평균 컨디션</Text>
                        <View style={styles.average}>
                            <View style={averageCondition ? undefined : styles.dim}>
                                <ConditionIcon condition={averageCondition ?? 'NORMAL'} size={24} />
                            </View>
                            <Text style={styles.averageLabel}>
                                {averageCondition ? getConditionOption(averageCondition).label : '-'}
                            </Text>
                        </View>
                    </View>
                </View>
                <Text style={[common.caption, styles.intensityTitle]}>평균 증상 강도</Text>
                <View style={styles.intensityRow}>
                    <IntensityBar value={averageIntensity ?? 0} segmentWidth={30} emptyColor={palette.yellowTrack} />
                    <Text style={styles.intensityValue}>{averageIntensity ?? '-'} / 5</Text>
                </View>
            </View>

            {/* 자주 나타난 증상 */}
            <View style={styles.headingRow}>
                <Text style={common.subTitle}>자주 나타난 증상</Text>
                {top.length > 0 && <Text style={styles.topLabel}>TOP {top.length}</Text>}
            </View>
            {top.length === 0 ? (
                <Text style={styles.emptyBox}>기록이 쌓이면 자주 나타난 증상을 알려드려요</Text>
            ) : (
                top.map((item, index) => (
                    <View key={item.type} style={styles.rankRow}>
                        <Text style={[styles.rank, index === 0 && styles.rankFirst]}>{index + 1}</Text>
                        <Text numberOfLines={1} style={styles.rankName}>{getSymptomLabel(item.type)}</Text>
                        <View style={styles.rankTrack}>
                            <View
                                style={[
                                    styles.rankFill,
                                    { width: `${(item.count / maxTop) * 100}%`, opacity: RANK_OPACITY[index] ?? 0.4 },
                                ]}
                            />
                        </View>
                        <Text style={styles.rankCount}>{item.count}회</Text>
                    </View>
                ))
            )}

            {/* 컨디션 분포 */}
            <View style={styles.headingRow}>
                <Text style={common.subTitle}>컨디션 분포</Text>
            </View>
            <View style={styles.distribution}>
                {CONDITION_OPTIONS.map((option, index) => (
                    <View key={option.value} style={[styles.cell, index === highlighted && styles.cellActive]}>
                        <View style={recordedDays > 0 ? undefined : styles.dim}>
                            <ConditionIcon condition={option.value} size={24} />
                        </View>
                        <Text style={[styles.cellCount, index === highlighted && styles.cellCountActive]}>
                            {counts[index]}일
                        </Text>
                    </View>
                ))}
            </View>

            {onRecord ? (
                <View style={styles.button}>
                    <SymptomButton label="＋ 오늘 증상 기록하기" onPress={onRecord} />
                </View>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    yellow: { marginTop: 12, padding: 16, borderRadius: 16, backgroundColor: palette.yellow },
    statRow: { flexDirection: 'row' },
    stat: { flex: 1 },
    days: { marginTop: 4, fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, color: palette.navy },
    unit: { fontSize: 13 },
    average: { marginTop: 4, height: 30, flexDirection: 'row', alignItems: 'center', gap: 8 },
    averageLabel: { fontFamily: fonts.bold, fontSize: 15, color: palette.navy },
    dim: { opacity: 0.45 },
    intensityTitle: { marginTop: 12 },
    intensityRow: { marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    intensityValue: { fontFamily: fonts.bold, fontSize: 16, color: palette.navy },
    headingRow: {
        marginTop: 20,
        marginBottom: 10,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    topLabel: { fontFamily: fonts.bold, fontSize: 11, color: palette.mintDeep },
    emptyBox: {
        overflow: 'hidden',
        paddingVertical: 21,
        paddingHorizontal: 12,
        borderRadius: 12,
        backgroundColor: palette.box,
        textAlign: 'center',
        fontFamily: fonts.regular,
        fontSize: 11.5,
        color: palette.faint,
    },
    rankRow: { height: 30, flexDirection: 'row', alignItems: 'center' },
    rank: { width: 18, fontFamily: fonts.bold, fontSize: 12, color: palette.faint },
    rankFirst: { color: palette.mintDeep },
    rankName: { width: 60, fontFamily: fonts.medium, fontSize: 12.5, color: palette.body },
    rankTrack: { flex: 1, height: 7, borderRadius: 4, overflow: 'hidden', backgroundColor: palette.track },
    rankFill: { height: 7, borderRadius: 4, backgroundColor: palette.mint },
    rankCount: { width: 38, textAlign: 'right', fontFamily: fonts.bold, fontSize: 12, color: palette.navy },
    distribution: { flexDirection: 'row', gap: 6 },
    cell: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 12, backgroundColor: palette.box },
    cellActive: { backgroundColor: palette.mintSoft },
    cellCount: { fontFamily: fonts.bold, fontSize: 11.5, color: palette.navy },
    cellCountActive: { color: palette.mintDeep },
    button: { marginTop: 20 },
});
