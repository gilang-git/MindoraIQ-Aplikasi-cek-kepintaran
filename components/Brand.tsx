import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../styles';

export function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <View style={styles.brand}>
      <View style={[styles.mark, inverse && styles.light]}>
        <Ionicons name="shapes" size={23} color={inverse ? colors.primary : 'white'} />
      </View>
      <Text style={[styles.name, inverse && styles.white]}>MindoraIQ</Text>
    </View>
  );
}

// The four characters share a square coordinate system, so the artwork scales as a unit.
export function PuzzleArt({ size }: { size: number }) {
  const unit = size / 100;
  return (
    <View pointerEvents="none" accessible={false} accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
      <View style={styles.orbit} />
      <View style={[styles.orbit, styles.secondOrbit]} />
      <View style={styles.puzzle}>
        {['#A4F1D9', '#FFBE99', '#B3AEFF', '#FFDD73'].map((backgroundColor, i) => (
          <View key={backgroundColor} style={[styles.tile, {
            backgroundColor, borderRadius: unit * [16, 5, 5, 16][i],
            borderBottomRightRadius: unit * [4, 16, 5, 16][i],
            borderTopLeftRadius: unit * [16, 5, 16, 16][i],
          }]}>
            <View style={[styles.eyes, { gap: unit * 3 }]}>
              {[0, 1].map(eye => (
                <View key={eye} style={[styles.eye, {
                  width: unit * 2.6, height: unit * (eye && i === 1 ? 1.4 : 5),
                }]} />
              ))}
            </View>
            {i !== 2 && <View style={[styles.smile, { borderWidth: unit * 1.25, borderTopWidth: 0 }]} />}
          </View>
        ))}
      </View>
      <Ionicons name="sparkles" size={size * 0.14} color="#FFE18D" style={styles.star} />
      <Ionicons name="sparkles" size={size * 0.1} color="#B9FAEA" style={styles.spark} />
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  mark: { width: 38, height: 38, backgroundColor: colors.primary, borderRadius: 13,
    justifyContent: 'center', alignItems: 'center' },
  light: { backgroundColor: 'white' },
  white: { color: 'white' },
  name: { fontWeight: '800', color: colors.textPrimary, fontSize: 22, letterSpacing: -0.9 },
  orbit: { position: 'absolute', width: '96%', left: '2%', height: '67%', top: '16.5%',
    borderRadius: '50%', borderWidth: 1, borderColor: '#FFFFFF50', transform: [{rotate: '28deg'}] },
  secondOrbit: { transform: [{ rotate: '-35deg' }] },
  puzzle: { width: '66%', height: '66%', top: '17%', left: '17%', flexDirection: 'row',
    flexWrap: 'wrap', justifyContent: 'space-between', alignContent: 'space-between',
    transform: [{rotate: '-12deg'}] },
  tile: { width: '49%', height: '49%', justifyContent: 'center', alignItems: 'center' },
  eyes: { flexDirection: 'row', alignItems: 'center' },
  eye: { backgroundColor: '#211D50', borderRadius: 50 },
  smile: { marginTop: '6%', width: '21%', height: '10%', borderColor: '#211D50',
    borderBottomLeftRadius: 50, borderBottomRightRadius: 50 },
  star: { position: 'absolute', top: '6%', left: '5%' },
  spark: { position: 'absolute', bottom: '11%', right: '2%' },
});
