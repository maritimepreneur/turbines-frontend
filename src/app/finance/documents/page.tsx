"use client"

import DocumentTable from "@/components/DocumentTable"

export default function FinanceDocumentsPage() {
    return (
        <div>
            <div className="mb-4 sm:mb-6">
                <p className="text-sm text-slate-400">
                    Finance / <span className="text-slate-600">Documents</span>
                </p>
                <h1 className="text-xl font-semibold mt-1 text-black sm:text-2xl">Documents</h1>
            </div>
            <DocumentTable moduleId="finance" />
        </div>
    )
}
