'use client'

import { useState, useRef } from 'react'
import { Upload, FileText, CheckCircle2, AlertCircle, Trash2, ArrowLeft, Download, FileJson, Table } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface AssetPreview {
    name: string
    brand?: string
    type: string
    serialNumber: string
    location: string
    status?: string
    price?: string
    vendor?: string
}

export default function AssetImportPage() {
    const router = useRouter()
    const [previewData, setPreviewData] = useState<AssetPreview[]>([])
    const [fileName, setFileName] = useState<string>('')
    const [isProcessing, setIsProcessing] = useState(false)
    const [importResult, setImportResult] = useState<{ success: boolean; message: string; created?: number; errors?: { row: number; error: string }[] } | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        setFileName(file.name)
        const reader = new FileReader()

        reader.onload = (event) => {
            const content = event.target?.result as string
            if (file.name.endsWith('.json')) {
                try {
                    const json = JSON.parse(content)
                    setPreviewData(Array.isArray(json) ? json : [json])
                } catch (_err) {
                    alert('Invalid JSON file format')
                }
            } else if (file.name.endsWith('.csv')) {
                const rows = content.split('\n')
                const headers = rows[0].split(',').map(h => h.trim().toLowerCase())
                const parsed = rows.slice(1).filter(r => r.trim()).map(row => {
                    const values = row.split(',').map(v => v.trim())
                    const obj: Record<string, string> = {}
                    headers.forEach((h, i) => {
                        obj[h] = values[i]
                    })
                    return obj as unknown as AssetPreview
                })
                setPreviewData(parsed)
            }
        }

        if (file.name.endsWith('.json') || file.name.endsWith('.csv')) {
            reader.readAsText(file)
        } else {
            alert('Please upload a .json or .csv file')
        }
    }

    const handleImport = async () => {
        if (previewData.length === 0) return
        setIsProcessing(true)

        try {
            const res = await fetch('/api/assets/bulk', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ assets: previewData })
            })
            const result = await res.json()
            setImportResult(result)
        } catch (_err) {
            setImportResult({ success: false, message: 'Failed to communicate with the server' })
        } finally {
            setIsProcessing(false)
        }
    }

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => router.back()}
                        className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
                    >
                        <ArrowLeft className="w-6 h-6 text-slate-600" />
                    </button>
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Bulk Asset Import</h1>
                        <p className="text-slate-500">Upload CSV or JSON files to add multiple assets at once.</p>
                    </div>
                </div>
            </div>

            {!importResult ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Upload Section */}
                    <div className="lg:col-span-1 space-y-6">
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                            <h3 className="font-bold text-slate-900 mb-4 flex items-center">
                                <Upload className="w-5 h-5 mr-2 text-blue-600" />
                                1. Upload File
                            </h3>

                            <div
                                onClick={() => fileInputRef.current?.click()}
                                className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-blue-400 hover:bg-blue-50/50 transition-all cursor-pointer group"
                            >
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    accept=".csv,.json"
                                    onChange={handleFileUpload}
                                />
                                <div className="bg-blue-100 text-blue-600 w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                                    <FileText className="w-6 h-6" />
                                </div>
                                <p className="text-sm font-bold text-slate-900">
                                    {fileName || 'Drop file or Click to upload'}
                                </p>
                                <p className="text-xs text-slate-500 mt-1">Supports JSON or CSV</p>
                            </div>

                            <div className="mt-6 space-y-3">
                                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Reference Templates</div>
                                <button className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100 transition-colors text-sm font-medium">
                                    <span className="flex items-center"><FileJson className="w-4 h-4 mr-2 text-orange-500" /> Sample JSON</span>
                                    <Download className="w-4 h-4 text-slate-400" />
                                </button>
                                <button className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100 transition-colors text-sm font-medium">
                                    <span className="flex items-center"><Table className="w-4 h-4 mr-2 text-emerald-500" /> Sample CSV</span>
                                    <Download className="w-4 h-4 text-slate-400" />
                                </button>
                            </div>
                        </div>

                        <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100">
                            <h4 className="font-bold text-blue-900 flex items-center text-sm mb-2">
                                <AlertCircle className="w-4 h-4 mr-2" /> Required Fields
                            </h4>
                            <ul className="text-xs text-blue-800 space-y-1 opacity-80 list-disc ml-5">
                                <li><strong>name</strong> - Asset name</li>
                                <li><strong>type</strong> - Category (e.g. Laptop)</li>
                                <li><strong>serialNumber</strong> - Unique ID</li>
                                <li><strong>location</strong> - Room / Site</li>
                            </ul>
                        </div>
                    </div>

                    {/* Preview Section */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col min-h-[400px]">
                            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                <h3 className="font-bold text-slate-900 flex items-center">
                                    <Table className="w-5 h-5 mr-2 text-slate-400" />
                                    2. Data Preview{previewData.length > 0 && ` (${previewData.length} records)`}
                                </h3>
                                {previewData.length > 0 && (
                                    <button
                                        onClick={() => { setPreviewData([]); setFileName('') }}
                                        className="text-xs text-red-500 font-bold flex items-center hover:bg-red-50 px-2 py-1 rounded-lg"
                                    >
                                        <Trash2 className="w-3 h-3 mr-1" /> Clear
                                    </button>
                                )}
                            </div>

                            <div className="flex-1 overflow-auto max-h-[60vh]">
                                {previewData.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center p-12 text-slate-400 space-y-3">
                                        <div className="p-4 bg-slate-50 rounded-full">
                                            <FileText className="w-10 h-10 opacity-20" />
                                        </div>
                                        <p className="text-sm">Upload a file to see the data preview here.</p>
                                    </div>
                                ) : (
                                    <table className="min-w-full divide-y divide-slate-100">
                                        <thead className="bg-slate-50/50 sticky top-0">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-wider">Asset Name</th>
                                                <th className="px-6 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-wider">Type</th>
                                                <th className="px-6 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-wider">Serial #</th>
                                                <th className="px-6 py-3 text-left text-[10px] font-bold text-slate-400 uppercase tracking-wider">Location</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {previewData.map((asset, idx) => (
                                                <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                                    <td className="px-6 py-3 text-sm font-semibold text-slate-900">{asset.name}</td>
                                                    <td className="px-6 py-3 text-sm text-slate-600">{asset.type}</td>
                                                    <td className="px-6 py-3 text-sm font-mono text-slate-500">{asset.serialNumber}</td>
                                                    <td className="px-6 py-3 text-sm text-slate-600">{asset.location}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>

                            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
                                <button
                                    disabled={previewData.length === 0 || isProcessing}
                                    onClick={handleImport}
                                    className={`flex items-center px-8 py-3 rounded-xl font-bold transition-all shadow-lg ${previewData.length > 0 && !isProcessing
                                        ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-500/30 hover:-translate-y-0.5'
                                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                        }`}
                                >
                                    {isProcessing ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                                            Importing...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 className="w-5 h-5 mr-2" />
                                            Start Import Now
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="bg-white p-12 rounded-3xl shadow-sm border border-slate-200 text-center space-y-6 max-w-2xl mx-auto">
                    <div className={`w-20 h-20 rounded-3xl flex items-center justify-center mx-auto ${importResult.success ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                        {importResult.success ? <CheckCircle2 className="w-10 h-10" /> : <AlertCircle className="w-10 h-10" />}
                    </div>
                    <div className="space-y-2">
                        <h2 className="text-2xl font-bold text-slate-900">{importResult.success ? 'Import Complete!' : 'Import Failed'}</h2>
                        <p className="text-slate-500">{importResult.message}</p>
                    </div>

                    {importResult.created && importResult.created > 0 && (
                        <div className="bg-emerald-50 p-4 rounded-2xl inline-block px-8 border border-emerald-100">
                            <span className="text-emerald-700 font-bold block text-lg">{importResult.created}</span>
                            <span className="text-emerald-600 text-xs">Assets created successfully</span>
                        </div>
                    )}

                    {importResult.errors && importResult.errors.length > 0 && (
                        <div className="text-left bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden">
                            <div className="px-4 py-2 bg-slate-100 text-xs font-bold text-slate-500 uppercase tracking-wider">Errors Encountered ({importResult.errors.length})</div>
                            <div className="max-h-40 overflow-auto p-4 space-y-2">
                                {importResult.errors.map((err, i) => (
                                    <div key={i} className="text-xs text-red-600 flex items-start">
                                        <AlertCircle className="w-3 h-3 mr-2 mt-0.5 flex-shrink-0" />
                                        <span>Row {err.row}: {err.error}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="pt-4 flex items-center justify-center gap-4">
                        <button
                            onClick={() => router.push('/dashboard/assets')}
                            className="px-6 py-3 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition-all"
                        >
                            View All Assets
                        </button>
                        <button
                            onClick={() => { setImportResult(null); setPreviewData([]); setFileName('') }}
                            className="px-6 py-3 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-all"
                        >
                            Import More
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
