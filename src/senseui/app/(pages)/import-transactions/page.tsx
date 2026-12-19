"use client";
import authClient from "@/app/auth/auth-client";
import Button from "@/app/component/button";
import PageHeader from "@/app/component/page-header";
import Toast from "@/app/component/toast";
import axios from "axios";
import { useState, useRef } from "react";

export default function ImportTransactions() {
    const [file, setFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isToastOpen, setIsToastOpen] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const { data: session } = authClient.useSession();

    const MAX_SIZE_BYTES = 30 * 1024 * 1024; // 30MB

    const handleFileSelect = (selectedFile?: File) => {
        setIsToastOpen(false);

        if (!selectedFile) return;

        const isCsv =
            selectedFile.name.toLowerCase().endsWith(".csv") ||
            selectedFile.type === "text/csv";

        if (!isCsv) {
            setIsToastOpen(true);
            setToastMessage("Invalid file type. Please upload a .csv file.");
            if (fileInputRef.current) fileInputRef.current.value = "";
            return;
        }

        if (selectedFile.size > MAX_SIZE_BYTES) {
            setIsToastOpen(true);
            setToastMessage("File exceeds the 30MB limit.");
            return;
        }

        setFile(selectedFile);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        setIsToastOpen(false);
        e.preventDefault();
        setIsDragging(false);
        const droppedFile = e.dataTransfer.files?.[0];
        handleFileSelect(droppedFile);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) return;

        setIsToastOpen(false);
        setIsUploading(true);
        try {
            const formData = new FormData();
            formData.append("file", file);

            const response = await axios.post(`/api/transactions/import?clientId=${session?.user.id}`, formData);

            setIsToastOpen(true);
            setToastMessage(`File uploaded successfully. Imported ${response.data.count} transactions.`);
            setFile(null);
            if (fileInputRef.current) fileInputRef.current.value = "";
        } catch (error: any) {
            if (axios.isAxiosError(error)) {
                if (error.response)
                    setToastMessage(`${error.response.data.error} ${error.response.data.message}.`);
                else
                    setToastMessage(error.message);
            } else {
                setToastMessage(error);
            }
            setIsToastOpen(true);
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div>
            <PageHeader title="Import Transactions" subtitle="Import a CSV file of bank transactions so we can analyse them." />
            <form onSubmit={handleSubmit} >
                <div className="flex flex-col w-md mt-4 gap-4">
                    <div
                        onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        className={`flex flex-col items-center justify-center w-full h-64 border border-dashed rounded-base transition-colors ${isDragging
                            ? "border-brand bg-neutral-tertiary"
                            : "bg-neutral-secondary-medium border-default-strong"
                            }`}
                    >
                        <div className="flex flex-col items-center justify-center text-body pt-5 pb-6">
                            <svg
                                className="w-8 h-8 mb-4"
                                aria-hidden="true"
                                xmlns="http://www.w3.org/2000/svg"
                                width="24"
                                height="24"
                                fill="none"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    stroke="currentColor"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M12 5v9m-5 0H5a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1h-2M8 9l4-5 4 5m1 8h.01"
                                />
                            </svg>
                            <p className="mb-2 text-sm">
                                {file ? (
                                    <span className="font-semibold text-heading">{file.name}</span>
                                ) : (
                                    "Drag and drop or click the button below to upload your CSV file"
                                )}
                            </p>
                            <p className="text-xs mb-4">
                                Max. File Size: <span className="font-semibold">30MB</span>
                            </p>
                            <Button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <svg
                                    className="w-4 h-4 me-1.5"
                                    aria-hidden="true"
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="24"
                                    height="24"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        stroke="currentColor"
                                        strokeLinecap="round"
                                        strokeWidth="2"
                                        d="m21 21-3.5-3.5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z"
                                    />
                                </svg>
                                {file ? "Change file" : "Browse file"}
                            </Button>
                        </div>
                    </div>

                    <input
                        ref={fileInputRef}
                        id="dropzone-file-2"
                        type="file"
                        className="hidden"
                        accept=".csv,text/csv"
                        onChange={(e) => handleFileSelect(e.target.files?.[0])}
                    />

                </div>
                <Button type="submit" disabled={!file || isUploading} className="mt-4">
                    {isUploading ? "Uploading..." : "Submit File"}
                </Button>
            </form>
            <Toast isOpen={isToastOpen} onRequestClose={() => setIsToastOpen(false)} message={toastMessage} />
        </div>
    );
}
