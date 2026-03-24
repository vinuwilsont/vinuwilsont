import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { analyzeStock, generateSamplePrices, type StockInput } from "@/lib/stock-probability";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      ticker,
      currentPrice,
      historicalPrices,
      targetPrice,
      timeHorizonDays,
      riskFreeRate,
      dividendYield,
      earningsGrowthPct,
      peRatio,
      sectorPeRatio,
      debtToEquity,
      useSampleData,
    } = body;

    if (!ticker || !currentPrice || !targetPrice || !timeHorizonDays) {
      return NextResponse.json(
        { error: "Missing required fields: ticker, currentPrice, targetPrice, timeHorizonDays" },
        { status: 400 }
      );
    }

    // Use provided historical prices or generate sample data for demo
    const prices: number[] =
      historicalPrices && historicalPrices.length >= 30
        ? historicalPrices
        : useSampleData !== false
          ? generateSamplePrices(currentPrice, 252)
          : [];

    if (prices.length < 30) {
      return NextResponse.json(
        { error: "At least 30 historical price data points required" },
        { status: 400 }
      );
    }

    const input: StockInput = {
      ticker: ticker.toUpperCase(),
      currentPrice,
      historicalPrices: prices,
      targetPrice,
      timeHorizonDays,
      riskFreeRate,
      dividendYield,
      earningsGrowthPct,
      peRatio,
      sectorPeRatio,
      debtToEquity,
    };

    const result = analyzeStock(input);

    // Save to database
    try {
      const pool = await getDb();
      await pool
        .request()
        .input("ticker", result.ticker)
        .input("currentPrice", result.currentPrice)
        .input("targetPrice", result.targetPrice)
        .input("timeHorizonDays", result.timeHorizonDays)
        .input("probabilityOfTarget", result.probabilityOfTarget)
        .input("expectedReturn", result.expectedReturn)
        .input("annualizedVolatility", result.annualizedVolatility)
        .input("sharpeRatio", result.sharpeRatio)
        .input("maxDrawdownProbability", result.maxDrawdownProbability)
        .input("confidenceLow", result.confidenceInterval.low)
        .input("confidenceHigh", result.confidenceInterval.high)
        .input("riskRewardRatio", result.riskRewardRatio)
        .input("technicalScore", result.technicalScore)
        .input("fundamentalScore", result.fundamentalScore)
        .input("compositeScore", result.compositeScore)
        .input("recommendation", result.recommendation)
        .input("mcP10", result.monteCarloPercentiles.p10)
        .input("mcP25", result.monteCarloPercentiles.p25)
        .input("mcP50", result.monteCarloPercentiles.p50)
        .input("mcP75", result.monteCarloPercentiles.p75)
        .input("mcP90", result.monteCarloPercentiles.p90)
        .input("sma20", result.indicators.sma20)
        .input("sma50", result.indicators.sma50)
        .input("sma200", result.indicators.sma200)
        .input("rsi14", result.indicators.rsi14)
        .input("macdSignal", result.indicators.macdSignal)
        .input("bollingerPosition", result.indicators.bollingerPosition)
        .input("atr14", result.indicators.atr14)
        .input("trendStrength", result.indicators.trendStrength)
        .query(`
          INSERT INTO StockAnalysis
            (ticker, current_price, target_price, time_horizon_days,
             probability_of_target, expected_return, annualized_volatility,
             sharpe_ratio, max_drawdown_probability, confidence_low, confidence_high,
             risk_reward_ratio, technical_score, fundamental_score, composite_score,
             recommendation, mc_p10, mc_p25, mc_p50, mc_p75, mc_p90,
             sma20, sma50, sma200, rsi14, macd_signal, bollinger_position,
             atr14, trend_strength)
          VALUES
            (@ticker, @currentPrice, @targetPrice, @timeHorizonDays,
             @probabilityOfTarget, @expectedReturn, @annualizedVolatility,
             @sharpeRatio, @maxDrawdownProbability, @confidenceLow, @confidenceHigh,
             @riskRewardRatio, @technicalScore, @fundamentalScore, @compositeScore,
             @recommendation, @mcP10, @mcP25, @mcP50, @mcP75, @mcP90,
             @sma20, @sma50, @sma200, @rsi14, @macdSignal, @bollingerPosition,
             @atr14, @trendStrength)
        `);
    } catch {
      // Database save is optional - analysis still works without DB
      console.warn("Could not save analysis to database (DB may not be configured)");
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error analyzing stock:", error);
    return NextResponse.json(
      { error: "Failed to analyze stock" },
      { status: 500 }
    );
  }
}
