import React, { ReactNode, useEffect, useRef } from 'react';
import { GestureResponderEvent, ScrollView, Text, TextInput, TextInputInstance, View } from 'react-native';
import { Folder, Item, countFiles, useStore } from '../store';
import { useTheme, useLayout } from '../theme/useTheme';
import { Theme, rgba } from '../theme/tokens';
import { ui } from '../theme/fonts';
import { fileMenu } from '../actions';
import { isWeb, kbd } from '../lib/platform';
import Icon, { FT_ICON } from './Icon';
import { Btn, Glass, IconBtn, Kbd } from './ui';

const ROW_H = isWeb ? 28 : 34;

function Row({ t, d, active, onPress, onLongPress, children, right, label, bold }: {
  t: Theme; d: number; active?: boolean; onPress?: () => void; onLongPress?: (e: GestureResponderEvent) => void; children: ReactNode;
  right?: (hovered: boolean) => ReactNode; label: string; bold?: boolean;
}) {
  return (
    <Btn accessibilityRole="button" accessibilityLabel={label} onPress={onPress} onLongPress={onLongPress} delayLongPress={450}
      {...(isWeb && onLongPress ? { onContextMenu: (e: any) => { e.preventDefault(); onLongPress(e); } } as any : {})}
      style={({ hovered, pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 7, height: ROW_H, paddingLeft: 8 + d * 15, paddingRight: 6, borderRadius: 8,
        backgroundColor: active ? rgba(t.accentRgb, 0.17) : hovered || pressed ? t.hover : 'transparent' })}>
      {({ hovered }) => (<>{children}{right?.(hovered)}</>)}
    </Btn>
  );
}
const Name = ({ t, children, bold }: { t: Theme; children: ReactNode; bold?: boolean }) => (
  <Text numberOfLines={1} style={[ui(bold ? 500 : 400), { flex: 1, minWidth: 0, fontSize: 13, color: t.fg }]}>{children}</Text>
);
const Chev = ({ t, open }: { t: Theme; open: boolean }) => (
  <View style={{ width: 12, marginLeft: -4, alignItems: 'center', transform: [{ rotate: open ? '90deg' : '0deg' }] }}><Icon name="chev" size={10} color={t.mute} /></View>
);

function RenameInput({ t, name }: { t: Theme; name: string }) {
  const ref = useRef<TextInputInstance>(null); const val = useRef(name); const done = useRef(false);
  const dot = name.lastIndexOf('.');
  useEffect(() => { const h = setTimeout(() => { ref.current?.focus(); ref.current?.setSelection?.(0, dot > 0 ? dot : name.length); }, 60); return () => clearTimeout(h); }, []);
  const commit = () => { if (done.current) return; done.current = true; useStore.getState().commitRename(val.current); };
  return (
    <TextInput ref={ref} defaultValue={name} onChangeText={v => (val.current = v)} accessibilityLabel="File name" selectTextOnFocus={false}
      onSubmitEditing={commit} onBlur={commit} autoCorrect={false} autoCapitalize="none" returnKeyType="done"
      onKeyPress={e => { if ((e.nativeEvent as any).key === 'Escape') { done.current = true; useStore.getState().cancelRename(); } }}
      style={[ui(400), { flex: 1, minWidth: 0, height: ROW_H - 6, borderRadius: 5, borderWidth: 2, borderColor: t.accent, backgroundColor: t.paper, color: t.ink, paddingHorizontal: 5, paddingVertical: 0, fontSize: 13 }]} />
  );
}

function FileRow({ t, id, d }: { t: Theme; id: string; d: number }) {
  const f = useStore(s => s.files[id]); const active = useStore(s => s.cur === id); const renaming = useStore(s => s.renaming === id);
  if (!f) return null;
  const menu = (e: GestureResponderEvent) => useStore.getState().showMenu(fileMenu(id), e.nativeEvent.pageX, e.nativeEvent.pageY);
  if (renaming) return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, height: ROW_H, paddingLeft: 8 + d * 15, paddingRight: 6 }}>
      <Icon name={FT_ICON[f.ext] || 'txt'} color={t.mute} /><RenameInput t={t} name={f.name} />
    </View>
  );
  return (
    <Row t={t} d={d} active={active} label={f.name} onPress={() => useStore.getState().openFile(id)} onLongPress={menu}
      right={h => isWeb ? <Btn accessibilityLabel={`More actions for ${f.name}`} onPress={menu} hitSlop={4}
        style={({ hovered }) => ({ width: 22, height: 22, borderRadius: 6, alignItems: 'center', justifyContent: 'center', opacity: h || hovered ? 1 : 0, backgroundColor: hovered ? t.active : 'transparent' })}>
        <Icon name="more" size={14} color={t.mute} /></Btn> : null}>
      <Icon name={FT_ICON[f.ext] || 'txt'} color={active ? t.accent : t.mute} />
      <Name t={t}>{f.name}</Name>
    </Row>
  );
}

function Items({ t, items, d }: { t: Theme; items: Item[]; d: number }) {
  const toggleFolder = useStore(s => s.toggleFolder);
  return <>{items.map(it => typeof it === 'string' ? <FileRow key={it} t={t} id={it} d={d} /> : (
    <React.Fragment key={it.id}>
      <Row t={t} d={d} label={`${(it as Folder).folder} folder`} onPress={() => toggleFolder(it.id)}>
        <Chev t={t} open={it.open} /><Icon name="folder" color={t.mute} /><Name t={t}>{it.folder}</Name>
      </Row>
      {it.open && <Items t={t} items={it.items} d={d + 1} />}
    </React.Fragment>
  ))}</>;
}

