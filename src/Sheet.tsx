import { ReactNode, useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Category, Data, Entry, INK, dayMonth, dropCategory, dropEntry, entriesOf, fmt, iso, lastDay, merge, newId, parseData, parseDay, parseQty, putEntry, setYearTotal, total, totalId, unit } from './data';
import { BODY, BOLD, Button, DISPLAY, Field, Note } from './ui';

/** Saves the next state. Resolves false when the phone could not store it. */
export type Commit = (next: Data, message: string) => Promise<boolean>;
type Common = { data: Data; commit: Commit; onClose: () => void; toast?: ReactNode };
const SAVE_FAILED = 'Não consegui salvar no celular. Veja se há espaço livre e tente de novo.';

function Frame({ title, onClose, toast, children }: { title: string; onClose: () => void; toast?: ReactNode; children: ReactNode }) {
  const inset = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={s.fill}>
        <Pressable accessibilityLabel="Fechar" style={s.shade} onPress={onClose} />
        <View style={s.sheet}>
          <View style={s.top}><Text accessibilityRole="header" style={s.title}>{title}</Text><Button kind="plain" label="Fechar" onPress={onClose} /></View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { paddingBottom: 28 + inset.bottom }]}>{children}</ScrollView>
        </View>
        {toast}
      </KeyboardAvoidingView>
    </Modal>
  );
}

type Day = 'today' | 'yesterday' | 'other' | 'none';

export function EntrySheet({ cat, year, data, commit, onClose, toast }: Common & { cat: Category; year: number }) {
  const now = new Date();
  const current = now.getFullYear() === year;
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const hasYesterday = current && yesterday.getFullYear() === year;
  const firstDay: Day = current ? 'today' : 'other';

  const [mode, setMode] = useState<'one' | 'total'>('one');
  const [editing, setEditing] = useState<Entry | null>(null);
  const [name, setName] = useState('');
  const [qty, setQty] = useState(cat.each ? '' : '1');
  const [day, setDay] = useState<Day>(firstDay);
  const [date, setDate] = useState('');
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);

  const list = entriesOf(data, cat.id, year).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);
  const start = cat.each ? '' : '1';
  const asText = (n: number) => (n ? String(n).replace('.', ',') : '');

  const reset = (m: 'one' | 'total') => {
    setMode(m); setEditing(null); setName(''); setQty(m === 'total' ? asText(total(list)) : start); setDay(firstDay); setDate(''); setError('');
  };
  const edit = (e: Entry) => {
    setMode('one'); setEditing(e); setName(e.name ?? ''); setQty(asText(e.qty)); setDay(e.date ? 'other' : 'none'); setDate(e.date && dayMonth(e.date)); setError('');
  };
  const typeDate = (t: string) => {
    const d = t.replace(/\D/g, '').slice(0, 4);
    setDate(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
  };

  const save = async () => {
    setError('');
    const amount = cat.list ? 1 : parseQty(qty);
    if (amount === null) return setError('Digite um número maior que zero.');
    if (!cat.decimal && !cat.custom && amount % 1) return setError('Aqui só vale número inteiro.');
    let next: Data;
    if (mode === 'total') {
      const r = setYearTotal(data, cat.id, year, amount);
      if ('dated' in r) return setError(`Você já registrou ${fmt(r.dated)} por dia. Apague registros abaixo para diminuir.`);
      next = r;
    } else {
      if (cat.list && !name.trim()) return setError('Digite o nome do jogo.');
      // Read the clock now: the sheet may have been open since before midnight.
      const t = new Date();
      const when = day === 'none' ? '' : day === 'today' ? lastDay(year, t)
        : day === 'yesterday' ? iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1)) : parseDay(date, year);
      if (when === null) return setError(`Digite um dia de ${year} que já passou, como 05/01.`);
      const keepId = editing && !(editing.id === totalId(cat.id, year) && when);
      const entry: Entry = { id: keepId ? editing.id : newId(), cat: cat.id, year, qty: amount, date: when, at: editing?.at ?? Date.now() };
      if (cat.list) entry.name = name.trim();
      next = putEntry(editing ? dropEntry(data, editing.id) : data, entry);
    }
    if (await commit(next, `Salvo em ${cat.name}`)) onClose(); else setError(SAVE_FAILED);
  };
  const remove = async (e: Entry) => {
    if (editing?.id === e.id) reset('one');
    if (!(await commit(dropEntry(data, e.id), 'Registro apagado'))) setError(SAVE_FAILED);
  };
  const removeCategory = async () => {
    if (!confirming) return setConfirming(true);
    if (await commit(dropCategory(data, cat.id), 'Categoria excluída')) onClose(); else setError(SAVE_FAILED);
  };
  const days: [Day, string][] = [...(current ? [['today', 'Hoje'] as [Day, string]] : []), ...(hasYesterday ? [['yesterday', 'Ontem'] as [Day, string]] : []), ['other', 'Outro dia'],
    ...(editing && !editing.date ? [['none', 'Sem data'] as [Day, string]] : [])];

  return (
    <Frame title={cat.name} onClose={onClose} toast={toast}>
      {!cat.list && !cat.each && <View style={s.tabs}>
        <Button style={s.tab} kind={mode === 'one' ? 'solid' : 'soft'} selected={mode === 'one'} label="Registrar" onPress={() => reset('one')} />
        <Button style={s.tab} kind={mode === 'total' ? 'solid' : 'soft'} selected={mode === 'total'} label="Total do ano" onPress={() => reset('total')} />
      </View>}
      {cat.list ? <Field label="Nome do jogo" value={name} onChangeText={setName} maxLength={80} />
        : <Field label={cat.each ? 'Quantos km você correu' : mode === 'total' ? `Total de ${cat.many} em ${year}` : `Quantidade de ${cat.many}`} value={qty} onChangeText={setQty} keyboardType="decimal-pad" selectTextOnFocus />}
      {mode === 'one' && <View style={s.tabs}>{days.map(([d, label]) => <Button key={d} style={s.tab} kind={day === d ? 'solid' : 'soft'} selected={day === d} label={label} onPress={() => setDay(d)} />)}</View>}
      {mode === 'one' && day === 'other' && <Field label={`Dia e mês de ${year}`} placeholder="05/01" value={date} onChangeText={typeDate} keyboardType="number-pad" maxLength={5} />}
      {mode === 'total' && <Note>O que você já registrou por dia entra nessa conta. Pode ser um número aproximado.</Note>}
      <Note error>{error}</Note>
      <Button label={editing ? 'Salvar alteração' : 'Salvar'} onPress={save} />
      {list.length > 0 && <View>
        <Text style={s.heading}>Registros de {year}</Text>
        {list.map(e => (
          <View key={e.id} style={s.row}>
            <Pressable accessibilityRole="button" accessibilityHint="Editar" style={s.rowMain} onPress={() => edit(e)}>
              <Text style={s.rowText}>{cat.list ? e.name : `${fmt(e.qty, 2)} ${unit(cat, e.qty)}`}</Text>
              <Text style={s.rowDate}>{e.date ? dayMonth(e.date) : 'Sem data, veio do total do ano'}</Text>
            </Pressable>
            <Button kind="plain" label="Apagar" onPress={() => remove(e)} />
          </View>
        ))}
      </View>}
      {cat.custom && <Button kind="plain" color="#b3152b" label={confirming ? 'Tocar de novo apaga tudo dela, em todos os anos' : 'Excluir categoria'} onPress={removeCategory} />}
    </Frame>
  );
}

