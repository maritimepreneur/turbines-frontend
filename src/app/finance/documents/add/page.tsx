"use client"

import DocumentForm from "@/components/forms/DocumentForm"

export default function FinanceAddDocumentPage() {
    return (
        <div>
            <div className="mb-4 sm:mb-6">
                <p className="text-sm text-slate-400">
                    Finance / Documents / <span className="text-slate-600">Add</span>
                </p>
                <h1 className="text-xl font-semibold mt-1 text-black sm:text-2xl">Add Document</h1>
            </div>
            <DocumentForm moduleId="finance" />
        </div>
    )
}
