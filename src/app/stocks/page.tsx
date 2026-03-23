"use client";
import { useState } from "react";

interface AnalysisResult {
  ticker: string;
  currentPrice: number;
  targetPrice: number;
  timeHorizonDays: number;
  probabilityOfTarget: number;
  expectedReturn: number;
  annualizedVolatility: number;
  sharpeRatio: number;
  maxDrawdownProbability: number;
  confidenceInterval: { low: number; high: number };
  riskRewardRatio: number;
  technicalScore: number;
  fundamentalScore: number;
  compositeScore: number;
  recommendation: string;
  monteCarloPercentiles: {
    p10: number;
    p25: number;
    p50: number;
    p75: number;
    p90: number;
  };
  indicators: {
    sma20: number;
    sma50: number;
    sma200: number;
    rsi14: number;
    macdSignal: string;
    bollingerPosition: number;
    atr14: number;
    trendStrength: number;
  };
}

function ScoreBar({ score, label }: { score: number; label: string }) {
  const color =
    score >= 70 ? "bg-green-500" : score >= 50 ? "bg-yellow-500" : score >= 30 ? "bg-orange-500" : "bg-red-500";
  return (
    <div className="mb-2">
      <div className="flex justify-between text-sm mb-1">
        <span>{label}</span>
        <span className="font-semibold">{score}/100</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-3">
        <div className={`${color} h-3 rounded-full transition-all`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

function RecBadge({ rec }: { rec: string }) {
  const colors: Record<string, string> = {
    "Strong Buy": "bg-green-600 text-white",
    Buy: "bg-green-400 text-white",
    Hold: "bg-yellow-400 text-gray-900",
    Sell: "bg-orange-500 text-white",
    "Strong Sell": "bg-red-600 text-white",
  };
  return (
    <span className={`px-4 py-2 rounded-full font-bold text-lg ${colors[rec] || "bg-gray-300"}`}>
      {rec}
    </span>
  );
}

export default function StocksPage() {
  const [ticker, setTicker] = useState("AAPL");
  const [currentPrice, setCurrentPrice] = useState(185);
  const [targetPrice, setTargetPrice] = useState(210);
  const [timeHorizonDays, setTimeHorizonDays] = useState(90);
  const [riskFreeRate, setRiskFreeRate] = useState(0.05);
  const [dividendYield, setDividendYield] = useState(0.005);
  const [earningsGrowthPct, setEarningsGrowthPct] = useState(12);
  const [peRatio, setPeRatio] = useState(29);
  const [sectorPeRatio, setSectorPeRatio] = useState(25);
  const [debtToEquity, setDebtToEquity] = useState(0.45);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");

  async function runAnalysis() {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/stock-analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticker,
          currentPrice,
          targetPrice,
          timeHorizonDays,
          riskFreeRate,
          dividendYield,
          earningsGrowthPct,
          peRatio,
          sectorPeRatio,
          debtToEquity,
          useSampleData: true,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Analysis failed");
      }
      setResult(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Stock Probability Analyzer</h1>
        <p className="text-gray-600 mb-6">
          Monte Carlo simulation + technical &amp; fundamental analysis for US stocks
        </p>

        {/* Input Form */}
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Analysis Parameters</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ticker Symbol</label>
              <input
                type="text"
                value={ticker}
                onChange={(e) => setTicker(e.target.value.toUpperCase())}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="AAPL"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current Price ($)</label>
              <input
                type="number"
                min={0.01}
                step={0.01}
                value={currentPrice}
                onChange={(e) => setCurrentPrice(parseFloat(e.target.value) || 0)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Target Price ($)</label>
              <input
                type="number"
                min={0.01}
                step={0.01}
                value={targetPrice}
                onChange={(e) => setTargetPrice(parseFloat(e.target.value) || 0)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Time Horizon (days)</label>
              <input
                type="number"
                min={1}
                value={timeHorizonDays}
                onChange={(e) => setTimeHorizonDays(parseInt(e.target.value) || 1)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-medium text-blue-600 hover:text-blue-800">
              Advanced Parameters (Fundamentals &amp; Risk)
            </summary>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mt-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Risk-Free Rate</label>
                <input
                  type="number"
                  step={0.01}
                  min={0}
                  max={1}
                  value={riskFreeRate}
                  onChange={(e) => setRiskFreeRate(parseFloat(e.target.value) || 0)}
                  className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Dividend Yield</label>
                <input
                  type="number"
                  step={0.001}
                  min={0}
                  max={1}
                  value={dividendYield}
                  onChange={(e) => setDividendYield(parseFloat(e.target.value) || 0)}
                  className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Earnings Growth %</label>
                <input
                  type="number"
                  step={1}
                  value={earningsGrowthPct}
                  onChange={(e) => setEarningsGrowthPct(parseFloat(e.target.value) || 0)}
                  className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">P/E Ratio</label>
                <input
                  type="number"
                  step={0.1}
                  min={0}
                  value={peRatio}
                  onChange={(e) => setPeRatio(parseFloat(e.target.value) || 0)}
                  className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Sector P/E</label>
                <input
                  type="number"
                  step={0.1}
                  min={0}
                  value={sectorPeRatio}
                  onChange={(e) => setSectorPeRatio(parseFloat(e.target.value) || 0)}
                  className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Debt/Equity</label>
                <input
                  type="number"
                  step={0.01}
                  min={0}
                  value={debtToEquity}
                  onChange={(e) => setDebtToEquity(parseFloat(e.target.value) || 0)}
                  className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm"
                />
              </div>
            </div>
          </details>

          <button
            onClick={runAnalysis}
            disabled={loading}
            className="mt-5 px-6 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition"
          >
            {loading ? "Analyzing..." : "Run Probability Analysis"}
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-6">{error}</div>
        )}

        {/* Results */}
        {result && (
          <div className="space-y-6">
            {/* Summary Card */}
            <div className="bg-white rounded-xl shadow p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-2xl font-bold">{result.ticker}</h2>
                  <p className="text-gray-500">
                    ${result.currentPrice} &rarr; ${result.targetPrice} in {result.timeHorizonDays} days
                  </p>
                </div>
                <RecBadge rec={result.recommendation} />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-blue-50 rounded-lg p-4 text-center">
                  <div className="text-3xl font-bold text-blue-700">{result.probabilityOfTarget}%</div>
                  <div className="text-sm text-gray-600">Probability of Target</div>
                </div>
                <div className="bg-green-50 rounded-lg p-4 text-center">
                  <div className={`text-3xl font-bold ${result.expectedReturn >= 0 ? "text-green-700" : "text-red-600"}`}>
                    {result.expectedReturn > 0 ? "+" : ""}{result.expectedReturn}%
                  </div>
                  <div className="text-sm text-gray-600">Expected Return</div>
                </div>
                <div className="bg-purple-50 rounded-lg p-4 text-center">
                  <div className="text-3xl font-bold text-purple-700">{result.sharpeRatio}</div>
                  <div className="text-sm text-gray-600">Sharpe Ratio</div>
                </div>
                <div className="bg-orange-50 rounded-lg p-4 text-center">
                  <div className="text-3xl font-bold text-orange-700">{result.riskRewardRatio}</div>
                  <div className="text-sm text-gray-600">Risk/Reward</div>
                </div>
              </div>

              {/* Score Bars */}
              <ScoreBar score={result.technicalScore} label="Technical Score" />
              <ScoreBar score={result.fundamentalScore} label="Fundamental Score" />
              <ScoreBar score={result.compositeScore} label="Composite Score" />
            </div>

            {/* Monte Carlo Distribution */}
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="text-lg font-semibold mb-4">Monte Carlo Price Distribution (10,000 simulations)</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="px-4 py-2 text-left">Percentile</th>
                      <th className="px-4 py-2 text-right">Price</th>
                      <th className="px-4 py-2 text-right">Return</th>
                      <th className="px-4 py-2 text-left">Visual</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: "P10 (Bearish)", value: result.monteCarloPercentiles.p10 },
                      { label: "P25", value: result.monteCarloPercentiles.p25 },
                      { label: "P50 (Median)", value: result.monteCarloPercentiles.p50 },
                      { label: "P75", value: result.monteCarloPercentiles.p75 },
                      { label: "P90 (Bullish)", value: result.monteCarloPercentiles.p90 },
                    ].map((row) => {
                      const ret = ((row.value - result.currentPrice) / result.currentPrice * 100).toFixed(1);
                      const barWidth = Math.max(5, Math.min(100, (row.value / result.monteCarloPercentiles.p90) * 100));
                      return (
                        <tr key={row.label} className="border-b">
                          <td className="px-4 py-2 font-medium">{row.label}</td>
                          <td className="px-4 py-2 text-right font-mono">${row.value.toFixed(2)}</td>
                          <td className={`px-4 py-2 text-right font-mono ${parseFloat(ret) >= 0 ? "text-green-600" : "text-red-600"}`}>
                            {parseFloat(ret) > 0 ? "+" : ""}{ret}%
                          </td>
                          <td className="px-4 py-2">
                            <div className="w-full bg-gray-100 rounded h-4">
                              <div
                                className={`h-4 rounded ${parseFloat(ret) >= 0 ? "bg-green-400" : "bg-red-400"}`}
                                style={{ width: `${barWidth}%` }}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 text-sm text-gray-500">
                90% Confidence Interval: ${result.confidenceInterval.low.toFixed(2)} &ndash; ${result.confidenceInterval.high.toFixed(2)}
              </div>
            </div>

            {/* Risk Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl shadow p-6">
                <h3 className="text-lg font-semibold mb-4">Risk Metrics</h3>
                <dl className="space-y-3">
                  <div className="flex justify-between">
                    <dt className="text-gray-600">Annualized Volatility</dt>
                    <dd className="font-semibold">{result.annualizedVolatility}%</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-600">Drawdown Probability (&gt;20%)</dt>
                    <dd className="font-semibold text-orange-600">{result.maxDrawdownProbability}%</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-600">Sharpe Ratio</dt>
                    <dd className="font-semibold">{result.sharpeRatio}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-600">Risk/Reward Ratio</dt>
                    <dd className="font-semibold">{result.riskRewardRatio}</dd>
                  </div>
                </dl>
              </div>

              {/* Technical Indicators */}
              <div className="bg-white rounded-xl shadow p-6">
                <h3 className="text-lg font-semibold mb-4">Technical Indicators</h3>
                <dl className="space-y-3">
                  <div className="flex justify-between">
                    <dt className="text-gray-600">SMA 20 / 50 / 200</dt>
                    <dd className="font-mono text-sm">
                      ${result.indicators.sma20} / ${result.indicators.sma50} / ${result.indicators.sma200}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-600">RSI (14)</dt>
                    <dd className={`font-semibold ${result.indicators.rsi14 > 70 ? "text-red-600" : result.indicators.rsi14 < 30 ? "text-green-600" : ""}`}>
                      {result.indicators.rsi14}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-600">MACD Signal</dt>
                    <dd className={`font-semibold capitalize ${result.indicators.macdSignal === "bullish" ? "text-green-600" : result.indicators.macdSignal === "bearish" ? "text-red-600" : ""}`}>
                      {result.indicators.macdSignal}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-600">Bollinger Band Position</dt>
                    <dd className="font-semibold">{(result.indicators.bollingerPosition * 100).toFixed(1)}%</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-600">ATR (14)</dt>
                    <dd className="font-semibold">${result.indicators.atr14}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-600">Trend Strength</dt>
                    <dd className={`font-semibold ${result.indicators.trendStrength > 0 ? "text-green-600" : "text-red-600"}`}>
                      {result.indicators.trendStrength > 0 ? "+" : ""}{result.indicators.trendStrength}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
              <strong>Disclaimer:</strong> This analysis is for educational and informational purposes only.
              It does not constitute financial advice. Past performance and statistical models do not guarantee
              future results. Always consult a qualified financial advisor before making investment decisions.
              Monte Carlo simulations use randomized projections that will vary between runs.
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
