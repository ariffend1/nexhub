"use client";

import { useState } from "react";
import { createNote } from "@/lib/actions/noteItems";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";

export default function NoteEditor({ userId, date }: { userId: string, date: Date }) {
    const [content, setContent] = useState("");
    const [ticketId, setTicketId] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const router = useRouter();

    const handleSave = async () => {
        if (!content.trim()) return;

        setIsSaving(true);
        try {
            const result = await createNote({
                content,
                date: date,
                type: "DAILY_LOG", // Default to daily log
                ticketId: ticketId || undefined,
            });

            if (result.success) {
                setContent(""); // Clear after save? Or keep? Usually clear for "add new note" style.
                setTicketId("");
                router.refresh(); // Refresh to show in summary
            } else {
                alert("Failed to save note");
            }
        } catch (err) {
            console.error(err);
            alert("Error saving note");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold mb-2">Add New Note</h3>

            <div className="space-y-3">
                {/* Ticket Link Input - Could be enhanced with a Combobox later */}
                <div>
                    <label className="text-xs text-gray-500 uppercase font-bold">Link to Ticket (Optional)</label>
                    <input
                        type="text"
                        placeholder="Ticket ID or Number"
                        className="w-full mt-1 p-2 text-sm border rounded dark:bg-gray-900 dark:border-gray-700"
                        value={ticketId}
                        onChange={(e) => setTicketId(e.target.value)}
                    />
                </div>

                {/* Content Area */}
                <div>
                    <label className="text-xs text-gray-500 uppercase font-bold">Content</label>
                    <textarea
                        className="w-full mt-1 p-2 h-32 text-sm border rounded dark:bg-gray-900 dark:border-gray-700 focus:ring-2 focus:ring-blue-500"
                        placeholder="What did you work on today?"
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                    />
                </div>

                <div className="flex justify-end">
                    <button
                        onClick={handleSave}
                        disabled={isSaving || !content.trim()}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors disabled:opacity-50"
                    >
                        {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Save Note
                    </button>
                </div>
            </div>
        </div>
    );
}
