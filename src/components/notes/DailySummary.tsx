"use client";

import { WorkNote } from "@prisma/client";
import dayjs from "dayjs";
import { Printer, Trash2 } from "lucide-react";
import { deleteNote } from "@/lib/actions/noteItems";
import { useRouter } from "next/navigation";

export type NoteWithTicket = WorkNote & {
    ticket?: {
        ticketNumber: string;
        title: string;
    } | null;
};

export default function DailySummary({ notes, date }: { notes: NoteWithTicket[], date: Date }) {
    const router = useRouter();

    const handlePrint = () => {
        window.print();
    };

    const handleDelete = async (id: string) => {
        if (confirm("Are you sure you want to delete this note?")) {
            await deleteNote(id);
            router.refresh();
        }
    };

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700 h-full">
            <div className="flex justify-between items-center mb-6 print:hidden">
                <h2 className="text-xl font-bold">
                    Daily Log: {dayjs(date).format("MMMM D, YYYY")}
                </h2>
                <button
                    onClick={handlePrint}
                    className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 px-3 py-1 rounded text-sm transition-colors"
                >
                    <Printer className="w-4 h-4" />
                    Print Report
                </button>
            </div>

            {/* Print Header - Visible only when printing */}
            <div className="hidden print:block mb-8 border-b pb-4">
                <h1 className="text-2xl font-bold">Daily Work Report</h1>
                <p className="text-gray-600">Date: {dayjs(date).format("MMMM D, YYYY")}</p>
                <p className="text-gray-600">Generated from NexHub</p>
            </div>

            <div className="space-y-6">
                {notes.length === 0 ? (
                    <p className="text-gray-500 italic text-center py-10">No notes recorded for this day.</p>
                ) : (
                    notes.map((note) => (
                        <div key={note.id} className="border-b last:border-0 pb-4 dark:border-gray-700 group relative">
                            <div className="flex justify-between items-start">
                                <div className="flex-1">
                                    <p className="whitespace-pre-wrap text-gray-800 dark:text-gray-200 text-sm leading-relaxed">
                                        {note.content}
                                    </p>

                                    {note.ticket && (
                                        <div className="mt-2 inline-flex items-center px-2 py-1 rounded bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs">
                                            <span className="font-semibold mr-1">Ref:</span> {note.ticket.ticketNumber} - {note.ticket.title}
                                        </div>
                                    )}

                                    <p className="mt-2 text-xs text-gray-400">
                                        Logged at {dayjs(note.createdAt).format("h:mm A")}
                                    </p>
                                </div>

                                <button
                                    onClick={() => handleDelete(note.id)}
                                    className="opacity-0 group-hover:opacity-100 p-1 text-red-500 hover:bg-red-50 rounded transition-all print:hidden"
                                    title="Delete Note"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
