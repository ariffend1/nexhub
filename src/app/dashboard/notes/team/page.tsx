import { getSessionUser, getTeamNotes, getTeamMembers } from "@/lib/actions/noteItems";
import DailySummary, { NoteWithTicket } from "@/components/notes/DailySummary";
import dayjs from "dayjs";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Users } from "lucide-react";

export const metadata = {
    title: "Team Notes | NexHub",
};

export default async function TeamNotesPage({ searchParams }: { searchParams: { date?: string; userId?: string } }) {
    const currentUser = await getSessionUser();

    if (currentUser.role !== "MANAGER" && currentUser.role !== "ADMIN" && currentUser.role !== "SUPER_ADMIN") {
        redirect("/notes");
    }

    const teamMembersValues = await getTeamMembers();
    const teamMembers = teamMembersValues.success ? (teamMembersValues.data || []) : [];

    const dateStr = searchParams.date || new Date().toISOString();
    const currentDate = new Date(dateStr);
    const selectedUserId = searchParams.userId || (teamMembers.length > 0 ? teamMembers[0].id : "");

    let notes: NoteWithTicket[] = [];
    if (selectedUserId) {
        const start = dayjs(currentDate).startOf('day').toDate();
        const end = dayjs(currentDate).endOf('day').toDate();
        const notesResult = await getTeamNotes(selectedUserId, start, end);
        notes = notesResult.success ? (notesResult.data || []) : [];
    }

    return (
        <div className="container mx-auto p-6 max-w-6xl">
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Users className="w-6 h-6 text-blue-600" />
                        Team Work Notes
                    </h1>
                    <p className="text-gray-500 text-sm">Review daily logs from your team members.</p>
                </div>
                <Link href="/notes" className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600">
                    <ArrowLeft className="w-4 h-4" />
                    Back to My Notes
                </Link>
            </div>

            <div className="flex flex-col md:flex-row gap-6">
                {/* Left Column: Controls */}
                <div className="w-full md:w-1/3 space-y-6 print:hidden">
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 space-y-4">
                        <form className="space-y-4">
                            {/* Form auto-submits on change ideally, but for now we rely on explicit button or Enter */}
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Select Team Member</label>
                                <select
                                    name="userId"
                                    className="w-full p-2 border rounded dark:bg-gray-900"
                                    defaultValue={selectedUserId}
                                >
                                    {teamMembers.map(member => (
                                        <option key={member.id} value={member.id}>
                                            {member.name} ({member.role})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Select Date</label>
                                <input
                                    type="date"
                                    name="date"
                                    className="w-full p-2 border rounded dark:bg-gray-900"
                                    defaultValue={dayjs(currentDate).format("YYYY-MM-DD")}
                                />
                            </div>

                            <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white p-2 rounded">
                                View Notes
                            </button>
                        </form>
                    </div>

                    <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded text-sm text-blue-800 dark:text-blue-200">
                        <p className="font-semibold">Info</p>
                        <p>You are viewing notes as a Manager. You cannot edit or delete team members&apos; notes, only view and print them.</p>
                    </div>
                </div>

                {/* Right Column: Summary */}
                <div className="w-full md:w-2/3">
                    {selectedUserId ? (
                        <DailySummary notes={notes} date={currentDate} />
                    ) : (
                        <div className="text-center p-10 text-gray-500">Select a user to view their notes.</div>
                    )}
                </div>
            </div>
        </div>
    );
}
