import { useRef, useEffect } from 'preact/hooks';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter } from '@codemirror/view';
import { EditorState, Compartment } from '@codemirror/state';
import { javascript } from '@codemirror/lang-javascript';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { syntaxHighlighting, defaultHighlightStyle, bracketMatching, foldGutter, indentOnInput } from '@codemirror/language';
import { searchKeymap } from '@codemirror/search';
import { autocompletion } from '@codemirror/autocomplete';
import { gmCompletions } from './editor/completions';
import type { ComponentProps } from 'preact';

interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  readonly?: boolean;
  style?: ComponentProps<'div'>['style'];
}

const EDITOR_THEME = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: 'var(--color-bg-secondary)',
      color: 'var(--color-text)',
      borderRadius: 'var(--radius-sm)',
      border: '1px solid var(--color-border)',
    },
    '.cm-content': {
      fontFamily: 'var(--font-mono)',
      fontSize: '13px',
      lineHeight: '1.6',
      padding: '8px 0',
    },
    '.cm-gutters': {
      backgroundColor: 'var(--color-bg)',
      color: 'var(--color-text-secondary)',
      border: 'none',
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'var(--color-bg-secondary)',
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(79, 70, 229, 0.08)',
    },
    '.cm-cursor': {
      borderLeftColor: 'var(--color-text)',
    },
    '.cm-selectionBackground': {
      backgroundColor: 'rgba(79, 70, 229, 0.2) !important',
    },
    '.cm-matchingBracket': {
      backgroundColor: 'rgba(79, 70, 229, 0.15)',
    },
    '.cm-foldPlaceholder': {
      backgroundColor: 'var(--color-bg-secondary)',
      color: 'var(--color-text-secondary)',
      border: '1px solid var(--color-border)',
    },
    '.cm-tooltip': {
      backgroundColor: 'var(--color-bg)',
      color: 'var(--color-text)',
      border: '1px solid var(--color-border)',
    },
  },
  { dark: false }
);

export function CodeEditor({ value, onChange, readonly, style }: CodeEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const editableComp = useRef(new Compartment());

  useEffect(() => {
    if (!containerRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        history(),
        foldGutter(),
        bracketMatching(),
        indentOnInput(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap]),
        javascript(),
        autocompletion({ override: [gmCompletions] }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && onChangeRef.current) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
        editableComp.current.of(EditorView.editable.of(!readonly)),
        EDITOR_THEME,
      ],
    });

    const view = new EditorView({ state, parent: containerRef.current });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!viewRef.current) return;
    viewRef.current.dispatch({
      effects: editableComp.current.reconfigure(EditorView.editable.of(!readonly)),
    });
  }, [readonly]);

  useEffect(() => {
    if (!viewRef.current) return;
    const current = viewRef.current.state.doc.toString();
    if (current !== value) {
      viewRef.current.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  return <div ref={containerRef} style={style} />;
}
