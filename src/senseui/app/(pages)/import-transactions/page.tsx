"use client"
import Button from "@/app/component/button";
import LinkButton from "@/app/component/linkbutton";
import PageHeader from "@/app/component/page-header";

export default function ImportTransactions() {
    return (
        <div>
            <PageHeader title="Import Transactions" subtitle="Import from a CSV file." />
            <div className="flex items-center justify-center w-md mt-4 ml-10">
                <div className="flex flex-col items-center justify-center w-full h-64 bg-neutral-secondary-medium border border-dashed border-default-strong rounded-base">
                    <div className="flex flex-col items-center justify-center text-body pt-5 pb-6">
                        <svg className="w-8 h-8 mb-4" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v9m-5 0H5a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1h-2M8 9l4-5 4 5m1 8h.01" /></svg>
                        <p className="mb-2 text-sm">Click the button below to upload</p>
                        <p className="text-xs mb-4">Max. File Size: <span className="font-semibold">30MB</span></p>
                        <Button
                            onClick={() => document.getElementById('dropzone-file-2')?.click()}
                        >
                            <svg className="w-4 h-4 me-1.5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeLinecap="round" strokeWidth="2" d="m21 21-3.5-3.5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" /></svg>
                            Browse file
                        </Button>
                    </div>
                </div>
                <input id="dropzone-file-2" type="file" className="hidden" />
            </div>
            <div className="mt-8">
                <LinkButton href="/transactions">Back to Transactions</LinkButton>
            </div>
        </div>
    );
}