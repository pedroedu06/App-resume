import { ReactNode, useRef, useState } from 'react';
import { Modal, ScrollView, ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BURST, SMALL_BURST, categoryArt } from './art';
import { Data, INK, MONTHS, YELLOW, categories, daysCounted, entriesOf, dayMonth, fmt, monthlyRecords, runStats, total, unit } from './data';
import { BODY, BOLD, Button, DISPLAY } from './ui';

type Story = { key: string; bg: string; ink: string; art?: string; small?: boolean; body: ReactNode };

function buildStories(data: Data, year: number): Story[] {
  const days = daysCounted(year);
  const used = categories(data).map(c => ({ c, list: entriesOf(data, c.id, year) })).map(x => ({ ...x, q: total(x.list) })).filter(x => x.q > 0);
  const out: Story[] = [{ key: 'intro', bg: YELLOW, ink: INK, art: BURST, body: <><Text style={s.h2}>Seu {year} em números</Text><Text style={s.p}>Bora ver o que você aprontou?</Text></> }];

  for (const { c, q, list } of used) {
    const ink = { color: c.ink };
    const run = c.each ? runStats(list) : null;
    if (run) {
      const rows = [
        ...(run.count > 1 ? [['Maior corrida', run.longest], ['Menor corrida', run.shortest]] as const : [['Sua corrida', run.longest]] as const).map(([k, e]) => [`${k}, ${dayMonth(e.date)}`, `${fmt(e.qty, 2)} km`]),
        ...(run.count > 1 ? [['Média por corrida', `${fmt(run.average)} km`], [`Melhor mês, ${MONTHS[run.bestMonth].toLowerCase()}`, `${fmt(run.bestMonthKm)} km`]] : []),
      ];
      out.push({ key: c.id, bg: c.bg, ink: c.ink, art: categoryArt(c), small: true, body: <>
        <Text adjustsFontSizeToFit numberOfLines={1} style={[s.num, fmt(q).length > 4 && s.numLong]}>{fmt(q)}</Text>
        <Text style={s.h2}>km em {run.count} {run.count === 1 ? 'corrida' : 'corridas'}</Text>
        <View style={s.list}>{rows.map(([k, v]) => <View key={k} style={s.sum}><Text style={s.runName}>{k}</Text><Text style={s.runValue}>{v}</Text></View>)}</View>
      </> });
      continue;
    }
    out.push({ key: c.id, bg: c.bg, ink: c.ink, art: categoryArt(c), small: c.list, body: c.list ? <>
      <Text style={[s.num, ink]}>{fmt(q)}</Text>
      <Text style={[s.h2, ink]}>{q === 1 ? 'jogo zerado' : 'jogos zerados'}</Text>
      <View style={s.list}>{list.slice(0, 6).map(e => <Text key={e.id} numberOfLines={1} style={[s.item, ink, { borderColor: c.ink }]}>{e.name}</Text>)}
        {list.length > 6 && <Text style={[s.item, ink, { borderColor: c.ink }]}>e mais {list.length - 6}</Text>}</View>
    </> : <>
      <Text style={[s.p, ink]}>{c.name}</Text>
      <Text adjustsFontSizeToFit numberOfLines={1} style={[s.num, fmt(q).length > 4 && s.numLong, ink]}>{fmt(q)}</Text>
      <Text style={[s.h2, ink]}>{unit(c, q)}</Text>
      <Text style={[s.p, ink]}>{c.fact?.(q, days)}</Text>
    </> });
  }

  const per = monthlyRecords(data, year), max = Math.max(...per);
  if (per.filter(Boolean).length > 1) {
    const best = per.indexOf(max);
    out.push({ key: 'months', bg: '#f4efe4', ink: INK, body: <>
      <Text style={s.h2}>{MONTHS[best]} foi o mês mais agitado</Text>
      <Text style={s.p}>Quantos registros você fez em cada mês.</Text>
      <View style={s.bars}>{per.map((n, i) => <View key={MONTHS[i]} style={s.bar}>
        <Text style={s.barLabel}>{MONTHS[i].slice(0, 3).toLowerCase()}</Text>
        <View style={s.barTrack}><View style={{ width: `${(n / max) * 100}%`, minWidth: 2, height: 18, borderRadius: 3, backgroundColor: i === best ? '#c81e3a' : INK }} /></View>
        <Text style={s.barCount}>{n}</Text>
      </View>)}</View>
    </> });
  }

  const top = used.filter(x => x.c.goal).sort((a, b) => b.q / b.c.goal! - a.q / a.c.goal!)[0];
  if (top) {
    const ink = { color: YELLOW };
    out.push({ key: 'mode', bg: INK, ink: YELLOW, art: categoryArt({ id: top.c.id, ink: YELLOW, pop: '#ff6a45' }), body: <>
      <Text style={[s.p, ink]}>Seu {year} foi vivido no</Text>
      <Text style={[s.mode, ink]}>{top.c.mode}</Text>
      <Text style={[s.p, ink]}>{top.c.name} foi seu destaque: {fmt(top.q)} {unit(top.c, top.q)}. Um ano forte teria umas {fmt(top.c.goal!)}.</Text>
    </> });
  }

  out.push({ key: 'summary', bg: '#ff6a45', ink: INK, art: SMALL_BURST, small: true, body: <>
    <Text style={s.h2}>Meu {year}</Text>
    <View style={s.list}>{used.slice(0, 9).map(({ c, q }) => <View key={c.id} style={s.sum}>
      <Text numberOfLines={1} style={s.sumName}>{c.name}</Text><Text style={s.sumValue}>{fmt(q)}{c.each ? ' km' : c.decimal ? ' h' : ''}</Text>
    </View>)}</View>
    <Text style={s.p}>Tira um print e manda pra galera.</Text>
  </> });
  return out;
}

