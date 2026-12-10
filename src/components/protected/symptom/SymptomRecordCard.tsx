import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDotDate, getConditionOption, getSymptomLabel, weekdayShort } from '@/lib/protected/symptom/symptom';
import type { SymptomListItemDTO } from '@/types/symptom/symptom.type';

import ConditionIcon from './ConditionIcon';
import IntensityBar from './IntensityBar';
import { fonts, palette } from './symptomStyles';

interface SymptomRecordCardProps {
    item: SymptomListItemDTO;
    isToday: boolean;
    onPress: () => void;
}

/** 날짜별 증상 기록 카드. 오늘 기록은 민트색 테두리로 강조합니다. */
export default function SymptomRecordCard({ item, isToday, onPress }: SymptomRecordCardProps) {
    const condition = getConditionOption(item.condition);
    const intensity = item.average_intensity === null ? null : Math.floor(item.average_intensity + 0.5);

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityHint="증상 기록 상세 보기"
            onPress={onPress}
            className="active:opacity-70"
            style={[styles.card, isToday && styles.today]}
        >
            {/* 왼쪽: 날짜와 컨디션 */}
            <View style={styles.dateColumn}>
                <Text style={[styles.date, isToday && styles.dateToday]}>{formatDotDate(item.record_date)}</Text>
                <Text style={styles.weekday}>{weekdayShort(item.record_date)}요일</Text>
                <View style={styles.icon}>
                    <ConditionIcon condition={item.condition} size={24} />
                </View>
                <Text style={styles.condition}>{condition.label}</Text>
            </View>
            <View style={styles.divider} />
            {/* 가운데: 증상, 메모, 강도 */}
            <View style={styles.main}>
                <View style={styles.tags}>
                    {item.symptoms.length === 0 ? (
                        <Text style={[styles.tag, styles.tagEmpty]}>증상 없음</Text>
                    ) : (
                        item.symptoms.map((symptom) => (
                            <Text key={symptom.type} style={styles.tag}>{getSymptomLabel(symptom.type)}</Text>
                        ))
                    )}
                </View>
                {item.memo ? <Text numberOfLines={1} style={styles.memo}>{item.memo}</Text> : null}
                <View style={styles.intensityRow}>
                    <Text style={styles.intensityLabel}>증상 강도</Text>
                    <IntensityBar value={intensity ?? 0} />
                    <Text style={styles.intensityValue}>{intensity ?? '-'} / 5</Text>
                </View>
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: palette.border,
        backgroundColor: palette.surface,
    },
    today: { borderWidth: 2, borderColor: palette.mint, backgroundColor: palette.mintSoft },
    dateColumn: { width: 58, alignItems: 'center' },
    date: { fontFamily: fonts.bold, fontSize: 17, color: palette.navy },
    dateToday: { color: palette.mintDeep },
    weekday: { fontFamily: fonts.regular, fontSize: 11, color: palette.faint },
    icon: { marginTop: 4 },
    condition: { marginTop: 2, fontFamily: fonts.bold, fontSize: 11, color: palette.navy },
    divider: { width: 1, alignSelf: 'stretch', marginHorizontal: 8, backgroundColor: palette.border },
    main: { flex: 1, gap: 7, paddingRight: 4 },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    tag: {
        overflow: 'hidden',
        paddingHorizontal: 9,
        paddingVertical: 3,
        borderRadius: 11,
        backgroundColor: palette.mintSoft,
        fontFamily: fonts.bold,
        fontSize: 11,
        color: palette.mintDeep,
    },
    tagEmpty: { backgroundColor: palette.background, color: palette.sub },
    memo: { fontFamily: fonts.regular, fontSize: 12, color: palette.body },
    intensityRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    intensityLabel: { fontFamily: fonts.regular, fontSize: 10.5, color: palette.faint },
    intensityValue: { marginLeft: 'auto', fontFamily: fonts.bold, fontSize: 12, color: palette.navy },
});
