import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
    dayOfMonth, formatDayTitle, formatMonthDay, getConditionOption, getSymptomLabel,
    joinSymptomLabels, weekdayShort, withSubjectParticle,
} from '@/lib/protected/symptom/symptom';
import type { SymptomDetailResponseDTO, SymptomNeighborDTO } from '@/types/symptom/symptom.type';

import ConditionIcon from './ConditionIcon';
import SymptomButton from './SymptomButton';
import { common, fonts, palette } from './symptomStyles';

interface DetailWeekCardProps {
    detail: SymptomDetailResponseDTO;
    isToday: boolean;
    onPressRecord: (id: number) => void;
    onEdit: () => void;
    onList: () => void;
}

/** 상세 아래쪽 카드: 이번 주 컨디션, 이전·다음 기록, 반복 증상 안내, 버튼 */
export default function DetailWeekCard({ detail, isToday, onPressRecord, onEdit, onList }: DetailWeekCardProps) {
    const weekStart = detail.week[0]?.date;
    const top = detail.week_top_symptom;

    return (
        <View style={common.card}>
            <Text style={common.sectionTitle}>이번 주 컨디션</Text>
            {weekStart ? (
                <Text style={common.caption}>
                    {formatMonthDay(weekStart)} ~ {formatMonthDay(detail.record_date)} 기록이에요.
                </Text>
            ) : null}
            <View style={styles.week}>
                {detail.week.map((day) => {
                    const selected = day.date === detail.record_date;
                    return (
                        <View key={day.date} style={[styles.day, selected && styles.daySelected]}>
                            <Text style={[styles.weekday, selected && styles.activeText]}>{weekdayShort(day.date)}</Text>
                            {day.condition ? (
                                <ConditionIcon condition={day.condition} size={22} />
                            ) : (
                                <View accessibilityLabel="기록 없음" style={styles.noRecord} />
                            )}
                            <Text style={[styles.dayNumber, selected && styles.activeText]}>{dayOfMonth(day.date)}</Text>
                        </View>
                    );
                })}
            </View>

            <Text style={[common.subTitle, styles.heading]}>다른 기록 보기</Text>
            <Neighbor neighbor={detail.previous} icon="chevron-back" emptyText="이전 기록이 없어요" onPress={onPressRecord} />
            <Neighbor neighbor={detail.next} icon="chevron-forward" emptyText="다음 기록이 아직 없어요" onPress={onPressRecord} />

            {top && top.count > 0 ? (
                <View style={styles.tip}>
                    <Text style={styles.tipTitle}>
                        {withSubjectParticle(getSymptomLabel(top.type))} 이번 주 {top.count}번 기록됐어요
                    </Text>
                    <Text style={styles.tipBody}>증상이 반복되면 다음 진료 때 의료진에게 이 기록을 함께 보여 주세요.</Text>
                </View>
            ) : null}

            <View style={styles.buttons}>
                {detail.writable ? <SymptomButton label="증상 기록 수정하기" onPress={onEdit} /> : null}
                <SymptomButton label="목록으로 돌아가기" variant="outline" onPress={onList} />
            </View>
        </View>
    );
}

interface NeighborProps {
    neighbor: SymptomNeighborDTO | null;
    icon: 'chevron-back' | 'chevron-forward';
    emptyText: string;
    onPress: (id: number) => void;
}

/** 이전·다음 기록 한 줄. 기록이 없으면 안내 문구만 보여 줍니다. */
function Neighbor({ neighbor, icon, emptyText, onPress }: NeighborProps) {
    if (!neighbor) {
        return (
            <View style={[styles.neighbor, styles.neighborEmpty]}>
                <Ionicons name={icon} size={14} color={palette.faint} />
                <Text style={styles.emptyText}>{emptyText}</Text>
            </View>
        );
    }
    return (
        <Pressable
            accessibilityRole="button"
            onPress={() => onPress(neighbor.id)}
            className="active:opacity-70"
            style={styles.neighbor}
        >
            <Ionicons name={icon} size={14} color={palette.sub} />
            <ConditionIcon condition={neighbor.condition} size={24} />
            <View style={styles.neighborText}>
                <Text style={styles.neighborDate}>{formatDayTitle(neighbor.record_date)}</Text>
                <Text numberOfLines={1} style={styles.neighborSub}>
                    {getConditionOption(neighbor.condition).label} · {joinSymptomLabels(neighbor.symptoms)}
                </Text>
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    week: { marginTop: 12, flexDirection: 'row', padding: 8, borderRadius: 16, backgroundColor: palette.yellow },
    day: {
        flex: 1,
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    daySelected: { borderColor: palette.mint, backgroundColor: palette.surface },
    weekday: { fontFamily: fonts.regular, fontSize: 10.5, color: palette.sub },
    noRecord: { width: 22, height: 22, borderRadius: 11, backgroundColor: palette.yellowTrack },
    dayNumber: { fontFamily: fonts.bold, fontSize: 12, color: palette.navy },
    activeText: { fontFamily: fonts.bold, color: palette.mintDeep },
    heading: { marginTop: 20, marginBottom: 2 },
    neighbor: {
        marginTop: 8,
        minHeight: 58,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 14,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: palette.border,
    },
    neighborEmpty: { minHeight: 46, backgroundColor: palette.box },
    emptyText: { fontFamily: fonts.regular, fontSize: 12, color: palette.faint },
    neighborText: { flex: 1 },
    neighborDate: { fontFamily: fonts.bold, fontSize: 13, color: palette.navy },
    neighborSub: { fontFamily: fonts.regular, fontSize: 11.5, color: palette.sub },
    tip: { marginTop: 16, padding: 16, gap: 6, borderRadius: 14, backgroundColor: palette.mintSoft },
    tipTitle: { fontFamily: fonts.bold, fontSize: 13, color: palette.mintDeep },
    tipBody: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 18, color: palette.body },
    buttons: { marginTop: 18, gap: 10 },
});