export function Recap({ data, year, onClose }: { data: Data; year: number; onClose: () => void }) {
  const inset = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const [step, setStep] = useState(0);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const stories = buildStories(data, year), last = stories.length - 1;
  const go = (i: number) => scroll.current?.scrollTo({ x: (i > last ? 0 : Math.max(0, i)) * size.width });
  return (
    <Modal animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={s.fill} onLayout={e => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
        <ScrollView ref={scroll} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32}
          onScroll={e => size.width && setStep(Math.min(last, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / size.width))))}>
          {size.width > 0 && stories.map(st => {
            const art = st.small ? Math.min(size.width * 0.58, size.height * 0.26) : Math.min(size.width * 1.1, size.height * 0.5);
            return (
              <View key={st.key} style={[s.story, size, { backgroundColor: st.bg, paddingBottom: 100 + inset.bottom }]}>
                {st.art && <View style={{ position: 'absolute', top: inset.top + (st.small ? 24 : 48), right: st.small ? -18 : -size.width * 0.24 }}><SvgXml xml={st.art} width={art} height={art} /></View>}
                {st.body}
              </View>
            );
          })}
        </ScrollView>
        <View pointerEvents="none" style={[s.progress, { top: inset.top + 10 }]}>{stories.map((st, i) => <View key={st.key} style={[s.tick, i <= step && s.tickOn]} />)}</View>
        <Button label="✕" hint="Fechar" style={[s.edge, s.close, { top: inset.top + 24 }]} onPress={onClose} />
        <View pointerEvents="box-none" style={[s.nav, { bottom: inset.bottom + 20 }]}>
          {step > 0 ? <Button style={s.edge} label="Voltar" onPress={() => go(step - 1)} /> : <View />}
          <Button style={s.edge} label={step === last ? 'Ver de novo' : 'Avançar'} onPress={() => go(step + 1)} />
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: INK },
  story: { paddingHorizontal: 26, justifyContent: 'flex-end', overflow: 'hidden' },
  h2: { fontFamily: DISPLAY, fontSize: 36, lineHeight: 44, color: INK },
  mode: { fontFamily: DISPLAY, fontSize: 48, lineHeight: 56, marginTop: 4 },
  num: { fontFamily: DISPLAY, fontSize: 104, lineHeight: 122, letterSpacing: -4, color: INK }, numLong: { fontSize: 68, lineHeight: 84, letterSpacing: -2 },
  p: { fontFamily: BODY, fontSize: 20, lineHeight: 27, marginTop: 10, color: INK },
  list: { marginTop: 18 }, item: { fontFamily: BOLD, fontSize: 20, paddingVertical: 8, borderTopWidth: 2 },
  sum: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderTopWidth: 2, borderColor: INK, paddingVertical: 5 },
  sumName: { flex: 1, fontFamily: BOLD, fontSize: 20, color: INK }, sumValue: { fontFamily: DISPLAY, fontSize: 25, lineHeight: 34, color: INK },
  runName: { flex: 1, fontFamily: BOLD, fontSize: 18, color: INK }, runValue: { fontFamily: DISPLAY, fontSize: 22, lineHeight: 32, color: INK },
  bars: { marginTop: 18, gap: 5 }, bar: { flexDirection: 'row', alignItems: 'center' }, barTrack: { flex: 1 },
  barLabel: { width: 40, fontFamily: BODY, fontSize: 15, color: INK }, barCount: { width: 38, textAlign: 'right', fontFamily: BODY, fontSize: 15, color: INK },
  progress: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', gap: 4 },
  tick: { flex: 1, height: 5, borderRadius: 3, backgroundColor: '#ffffff80', borderWidth: 1, borderColor: '#17110b80' }, tickOn: { backgroundColor: INK, borderColor: '#fff' },
  edge: { borderWidth: 1.5, borderColor: '#ffffff73' },
  close: { position: 'absolute', right: 14, width: 48, paddingHorizontal: 0 },
  nav: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between' },
});
