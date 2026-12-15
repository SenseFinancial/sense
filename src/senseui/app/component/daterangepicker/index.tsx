"use client";
import { useEffect, useRef } from "react";
import { DateRangePicker } from "flowbite";

interface DateRangePickerInputProps {
    onChange: (range: { start: string; end: string }) => void;
    resetSignal?: number; // Increment this number from parent to clear inputs
}

export default function DateRangePickerInput({ onChange, resetSignal }: DateRangePickerInputProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const pickerRef = useRef<DateRangePicker | null>(null);

    useEffect(() => {
        const container = containerRef.current;
        const startInput = container?.querySelector<HTMLInputElement>('input[name="start"]');
        const endInput = container?.querySelector<HTMLInputElement>('input[name="end"]');
        if (!container || !startInput || !endInput) return;

        const picker = new DateRangePicker(container, { autohide: false, format: "yyyy-mm-dd" });
        pickerRef.current = picker;

        // Picking end ensures that only the onEnd event is called
        let pickingEnd = false;

        const onStart = () => {
            pickingEnd = true;
            onChange({ start: startInput.value, end: endInput.value });
        };

        const onEnd = () => {
            onChange({ start: startInput.value, end: endInput.value });
            if (!pickingEnd && document.activeElement !== endInput) return;

            pickingEnd = false;

            // setTimeout to ensure Flowbite JS gets to finish
            // hide the datepicker when selecting the second date
            setTimeout(() => {
                (endInput as any).datepicker?.hide();
                endInput.blur();
                document.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
            }, 50);
        };

        // have to do this because "changeDate" isn't a standard HTML event and it errors if put into DOM
        startInput.addEventListener("changeDate", onStart);
        endInput.addEventListener("changeDate", onEnd);

        return () => {
            // remove so that we don't pile up additional events when reloading
            startInput.removeEventListener("changeDate", onStart);
            endInput.removeEventListener("changeDate", onEnd);
            picker.destroy();
        };
    }, []);

    useEffect(() => {
        if (resetSignal) {
            pickerRef.current?.setDates({ clear: true }, { clear: true });
        }
    }, [resetSignal]);

    return (
        <div ref={containerRef} id="date-range-picker" className="flex items-center">
            <div className="relative">
                <div className="absolute inset-y-0 inset-s-0 flex items-center ps-3 pointer-events-none">
                    <svg className="w-4 h-4 text-body" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 10h16m-8-3V4M7 7V4m10 3V4M5 20h14a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1Zm3-7h.01v.01H8V13Zm4 0h.01v.01H12V13Zm4 0h.01v.01H16V13Zm-8 4h.01v.01H8V17Zm4 0h.01v.01H12V17Zm4 0h.01v.01H16V17Z" /></svg>
                </div>
                <input
                    id="datepicker-range-start"
                    name="start"
                    type="text"
                    className="block w-40 rounded-md border ps-9 pe-3 border-gray-300 bg-gray-50 px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Select date start"
                />
            </div>
            <span className="mx-2 text-body">to</span>
            <div className="relative">
                <div className="absolute inset-y-0 inset-s-0 flex items-center ps-3 pointer-events-none">
                    <svg className="w-4 h-4 text-body" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 10h16m-8-3V4M7 7V4m10 3V4M5 20h14a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1Zm3-7h.01v.01H8V13Zm4 0h.01v.01H12V13Zm4 0h.01v.01H16V13Zm-8 4h.01v.01H8V17Zm4 0h.01v.01H12V17Zm4 0h.01v.01H16V17Z" /></svg>
                </div>
                <input
                    id="datepicker-range-end"
                    name="end"
                    type="text"
                    className="block w-40 rounded-md border ps-9 pe-3 border-gray-300 bg-gray-50 px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Select date end"
                />
            </div>
        </div>
    );
}