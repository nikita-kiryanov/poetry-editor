import { Bold } from "@tiptap/extension-bold";
import { Document } from "@tiptap/extension-document";
import { Italic } from "@tiptap/extension-italic";
import { Paragraph } from "@tiptap/extension-paragraph";
import { Text } from "@tiptap/extension-text";
import { Underline } from "@tiptap/extension-underline";
import { Placeholder, UndoRedo } from "@tiptap/extensions";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";

interface TextEditorOptions {
    initialHtml: string;
    readOnly?: boolean;
    onChange?: (html: string) => void;
}

export function useTextEditor({ initialHtml, readOnly = false, onChange }: TextEditorOptions) {
    return useEditor({
        extensions: [
            Document,
            Paragraph,
            Text,
            Bold,
            Italic,
            Underline,
            UndoRedo,
            Placeholder.configure({ placeholder: readOnly ? "" : "Write your poem…" }),
        ],
        content: initialHtml,
        editable: !readOnly,
        onUpdate: ({ editor }) => onChange?.(editor.getHTML()),
    });
}

interface TextEditorProps {
    editor: Editor;
    hidden?: boolean;
}

export function TextEditor({ editor, hidden }: TextEditorProps) {
    return <EditorContent editor={editor} className="editor" hidden={hidden} />;
}

interface ReadOnlyTextEditorProps {
    html: string;
}

// Remount with a new key to show different content.
export function ReadOnlyTextEditor({ html }: ReadOnlyTextEditorProps) {
    const editor = useTextEditor({ initialHtml: html, readOnly: true });
    return <TextEditor editor={editor} />;
}
