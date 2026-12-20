import { useState } from "react";

interface ConfirmButtonProps {
    label: string;
    className?: string;
    // Asked in turn; onConfirm runs only once every one is confirmed.
    questions: string[];
    confirmLabel: string;
    confirmClassName: string;
    disabled?: boolean;
    onConfirm: () => void;
}

export function ConfirmButton({
    label,
    className,
    questions,
    confirmLabel,
    confirmClassName,
    disabled,
    onConfirm,
}: ConfirmButtonProps) {
    // Index of the question being asked, or null before the button is pressed.
    const [step, setStep] = useState<number | null>(null);

    function handleConfirm() {
        if (step === questions.length - 1) {
            setStep(null);
            onConfirm();
        } else {
            setStep(step! + 1);
        }
    }

    if (step === null) {
        return (
            <button className={className} onClick={() => setStep(0)} disabled={disabled}>
                {label}
            </button>
        );
    }

    return (
        <span className="confirm">
            {questions[step]}
            <button className={confirmClassName} onClick={handleConfirm} disabled={disabled}>
                {confirmLabel}
            </button>
            <button onClick={() => setStep(null)} disabled={disabled}>Cancel</button>
        </span>
    );
}
