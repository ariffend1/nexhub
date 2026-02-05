import { getSessionUser, getMyNotes } from "@/lib/actions/noteItems";
import NoteEditor from "@/components/notes/NoteEditor";
import DailySummary from "@/components/notes/DailySummary";
import dayjs from "dayjs";

export const metadata = {
    title: "My Work Notes | NexHub",
};

export default async function NotesPage({ searchParams }: { searchParams: { date?: string } }) {
    const user = await getSessionUser();

    // Parse date or default to today
    const dateStr = searchParams.date || new Date().toISOString();
    const currentDate = new Date(dateStr);

    // Set time range for the selected day
    const start = dayjs(currentDate).startOf('day').toDate();
    const end = dayjs(currentDate).endOf('day').toDate();

    const notesResult = await getMyNotes(start, end);
    const notes = notesResult.success ? (notesResult.data || []) : [];

    return (
        <div className="container mx-auto p-6 max-w-6xl">
            <div className="flex flex-col md:flex-row gap-6">

                {/* Left Column: Editor & Controls */}
                <div className="w-full md:w-1/3 space-y-6 print:hidden">
                    <div>
                        <h1 className="text-2xl font-bold mb-2">My Work Notes</h1>
                        <p className="text-gray-500 text-sm">Log your daily activities and tasks.</p>

                        {(user.role === "MANAGER" || user.role === "ADMIN" || user.role === "SUPER_ADMIN") && (
                            <div className="mt-4">
                                <a href="/dashboard/notes/team" className="inline-block w-full text-center bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 py-2 rounded text-sm font-medium transition-colors">
                                    View Team Notes
                                </a>
                            </div>
                        )}
                    </div>

                    <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                        <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Select Date</label>
                        {/* Simple date nav for now, can be improved with a Calendar component */}
                        <form className="flex gap-2">
                            <input
                                type="date"
                                name="date"
                                className="w-full p-2 border rounded dark:bg-gray-900"
                                defaultValue={dayjs(currentDate).format("YYYY-MM-DD")}
                                onChange={(e) => {
                                    // Simple client-side navigation via form submit or just rely on native behavior?
                                    // Actually, a form submission with GET is easiest for server components
                                }}
                            />
                            <button type="submit" className="bg-gray-100 px-3 py-2 rounded">Go</button>
                        </form>
                    </div>

                    <NoteEditor userId={user.id} date={currentDate} />
                </div>

                {/* Right Column: Summary / Feed */}
                <div className="w-full md:w-2/3">
                    <DailySummary notes={notes} date={currentDate} />
                </div>
            </div>
        </div>
    );
}
