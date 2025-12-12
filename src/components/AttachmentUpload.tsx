
'use client'

import { useState, useEffect } from 'react'
import { Paperclip, X, File as FileIcon, Loader2 } from 'lucide-react'

interface Attachment {
    id: string
    fileName: string
    fileUrl: string
    fileType: string
    uploadedAt: string
}

export default function AttachmentUpload({ ticketId }: { ticketId: string }) {
    const [attachments, setAttachments] = useState<Attachment[]>([])
    const [isUploading, setIsUploading] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        fetchAttachments()
    }, [ticketId])

    const fetchAttachments = async () => {
        try {
            const res = await fetch(`/api/tickets/${ticketId}/attachments`)
            if (res.ok) {
                const data = await res.json()
                setAttachments(data)
            }
        } catch (err) {
            console.error('Failed to fetch attachments', err)
        }
    }

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        // Limit file size to 5MB
        if (file.size > 5 * 1024 * 1024) {
            setError('File size too large (max 5MB)')
            return
        }

        setIsUploading(true)
        setError('')

        const formData = new FormData()
        formData.append('file', file)

        try {
            const res = await fetch(`/api/tickets/${ticketId}/attachments`, {
                method: 'POST',
                body: formData
            })

            if (!res.ok) throw new Error('Upload failed')

            const newAttachment = await res.json()
            setAttachments([newAttachment, ...attachments])
        } catch (err) {
            setError('Failed to upload file')
        } finally {
            setIsUploading(false)
            // Reset input
            e.target.value = ''
        }
    }

    return (
        <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-gray-700">Attachments</h3>
                <label className="cursor-pointer inline-flex items-center px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm rounded-md transition-colors">
                    {isUploading ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                        <Paperclip className="w-4 h-4 mr-2" />
                    )}
                    <span>Attach File</span>
                    <input
                        type="file"
                        className="hidden"
                        onChange={handleFileChange}
                        disabled={isUploading}
                    />
                </label>
            </div>

            {error && <p className="text-xs text-red-500 mb-2">{error}</p>}

            <div className="space-y-2">
                {attachments.map((att) => (
                    <div key={att.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-md border border-gray-100">
                        <div className="flex items-center overflow-hidden">
                            <FileIcon className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                            <a
                                href={att.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-blue-600 hover:underline truncate"
                            >
                                {att.fileName}
                            </a>
                        </div>
                        <span className="text-xs text-gray-400 ml-2 whitespace-nowrap">
                            {new Date(att.uploadedAt).toLocaleDateString()}
                        </span>
                    </div>
                ))}

                {attachments.length === 0 && (
                    <p className="text-xs text-gray-400 italic">No attachments yet.</p>
                )}
            </div>
        </div>
    )
}
