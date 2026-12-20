import { useState, type CSSProperties } from "react";

const minContentWidth = 400;

// The width of the content column, shared by both modes and set by dragging its WidthHandle.
export interface ContentWidth {
    style: CSSProperties | undefined;
    onResize: (width: number) => void;
}

export function useContentWidth(): ContentWidth {
    // Null until resized; the CSS default applies until then.
    const [contentWidth, setContentWidth] = useState<number | null>(null);

    function handleResize(width: number) {
        setContentWidth(Math.min(Math.max(width, minContentWidth), window.innerWidth));
    }

    const style = contentWidth === null
        ? undefined
        : { "--content-width": `${contentWidth}px` } as CSSProperties;

    return { style, onResize: handleResize };
}
