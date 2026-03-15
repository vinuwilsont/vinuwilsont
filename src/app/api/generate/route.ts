import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { calculateSchedule } from "@/lib/calculator";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      drugName = "Prednisone",
      startingDoseMg = 60,
      reductionMg = 5,
      reductionIntervalDays = 2,
      pills25mgInitial = 30,
      pills5mgInitial = 60,
    } = body;

    const schedule = calculateSchedule({
      startingDoseMg,
      reductionMg,
      reductionIntervalDays,
      pills25mgInitial,
      pills5mgInitial,
    });

    // Save to SQL Server
    const pool = await getDb();

    const sessionResult = await pool
      .request()
      .input("drugName", drugName)
      .input("startingDoseMg", startingDoseMg)
      .input("reductionMg", reductionMg)
      .input("reductionIntervalDays", reductionIntervalDays)
      .input("pills25mgInitial", pills25mgInitial)
      .input("pills5mgInitial", pills5mgInitial)
      .query(`
        INSERT INTO WeaningSession
          (drug_name, starting_dose_mg, reduction_mg, reduction_interval_days, pills_25mg_initial, pills_5mg_initial)
        VALUES
          (@drugName, @startingDoseMg, @reductionMg, @reductionIntervalDays, @pills25mgInitial, @pills5mgInitial);
        SELECT SCOPE_IDENTITY() AS id;
      `);

    const sessionId = sessionResult.recordset[0].id;

    // Bulk insert daily entries
    const table = new (await import("mssql")).Table("DailySchedule");
    table.create = false;
    table.columns.add("session_id", (await import("mssql")).Int, { nullable: false });
    table.columns.add("day_number", (await import("mssql")).Int, { nullable: false });
    table.columns.add("target_dose_mg", (await import("mssql")).Int, { nullable: false });
    table.columns.add("dose_taken_mg", (await import("mssql")).Int, { nullable: false });
    table.columns.add("pills_25mg_used", (await import("mssql")).Int, { nullable: false });
    table.columns.add("pills_5mg_used", (await import("mssql")).Int, { nullable: false });
    table.columns.add("pills_25mg_remaining", (await import("mssql")).Int, { nullable: false });
    table.columns.add("pills_5mg_remaining", (await import("mssql")).Int, { nullable: false });
    table.columns.add("note", (await import("mssql")).NVarChar(255), { nullable: true });

    for (const entry of schedule) {
      table.rows.add(
        sessionId,
        entry.dayNumber,
        entry.targetDoseMg,
        entry.doseTakenMg,
        entry.pills25mgUsed,
        entry.pills5mgUsed,
        entry.pills25mgRemaining,
        entry.pills5mgRemaining,
        entry.note
      );
    }

    await pool.request().bulk(table);

    return NextResponse.json({ sessionId, schedule });
  } catch (error) {
    console.error("Error generating schedule:", error);
    return NextResponse.json(
      { error: "Failed to generate schedule. Check database connection." },
      { status: 500 }
    );
  }
}
