import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { CategoryItem } from '../types/quiz';
import { colors, globalStyles } from '../styles';

const tones = [
  ['#FEF0C4', '#965608'], ['#D6F6ED', '#06715F'],
  ['#EDE8FF', '#6341BC'], ['#FFE3DC', '#B14330'],
];

export default function CategoryGrid({ items, onSelect, detailed = false }: {
  items: CategoryItem[];
  onSelect: (id: string) => void;
  detailed?: boolean;
}) {
  const { width, fontScale } = useWindowDimensions();
  const columns = width >= 680 && fontScale <= 1.3;
  return (
    <View style={styles.grid}>
      {items.map((item, i) => {
        const [backgroundColor, color] = tones[i % tones.length];
        return (
          <Pressable key={item.id} accessibilityRole="button"
            onPress={() => onSelect(item.id)}
            style={({ pressed }) => [globalStyles.card, styles.card, columns && styles.half,
              pressed && styles.pressed]}>
            <View style={globalStyles.row}>
              <View style={[styles.icon, { backgroundColor }]}>
                <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} color={color} size={24} />
              </View>
              <View style={styles.label}>
                <Text style={styles.title}>{item.name}</Text>
                <Text style={styles.count}>{item.questionCount} soal</Text>
              </View>
              <Ionicons name="arrow-forward" size={19} color={colors.textMuted} />
            </View>
            {detailed && <Text style={globalStyles.body}>{item.description}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  card: { width: '100%', gap: 14, justifyContent: 'center' },
  half: { flexBasis: '47%', flexGrow: 1 },
  label: { flex: 1, gap: 4 },
  icon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  count: { color: colors.textMuted, fontSize: 14 },
  pressed: { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
});
