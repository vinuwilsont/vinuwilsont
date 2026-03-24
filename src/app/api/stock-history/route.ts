import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const ticker = searchParams.get("ticker");

    const pool = await getDb();

    let query = `SELECT TOP 50 * FROM StockAnalysis`;
    const req = pool.request();

    if (ticker) {
      query += ` WHERE ticker = @ticker`;
      req.input("ticker", ticker.toUpperCase());
    }

    query += ` ORDER BY created_at DESC`;

    const result = await req.query(query);
    return NextResponse.json(result.recordset);
  } catch (error) {
    console.error("Error fetching stock history:", error);
    return NextResponse.json(
      { error: "Failed to fetch analysis history" },
      { status: 500 }
    );
  }
}
