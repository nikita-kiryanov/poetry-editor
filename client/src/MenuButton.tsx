import { useEffect, useRef, useState, type ReactNode } from "react";

interface MenuButtonProps {
    label: string;
    children: (closeMenu: () => void) => ReactNode;
}

export function MenuButton({ label, children }: MenuButtonProps) {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen)
            return;

        function handlePointerDown(event: PointerEvent) {
            if (!menuRef.current?.contains(event.target as Node))
                setIsOpen(false);
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape")
                setIsOpen(false);
        }

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    return (
        <div className="menu" ref={menuRef}>
            <button
                className="menu-toggle"
                onClick={() => setIsOpen(!isOpen)}
                title={label}
                aria-label={label}
                aria-expanded={isOpen}
            >
                ⋯
            </button>
            {isOpen && <div className="menu-popup">{children(() => setIsOpen(false))}</div>}
        </div>
    );
}