function Section({ t, k, title, children }: { t: Theme; k: 'pinned' | 'recents' | 'projects'; title: string; children: ReactNode }) {
  const open = useStore(s => s.secOpen[k]); const toggle = useStore(s => s.toggleSec);
  return (
    <View style={{ marginTop: 10 }}>
      <Btn accessibilityRole="button" accessibilityLabel={`${title}, ${open ? 'expanded' : 'collapsed'}`} onPress={() => toggle(k)}
        style={() => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingTop: 3, paddingBottom: 4 })}>
        {({ hovered }) => (<>
          <Text style={[ui(600), { fontSize: 11, color: t.faint }]}>{title}</Text>
          <View style={{ opacity: hovered || !isWeb ? (isWeb ? 1 : 0.6) : 0, transform: [{ rotate: open ? '90deg' : '0deg' }] }}><Icon name="chev" size={11} color={t.faint} /></View>
        </>)}
      </Btn>
      {open && children}
    </View>
  );
}

export default function Sidebar({ onClose }: { onClose?: () => void }) {
  const t = useTheme(); const { layout } = useLayout();
  const pinned = useStore(s => s.pinned); const recents = useStore(s => s.recents); const recentsOn = useStore(s => s.settings.recentsOn);
  const projects = useStore(s => s.projects); const files = useStore(s => s.files);
  const st = useStore.getState;
  return (
    <Glass t={t} rgb={t.glassRgb} alpha={layout === 'compact' ? Math.max(t.ga, 0.86) : t.ga} blur={layout === 'compact'} radius={14} shadow="0 1px 2px rgba(0,0,0,0.06)"
      style={{ width: 248, height: '100%', overflow: 'hidden' }}>
      <View style={{ height: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 8 }}>
        <IconBtn t={t} name="sidebar" label="Hide sidebar" onPress={() => (onClose ? onClose() : st().toggleSidebar(false))} />
      </View>
      <Btn accessibilityRole="search" accessibilityLabel="Search files, headings and commands" onPress={() => st().setOverlay('palette', true)}
        style={({ hovered }) => ({ marginHorizontal: 10, marginBottom: 8, height: 30, borderRadius: 9, backgroundColor: hovered ? t.active : t.field, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 9 })}>
        <Icon name="search" color={t.mute} />
        <Text style={[ui(400), { flex: 1, fontSize: 13, color: t.mute }]}>Search</Text>
        {isWeb && <Kbd t={t}>{kbd('⌘K')}</Kbd>}
      </Btn>
      <ScrollView style={{ flex: 1, minHeight: 0 }} contentContainerStyle={{ paddingTop: 2, paddingHorizontal: 8, paddingBottom: 8 }} showsVerticalScrollIndicator={false}>
        <Section t={t} k="pinned" title="Pinned">
          {pinned.filter(id => files[id]).length ? pinned.filter(id => files[id]).map(id => <FileRow key={id} t={t} id={id} d={0} />)
            : <Text style={[ui(400), { paddingLeft: 30, paddingRight: 10, paddingTop: 6, paddingBottom: 8, color: t.faint, fontSize: 12 }]}>{isWeb ? 'Right-click a file to pin it' : 'Long-press a file to pin it'}</Text>}
        </Section>
        {recentsOn && <Section t={t} k="recents" title="Recents">{recents.filter(id => files[id]).slice(0, 5).map(id => <FileRow key={id} t={t} id={id} d={0} />)}</Section>}
        <Section t={t} k="projects" title="Projects">
          {projects.map(p => (
            <React.Fragment key={p.id}>
              <Row t={t} d={0} label={`${p.name} project`} bold onPress={() => st().toggleProject(p.id)}
                right={h => (
                  <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}>
                    {isWeb && <Text style={[ui(400), { position: 'absolute', fontSize: 11, color: t.faint, opacity: h ? 0 : 1 }]}>{countFiles(p.items)}</Text>}
                    <Btn accessibilityLabel={`New note in ${p.name}`} onPress={() => st().newNote(p.id)} hitSlop={6}
                      style={({ hovered }) => ({ width: 22, height: 22, borderRadius: 6, alignItems: 'center', justifyContent: 'center', opacity: h || hovered || !isWeb ? 1 : 0, backgroundColor: hovered ? t.active : 'transparent' })}>
                      <Icon name="plus" color={t.mute} /></Btn>
                  </View>)}>
                <Chev t={t} open={p.open} />
                <Icon name="folderFill" color={p.color} />
                <Name t={t} bold>{p.name}</Name>
              </Row>
              {p.open && <Items t={t} items={p.items} d={1} />}
            </React.Fragment>
          ))}
        </Section>
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 8, borderTopWidth: 0.5, borderTopColor: t.sep }}>
        <Btn accessibilityRole="button" onPress={() => st().setOverlay('np', true)}
          style={({ hovered }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, backgroundColor: hovered ? t.hover : 'transparent' })}>
          {({ hovered }) => (<><Icon name="plus" color={hovered ? t.fg : t.mute} /><Text style={[ui(500), { fontSize: 13, color: hovered ? t.fg : t.mute }]}>New Project</Text></>)}
        </Btn>
        <IconBtn t={t} name="gear" label="Settings" onPress={() => st().openSettings()} />
      </View>
    </Glass>
  );
}
