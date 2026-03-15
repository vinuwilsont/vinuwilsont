import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const sessionId = request.nextUrl.searchParams.get("sessionId");

    if (!sessionId) {
      return NextResponse.json(
        { error: "sessionId query parameter is required" },
        { status: 400 }
      );
    }

    const pool = await getDb();

    const sessionResult = await pool
      .request()
      .input("sessionId", parseInt(sessionId, 10))
      .query("SELECT * FROM WeaningSession WHERE id = @sessionId");

    if (sessionResult.recordset.length === 0) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const scheduleResult = await pool
      .request()
      .input("sessionId", parseInt(sessionId, 10))
      .query(
        "SELECT * FROM DailySchedule WHERE session_id = @sessionId ORDER BY day_number"
      );

    return NextResponse.json({
      session: sessionResult.recordset[0],
      schedule: scheduleResult.recordset,
    });
  } catch (error) {
    console.error("Error fetching schedule:", error);
    return NextResponse.json(
      { error: "Failed to fetch schedule" },
      { status: 500 }
    );
  }
}
