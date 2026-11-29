import React, { useEffect, useRef, useState } from 'react';
import { Platform, Text, TextInput, TextInputInstance, View } from 'react-native';
import { useStore } from '../../store';
import { useTheme, useLayout } from '../../theme/useTheme';
import { CH_EM, face } from '../../theme/fonts';
import { scrollBus } from '../../lib/bus';
import { segNative, useEditorModel } from './shared';

/* Native editor (iOS, Android): a multiline TextInput whose children are styled spans, so the
   highlighting lives inside the text view itself. Typing rules are applied by the store. */
export default function Editor() {
  const t = useTheme();
  const { layout } = useLayout();
  const { settings: S, segs, placeholder } = useEditorModel();
  const forcedSel = useStore(s => s.forcedSel);
  const ref = useRef<TextInputInstance>(null);
  const [ctlSel, setCtlSel] = useState<{ start: number; end: number } | undefined>();
  const [w, setW] = useState(0);
  const contentH = useRef(0), viewH = useRef(0);

  useEffect(() => { if (forcedSel) setCtlSel({ start: forcedSel.start, end: forcedSel.end }); }, [forcedSel?.n]);
  useEffect(() => scrollBus.on((src, r) => {
    if (src === 'editor' || useStore.getState().mode !== 'split') return;
    (ref.current as any)?.scrollTo?.({ y: r * Math.max(0, contentH.current - viewH.current), animated: false });
  }), []);

  const basePad = layout === 'compact' ? 20 : 48;
  const col = S.measure * CH_EM[S.font] * S.wsize;
  const padH = Math.max(basePad, (w - col) / 2);
  const lh = Math.round(S.wsize * 1.68);

  return (
    <View style={{ flex: 1, minHeight: 0 }} onLayout={e => { setW(e.nativeEvent.layout.width); viewH.current = e.nativeEvent.layout.height; }}>
      <TextInput
        ref={ref}
        multiline
        scrollEnabled
        accessibilityLabel="Document text"
        placeholder={placeholder}
        placeholderTextColor={t.ink3}
        selection={ctlSel}
        onSelectionChange={e => { useStore.getState().setSel(e.nativeEvent.selection); if (ctlSel) setCtlSel(undefined); }}
        onChangeText={txt => { const st = useStore.getState(); st.typed(txt); if (st.settings.hideTb) st.setTyping(true); }}
        onFocus={() => useStore.getState().setEditorFocused(true)}
        onBlur={() => { const st = useStore.getState(); st.setEditorFocused(false); st.setTyping(false); }}
        onContentSizeChange={e => { contentH.current = e.nativeEvent.contentSize.height; }}
        onScroll={e => { if (useStore.getState().mode !== 'split') return; const y = e.nativeEvent.contentOffset.y; scrollBus.emit('editor', y / Math.max(1, contentH.current - viewH.current)); }}
        spellCheck={S.spell}
        autoCorrect={false}
        autoCapitalize="sentences"
        textAlignVertical="top"
        selectionColor={Platform.OS === 'ios' ? t.accent : t.sel}
        cursorColor={t.accent}
        selectionHandleColor={t.accent}
        style={[face(S.font), {
          flex: 1, color: t.ink, fontSize: S.wsize, lineHeight: lh,
          paddingHorizontal: padH, paddingTop: layout === 'compact' ? 20 : 28, paddingBottom: 160,
        }]}
      >
        {segs.map((s, i) => <Text key={i} style={s.cls.length ? segNative(s.cls, t, S.font) : undefined}>{s.text}</Text>)}
      </TextInput>
    </View>
  );
}
