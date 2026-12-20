import type { PointerEvent } from "react";

interface WidthHandleProps {
    onResize: (width: number) => void;
}

export function WidthHandle({ onResize }: WidthHandleProps) {
    function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
        event.preventDefault();
        const handle = event.currentTarget;
        const column = handle.parentElement!;
        const style = getComputedStyle(column);
        const startWidth = column.clientWidth
            - parseFloat(style.paddingLeft)
            - parseFloat(style.paddingRight);
        const startX = event.clientX;

        // The layout is centered, so the right edge moves half as far as the width grows.
        function handleMove(moveEvent: globalThis.PointerEvent) {
            onResize(startWidth + 2 * (moveEvent.clientX - startX));
        }

        function handleUp() {
            handle.removeEventListener("pointermove", handleMove);
            handle.removeEventListener("pointerup", handleUp);
        }

        handle.setPointerCapture(event.pointerId);
        handle.addEventListener("pointermove", handleMove);
        handle.addEventListener("pointerup", handleUp);
    }

    return (
        <div
            className="width-handle"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize editor width"
            onPointerDown={handlePointerDown}
        />
    );
}
