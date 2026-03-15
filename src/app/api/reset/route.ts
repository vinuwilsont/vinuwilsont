import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function DELETE() {
  try {
    const pool = await getDb();
    await pool.request().query("DELETE FROM DailySchedule");
    await pool.request().query("DELETE FROM WeaningSession");
    return NextResponse.json({ message: "All sessions cleared" });
  } catch (error) {
    console.error("Error resetting data:", error);
    return NextResponse.json(
      { error: "Failed to reset data" },
      { status: 500 }
    );
  }
}
