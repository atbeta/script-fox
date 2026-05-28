import { useRef, useEffect } from 'preact/hooks';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter } from '@codemirror/view';
import { EditorState, Compartment } from '@codemirror/state';
import { javascript } from '@codemirror/lang-javascript';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { syntaxHighlighting, defaultHighlightStyle, bracketMatching, foldGutter, indentOnInput } from '@codemirror/language';
import { searchKeymap } from '@codemirror/search';
import { autocompletion, closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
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
      fontSize: '13px',
      lineHeight: '1.65',
    },
    '.cm-scroller': {
      fontFamily: 'var(--font-mono)',
    },
    '.cm-content': {
      padding: '10px 0',
      caretColor: 'var(--color-accent)',
    },
    '.cm-gutters': {
      backgroundColor: 'var(--color-surface-2)',
      color: 'var(--color-text-muted)',
      border: 'none',
      borderRight: '1px solid var(--color-border-subtle)',
      paddingRight: '4px',
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'rgba(99, 102, 241, 0.06)',
      color: 'var(--color-text)',
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(99, 102, 241, 0.06)',
    },
    '.cm-cursor': {
      borderLeft: '2px solid var(--color-accent)',
    },
    '.cm-selectionBackground': {
      backgroundColor: 'rgba(99, 102, 241, 0.25) !important',
    },
    '.cm-selectionMatch': {
      backgroundColor: 'rgba(99, 102, 241, 0.12)',
    },
    '.cm-matchingBracket': {
      backgroundColor: 'rgba(99, 102, 241, 0.2)',
      outline: '1px solid var(--color-accent)',
    },
    '.cm-nonmatchingBracket': {
      backgroundColor: 'rgba(239, 68, 68, 0.2)',
    },
    '.cm-foldPlaceholder': {
      backgroundColor: 'var(--color-surface-3)',
      color: 'var(--color-text-muted)',
      border: '1px solid var(--color-border-subtle)',
      borderRadius: 'var(--radius-xs)',
    },
    '.cm-tooltip': {
      backgroundColor: 'var(--color-surface-2)',
      color: 'var(--color-text)',
      border: '1px solid var(--color-border-strong)',
      borderRadius: 'var(--radius-sm)',
      boxShadow: 'var(--shadow-lg)',
      padding: '2px 0',
    },
    '.cm-tooltip-autocomplete > ul > li': {
      padding: '4px 12px',
      fontSize: '13px',
      lineHeight: '1.5',
    },
    '.cm-tooltip-autocomplete > ul > li[aria-selected]': {
      backgroundColor: 'var(--color-accent-muted)',
      color: 'var(--color-accent)',
    },
    '.cm-completionIcon': {
      opacity: '0.6',
      paddingRight: '4px',
    },
    '.cm-completionDetail': {
      color: 'var(--color-text-muted)',
      fontStyle: 'normal',
      marginLeft: '8px',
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
        closeBrackets(),
        indentOnInput(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap, ...closeBracketsKeymap]),
        javascript(),
        autocompletion({
          override: [gmCompletions],
          activateOnTyping: true,
          closeOnBlur: false,
          defaultKeymap: true,
        }),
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
