"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth"; // Adjust import path if needed, assuming standard NextAuth setup
import { WorkNote, WorkNoteType } from "@prisma/client";

export async function getSessionUser() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
        throw new Error("Unauthorized");
    }

    // Fetch full user object to get ID and Role
    const user = await prisma.user.findUnique({
        where: { email: session.user.email },
    });

    if (!user) throw new Error("User not found");
    return user;
}

export type CreateNoteInput = {
    content: string;
    date?: Date; // Defaults to now if not provided
    type?: WorkNoteType;
    ticketId?: string;
}

export async function createNote(input: CreateNoteInput) {
    try {
        const user = await getSessionUser();

        const note = await prisma.workNote.create({
            data: {
                content: input.content,
                date: input.date || new Date(),
                type: input.type || "DAILY_LOG",
                ticketId: input.ticketId || null,
                userId: user.id,
            },
        });

        revalidatePath("/notes");
        return { success: true, data: note };
    } catch (error) {
        console.error("Failed to create note:", error);
        return { success: false, error: "Failed to create note" };
    }
}

export async function updateNote(id: string, content: string) {
    try {
        const user = await getSessionUser();

        // Ensure ownership
        const existing = await prisma.workNote.findUnique({ where: { id } });
        if (!existing || existing.userId !== user.id) {
            throw new Error("Unauthorized");
        }

        const note = await prisma.workNote.update({
            where: { id },
            data: { content },
        });

        revalidatePath("/notes");
        return { success: true, data: note };
    } catch (error) {
        console.error("Failed to update note:", error);
        return { success: false, error: "Failed to update note" };
    }
}

export async function deleteNote(id: string) {
    try {
        const user = await getSessionUser();

        // Ensure ownership
        const existing = await prisma.workNote.findUnique({ where: { id } });
        if (!existing || existing.userId !== user.id) {
            throw new Error("Unauthorized");
        }

        await prisma.workNote.delete({ where: { id } });

        revalidatePath("/notes");
        return { success: true };
    } catch (error) {
        console.error("Failed to delete note:", error);
        return { success: false, error: "Failed to delete note" };
    }
}

export async function getMyNotes(startDate?: Date, endDate?: Date) {
    try {
        const user = await getSessionUser();

        const whereClause: any = {
            userId: user.id,
        };

        if (startDate && endDate) {
            whereClause.date = {
                gte: startDate,
                lte: endDate,
            };
        }

        const notes = await prisma.workNote.findMany({
            where: whereClause,
            include: {
                ticket: {
                    select: {
                        ticketNumber: true,
                        title: true,
                    }
                }
            },
            orderBy: {
                date: 'desc', // Recent first
            },
        });

        return { success: true, data: notes };
    } catch (error) {
        console.error("Failed to fetch notes:", error);
        return { success: false, error: "Failed to fetch notes" };
    }
}

// Manager function to view team notes
export async function getTeamNotes(targetUserId: string, startDate?: Date, endDate?: Date) {
    try {
        const currentUser = await getSessionUser();

        // Check if manager or admin
        if (currentUser.role !== "MANAGER" && currentUser.role !== "ADMIN" && currentUser.role !== "SUPER_ADMIN") {
            throw new Error("Unauthorized: Insufficient permissions");
        }

        const whereClause: any = {
            userId: targetUserId,
        };

        if (startDate && endDate) {
            whereClause.date = {
                gte: startDate,
                lte: endDate,
            };
        }

        const notes = await prisma.workNote.findMany({
            where: whereClause,
            include: {
                ticket: {
                    select: {
                        ticketNumber: true,
                        title: true,
                    }
                }
            },
            orderBy: {
                date: 'desc',
            },
        });

        return { success: true, data: notes };

    } catch (error) {
        console.error("Failed to fetch team notes:", error);
        return { success: false, error: "Failed to fetch team notes" };
    }
}

export async function getTeamMembers() {
    try {
        const currentUser = await getSessionUser();

        if (currentUser.role !== "MANAGER" && currentUser.role !== "ADMIN" && currentUser.role !== "SUPER_ADMIN") {
            throw new Error("Unauthorized");
        }

        const users = await prisma.user.findMany({
            where: {
                role: {
                    in: ["EMPLOYEE", "TECHNICIAN"]
                }
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true
            },
            orderBy: {
                name: 'asc'
            }
        });

        return { success: true, data: users };
    } catch (error) {
        console.error("Failed to fetch team members:", error);
        return { success: false, error: "Failed to fetch team members" };
    }
}
