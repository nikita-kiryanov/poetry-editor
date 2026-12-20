import { useEditorState, type Editor } from "@tiptap/react";

interface FormatButtonsProps {
    editor: Editor;
}

export function FormatButtons({ editor }: FormatButtonsProps) {
    const active = useEditorState({
        editor,
        selector: ({ editor }) => ({
            bold: editor.isActive("bold"),
            italic: editor.isActive("italic"),
            underline: editor.isActive("underline"),
        }),
    });

    const formats = [
        {
            name: "bold",
            label: "B",
            title: "Bold (Ctrl+B)",
            isActive: active.bold,
            toggle: () => editor.chain().focus().toggleBold().run(),
        },
        {
            name: "italic",
            label: "I",
            title: "Italic (Ctrl+I)",
            isActive: active.italic,
            toggle: () => editor.chain().focus().toggleItalic().run(),
        },
        {
            name: "underline",
            label: "U",
            title: "Underline (Ctrl+U)",
            isActive: active.underline,
            toggle: () => editor.chain().focus().toggleUnderline().run(),
        },
    ];

    return (
        <div className="format-buttons">
            {formats.map((format) => (
                <button
                    key={format.name}
                    className={`format-${format.name}${format.isActive ? " active" : ""}`}
                    title={format.title}
                    aria-pressed={format.isActive}
                    onClick={format.toggle}
                >
                    {format.label}
                </button>
            ))}
        </div>
    );
}