export function CategorySheet({ data, commit, onClose }: Common) {
  const [name, setName] = useState('');
  const [many, setMany] = useState('');
  const [error, setError] = useState('');
  const save = async () => {
    if (!name.trim() || !many.trim()) return setError('Preencha os dois campos.');
    const c = { id: newId(), name: name.trim(), one: many.trim(), many: many.trim(), at: Date.now() };
    if (await commit({ ...data, cats: [...data.cats, c] }, 'Categoria criada')) onClose(); else setError(SAVE_FAILED);
  };
  return (
    <Frame title="Nova categoria" onClose={onClose}>
      <Field label="Nome" placeholder="Filmes" value={name} onChangeText={setName} maxLength={28} />
      <Field label="O que você conta" placeholder="filmes" value={many} onChangeText={setMany} maxLength={18} autoCapitalize="none" />
      <Note error>{error}</Note>
      <Button label="Criar categoria" onPress={save} />
    </Frame>
  );
}

export function BackupSheet({ data, commit, onClose }: Common) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const send = async () => {
    try { await Share.share({ message: JSON.stringify(data) }); } catch { setError('Não consegui abrir o compartilhamento.'); }
  };
  const restore = async () => {
    let backup: Data;
    try { backup = parseData(text); } catch { return setError('Esse texto não é uma cópia completa. Cole do primeiro { até o último }.'); }
    if (await commit(merge(data, backup), 'Cópia restaurada')) onClose(); else setError(SAVE_FAILED);
  };
  return (
    <Frame title="Cópia de segurança" onClose={onClose}>
      <Note>Seus registros ficam só neste celular. Mande uma cópia para você mesmo de vez em quando, no Drive ou no e-mail.</Note>
      <Button label="Enviar cópia" disabled={!data.entries.length && !data.cats.length} style={!data.entries.length && !data.cats.length && s.dim} onPress={send} />
      <Field label="Para restaurar, cole a cópia aqui" value={text} onChangeText={setText} multiline autoCapitalize="none" autoCorrect={false} />
      <Note error>{error}</Note>
      <Button kind="outline" label="Restaurar" onPress={restore} />
    </Frame>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: '#17110bb3' },
  sheet: { maxHeight: '90%', backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 20, paddingTop: 16 },
  title: { flex: 1, fontFamily: DISPLAY, fontSize: 24, color: INK },
  content: { paddingHorizontal: 20, paddingTop: 12, gap: 16 },
  tabs: { flexDirection: 'row', gap: 8 }, tab: { flex: 1, paddingHorizontal: 6 },
  heading: { fontFamily: BOLD, fontSize: 16, color: INK, marginTop: 8, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderColor: '#d9d2c5' },
  rowMain: { flex: 1, minHeight: 56, justifyContent: 'center' },
  rowText: { fontFamily: BODY, fontSize: 17, color: INK }, rowDate: { fontFamily: BODY, fontSize: 14, color: '#625a4e' },
  dim: { opacity: 0.4 },
});
