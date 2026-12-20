import { useState, type KeyboardEvent } from "react";

interface TitleInputProps {
    className: string;
    initialTitle: string;
    onSave: (title: string) => void;
}

// Saves when it loses focus; Enter just moves focus away.
export function TitleInput({ className, initialTitle, onSave }: TitleInputProps) {
    const [title, setTitle] = useState(initialTitle);

    function handleBlur() {
        const trimmed = title.trim();
        setTitle(trimmed);
        if (trimmed !== initialTitle)
            onSave(trimmed);
    }

    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "Enter")
            event.currentTarget.blur();
    }

    return (
        <input
            className={className}
            placeholder="Untitled"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
        />
    );
}
