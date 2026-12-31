import AsyncStorage from '@react-native-async-storage/async-storage';
import { DelaGothicOne_400Regular } from '@expo-google-fonts/dela-gothic-one/400Regular';
import { FamiljenGrotesk_500Medium } from '@expo-google-fonts/familjen-grotesk/500Medium';
import { FamiljenGrotesk_700Bold } from '@expo-google-fonts/familjen-grotesk/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { SKY, categoryArt } from './src/art';
import { Data, INK, YELLOW, categories, daysToRecap, entriesOf, fmt, parseData, total, unit } from './src/data';
import { Recap } from './src/Recap';
import { clearReminderTap, scheduleReminder, useReminderTap } from './src/reminder';
import { BackupSheet, CategorySheet, Commit, EntrySheet } from './src/Sheet';
import { BODY, BOLD, Button, DISPLAY } from './src/ui';

const KEY = 'retrospectiva-v1';

export default function App() {
  const [fonts, fontError] = useFonts({ DelaGothicOne_400Regular, FamiljenGrotesk_500Medium, FamiljenGrotesk_700Bold });
  return <SafeAreaProvider><StatusBar style="dark" />{fonts || fontError ? <Home /> : <View style={s.screen} />}</SafeAreaProvider>;
}

function Home() {
  const inset = useSafeAreaInsets();
  const [data, setData] = useState<Data | null>(null);
  const [broken, setBroken] = useState(false);
  const [thisYear, setThisYear] = useState(() => new Date().getFullYear());
  const [year, setYear] = useState(thisYear);
  const [open, setOpen] = useState<string | null>(null);
  const [panel, setPanel] = useState<'recap' | 'category' | 'backup' | null>(null);
  const [toast, setToast] = useState<{ message: string; before?: Data } | null>(null);
  const [today, setToday] = useState(() => new Date().toDateString());
  const [reminderOff, setReminderOff] = useState(false);
  const tap = useReminderTap();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    // Unreadable data is left untouched: showing an empty app would let the next save overwrite it.
    AsyncStorage.getItem(KEY).then(t => setData(t ? parseData(t) : { entries: [], cats: [] })).catch(() => setBroken(true));
  }, []);
  const remind = (ask: boolean) => scheduleReminder(ask).then(ok => setReminderOff(!ok)).catch(() => setReminderOff(true));
  useEffect(() => { remind(false); }, []);
  useEffect(() => {
    if (tap === null || !data) return;
    // The notice may be tapped days later, already in January, so its own date says which year it is about.
    const about = new Date(tap).getFullYear();
    clearReminderTap(); setOpen(null); setYear(about);
    setPanel(data.entries.some(e => e.year === about) ? 'recap' : null);
  }, [tap, data]);
  useEffect(() => {
    // An app left open over New Year moves on to the new year when it comes back.
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') return;
      setToday(new Date().toDateString()); // Refreshes the countdown.
      remind(false);
      const y = new Date().getFullYear();
      if (y === thisYear) return;
      setThisYear(y);
      if (!open && !panel) setYear(v => (v === thisYear ? y : v));
    });
    return () => sub.remove();
  }, [thisYear, open, panel]);

  const say = (message: string, before?: Data) => {
    clearTimeout(timer.current); setToast({ message, before });
    timer.current = setTimeout(() => setToast(null), 6000);
  };
  const store = async (next: Data) => {
    try { await AsyncStorage.setItem(KEY, JSON.stringify(next)); setData(next); return true; } catch { return false; }
  };
  const commit: Commit = async (next, message) => {
    const before = data!;
    const ok = await store(next);
    if (ok) { say(message, before); if (!before.entries.length) remind(true); }
    return ok;
  };
  const undo = async () => { if (toast?.before) say((await store(toast.before)) ? 'Desfeito' : 'Não consegui desfazer'); };

  const cats = data ? categories(data) : [];
  const any = !!data?.entries.some(e => e.year === year);
  const wait = daysToRecap(year, new Date(today));
  const cat = cats.find(c => c.id === open);
  const bar = toast && <View accessibilityLiveRegion="polite" style={[s.toast, { bottom: inset.bottom + 16 }]}>
    <Text style={s.toastText}>{toast.message}</Text>{toast.before && <Button label="Desfazer" color={INK} style={s.undo} onPress={undo} />}
  </View>;
  const common = { data: data!, commit };

  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: inset.bottom + 90 }}>
        <View style={[s.header, { paddingTop: inset.top + 16 }]}>
          <View style={[s.sky, { top: inset.top }]}><SvgXml xml={SKY} width="100%" height="100%" preserveAspectRatio="xMidYMin slice" /></View>
          <Text accessibilityRole="header" style={s.title}>Retrospectiva do ano</Text>
          <View style={s.years}>
            <Button kind="plain" label="‹" hint="Ano anterior" style={s.arrow} onPress={() => setYear(year - 1)} />
            <Text adjustsFontSizeToFit numberOfLines={1} style={s.year}>{year}</Text>
            <Button kind="plain" label={year < thisYear ? '›' : ''} hint="Próximo ano" disabled={year >= thisYear} style={s.arrow} onPress={() => setYear(year + 1)} />
          </View>
          {wait > 0 ? <View style={[s.play, s.playOff, s.wait]}>
            <Text style={s.waitText}>Retrospectiva em 28 de dezembro</Text>
            <Text style={s.waitDays}>{wait === 1 ? 'Falta 1 dia' : `Faltam ${wait} dias`}</Text>
          </View> : <Button label="Ver minha retrospectiva" disabled={!any} color={any ? undefined : INK} style={[s.play, !any && s.playOff]} onPress={() => setPanel('recap')} />}
          {reminderOff && any && wait > 0 && <Button kind="plain" label="Ativar o aviso do dia 28" onPress={() => remind(true).then(() => undefined)} />}
          {broken ? <Text style={s.hint}>Não consegui ler seus registros. Eles continuam no celular. Feche o app e abra de novo.</Text>
            : data && !any && <Text style={s.hint}>Toque numa categoria para fazer o primeiro registro do ano.</Text>}
        </View>
        {cats.map(c => {
          const q = total(entriesOf(data!, c.id, year)), ink = { color: c.ink };
          return (
            <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`${c.name}, ${fmt(q)} ${unit(c, q)}. Registrar`} onPress={() => { setToast(null); setOpen(c.id); }}
              style={({ pressed }) => [s.band, { backgroundColor: c.bg }, pressed && { opacity: 0.8 }]}>
              <View style={s.bandArt}><SvgXml xml={categoryArt(c)} width={140} height={140} /></View>
              <View style={s.bandText}>
                <Text style={[s.bandName, ink]}>{c.name}</Text><Text style={[s.bandNum, ink]}>{fmt(q)}</Text><Text style={[s.bandName, ink]}>{unit(c, q)}</Text>
              </View>
              <View style={s.plus}><View style={s.plusH} /><View style={s.plusV} /></View>
            </Pressable>
          );
        })}
        {data && <View style={s.foot}>
          <Button kind="outline" label="Criar outra categoria" onPress={() => setPanel('category')} />
          <Button kind="plain" label="Cópia de segurança" onPress={() => setPanel('backup')} />
        </View>}
      </ScrollView>
      {!open && !panel && bar}
      {data && cat && <EntrySheet key={cat.id + year} {...common} cat={cat} year={year} onClose={() => setOpen(null)} toast={bar} />}
      {data && panel === 'category' && <CategorySheet {...common} onClose={() => setPanel(null)} />}
      {data && panel === 'backup' && <BackupSheet {...common} onClose={() => setPanel(null)} />}
      {data && panel === 'recap' && <Recap data={data} year={year} onClose={() => setPanel(null)} />}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: YELLOW },
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  sky: { position: 'absolute', left: 0, right: 0, height: 220 },
  title: { fontFamily: DISPLAY, fontSize: 20, lineHeight: 28, color: INK },
  years: { flexDirection: 'row', alignItems: 'center', marginTop: 18, marginBottom: 14 },
  year: { flex: 1, textAlign: 'center', fontFamily: DISPLAY, fontSize: 88, lineHeight: 108, letterSpacing: -4, color: INK },
  arrow: { width: 44, paddingHorizontal: 0 },
  play: { minHeight: 60, borderRadius: 30 }, playOff: { backgroundColor: '#d9ac20' },
  wait: { alignItems: 'center', justifyContent: 'center', paddingVertical: 10 },
  waitText: { fontFamily: BOLD, fontSize: 17, color: INK }, waitDays: { fontFamily: BODY, fontSize: 15, color: INK },
  hint: { fontFamily: BODY, fontSize: 16, lineHeight: 22, color: INK, marginTop: 12 },
  band: { flexDirection: 'row', alignItems: 'center', minHeight: 128, paddingHorizontal: 20, paddingVertical: 12, overflow: 'hidden' },
  bandArt: { position: 'absolute', right: 58, top: -6, opacity: 0.28 }, bandText: { flex: 1 },
  bandName: { fontFamily: BODY, fontSize: 17, lineHeight: 23 }, bandNum: { fontFamily: DISPLAY, fontSize: 44, lineHeight: 54 },
  plus: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  plusH: { position: 'absolute', width: 16, height: 3, backgroundColor: INK }, plusV: { position: 'absolute', width: 3, height: 16, backgroundColor: INK },
  foot: { padding: 20, gap: 10 },
  toast: { position: 'absolute', left: 16, right: 16, minHeight: 60, borderRadius: 16, backgroundColor: INK, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 18, paddingRight: 8, paddingVertical: 6 },
  toastText: { flex: 1, fontFamily: BOLD, fontSize: 16, color: '#fff' }, undo: { backgroundColor: YELLOW },
});
