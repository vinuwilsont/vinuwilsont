// ============================================================================
// US Stock Investment Probability Algorithm
// Combines Monte Carlo simulation, technical indicators, and fundamental
// scoring to estimate probability distributions for stock price targets.
// ============================================================================

export interface StockInput {
  ticker: string;
  currentPrice: number;
  historicalPrices: number[];   // daily closing prices, most recent last
  targetPrice: number;
  timeHorizonDays: number;
  riskFreeRate?: number;        // annualized, default 0.05 (5%)
  dividendYield?: number;       // annualized, default 0
  earningsGrowthPct?: number;   // YoY earnings growth %, optional
  peRatio?: number;             // current P/E ratio, optional
  sectorPeRatio?: number;       // sector average P/E, optional
  debtToEquity?: number;        // D/E ratio, optional
}

export interface ProbabilityResult {
  ticker: string;
  currentPrice: number;
  targetPrice: number;
  timeHorizonDays: number;
  probabilityOfTarget: number;        // 0-100%
  expectedReturn: number;             // % expected return
  annualizedVolatility: number;       // %
  sharpeRatio: number;
  maxDrawdownProbability: number;     // probability of >20% drawdown
  confidenceInterval: { low: number; high: number }; // 90% CI of final price
  riskRewardRatio: number;
  technicalScore: number;             // 0-100
  fundamentalScore: number;           // 0-100
  compositeScore: number;             // 0-100 overall investment score
  recommendation: 'Strong Buy' | 'Buy' | 'Hold' | 'Sell' | 'Strong Sell';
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
    macdSignal: 'bullish' | 'bearish' | 'neutral';
    bollingerPosition: number;  // 0-1 where 0=lower band, 1=upper band
    atr14: number;
    trendStrength: number;      // -100 to 100
  };
}

// --- Statistical utilities ---------------------------------------------------

function mean(arr: number[]): number {
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function stddev(arr: number[]): number {
  const m = mean(arr);
  return Math.sqrt(arr.reduce((s, v) => s + (v - m) ** 2, 0) / (arr.length - 1));
}

function percentile(sorted: number[], p: number): number {
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

/** Box-Muller transform: generate standard normal random variate */
function randomNormal(): number {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/** Cumulative distribution function for standard normal */
function normalCDF(x: number): number {
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741;
  const a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x) / Math.SQRT2;
  const t = 1.0 / (1.0 + p * x);
  const y = 1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return 0.5 * (1.0 + sign * y);
}

// --- Technical indicators ----------------------------------------------------

function computeSMA(prices: number[], period: number): number {
  if (prices.length < period) return mean(prices);
  return mean(prices.slice(-period));
}

function computeRSI(prices: number[], period: number = 14): number {
  if (prices.length < period + 1) return 50; // neutral default
  const changes = [];
  for (let i = prices.length - period; i < prices.length; i++) {
    changes.push(prices[i] - prices[i - 1]);
  }
  const gains = changes.filter(c => c > 0);
  const losses = changes.filter(c => c < 0).map(c => Math.abs(c));
  const avgGain = gains.length > 0 ? mean(gains) : 0;
  const avgLoss = losses.length > 0 ? mean(losses) : 0.0001;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

function computeMACD(prices: number[]): { macd: number; signal: number; histogram: number } {
  const ema = (data: number[], span: number): number[] => {
    const k = 2 / (span + 1);
    const result = [data[0]];
    for (let i = 1; i < data.length; i++) {
      result.push(data[i] * k + result[i - 1] * (1 - k));
    }
    return result;
  };
  if (prices.length < 26) return { macd: 0, signal: 0, histogram: 0 };
  const ema12 = ema(prices, 12);
  const ema26 = ema(prices, 26);
  const macdLine = ema12.map((v, i) => v - ema26[i]);
  const signalLine = ema(macdLine.slice(-9), 9);
  const macd = macdLine[macdLine.length - 1];
  const signal = signalLine[signalLine.length - 1];
  return { macd, signal, histogram: macd - signal };
}

function computeBollingerPosition(prices: number[], period: number = 20): number {
  if (prices.length < period) return 0.5;
  const slice = prices.slice(-period);
  const mid = mean(slice);
  const sd = stddev(slice);
  const upper = mid + 2 * sd;
  const lower = mid - 2 * sd;
  const current = prices[prices.length - 1];
  if (upper === lower) return 0.5;
  return Math.max(0, Math.min(1, (current - lower) / (upper - lower)));
}

function computeATR(prices: number[], period: number = 14): number {
  if (prices.length < period + 1) return 0;
  const trs: number[] = [];
  for (let i = prices.length - period; i < prices.length; i++) {
    const high = prices[i] * 1.01; // approximate intraday range
    const low = prices[i] * 0.99;
    const prevClose = prices[i - 1];
    trs.push(Math.max(high - low, Math.abs(high - prevClose), Math.abs(low - prevClose)));
  }
  return mean(trs);
}

function computeTrendStrength(prices: number[]): number {
  // Linear regression slope normalized to -100..100
  const n = Math.min(prices.length, 50);
  const slice = prices.slice(-n);
  const xMean = (n - 1) / 2;
  const yMean = mean(slice);
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - xMean) * (slice[i] - yMean);
    den += (i - xMean) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  // Normalize: slope per day as % of mean price, scaled to -100..100
  const dailyPct = (slope / yMean) * 100;
  return Math.max(-100, Math.min(100, dailyPct * 20));
}

// --- Monte Carlo simulation --------------------------------------------------

function monteCarloSimulation(
  currentPrice: number,
  dailyMu: number,
  dailyVol: number,
  days: number,
  simulations: number = 10000
): number[] {
  const finalPrices: number[] = [];
  for (let s = 0; s < simulations; s++) {
    let price = currentPrice;
    for (let d = 0; d < days; d++) {
      const drift = (dailyMu - 0.5 * dailyVol ** 2);
      const shock = dailyVol * randomNormal();
      price *= Math.exp(drift + shock);
    }
    finalPrices.push(price);
  }
  return finalPrices.sort((a, b) => a - b);
}

// --- Scoring -----------------------------------------------------------------

function computeTechnicalScore(indicators: ProbabilityResult['indicators'], currentPrice: number): number {
  let score = 50; // start neutral

  // SMA alignment: price > SMA20 > SMA50 > SMA200 is bullish
  if (currentPrice > indicators.sma20) score += 5;
  if (currentPrice > indicators.sma50) score += 5;
  if (currentPrice > indicators.sma200) score += 10;
  if (indicators.sma20 > indicators.sma50) score += 5;
  if (indicators.sma50 > indicators.sma200) score += 5;

  // Reverse for bearish
  if (currentPrice < indicators.sma200) score -= 10;
  if (indicators.sma20 < indicators.sma50) score -= 5;

  // RSI
  if (indicators.rsi14 > 70) score -= 10; // overbought
  else if (indicators.rsi14 < 30) score += 10; // oversold (contrarian)
  else if (indicators.rsi14 >= 45 && indicators.rsi14 <= 55) score += 3; // neutral-healthy

  // MACD
  if (indicators.macdSignal === 'bullish') score += 8;
  else if (indicators.macdSignal === 'bearish') score -= 8;

  // Bollinger position
  if (indicators.bollingerPosition < 0.2) score += 5; // near lower band
  else if (indicators.bollingerPosition > 0.8) score -= 5;

  // Trend strength
  score += indicators.trendStrength * 0.1;

  return Math.max(0, Math.min(100, score));
}

function computeFundamentalScore(input: StockInput): number {
  let score = 50;

  if (input.earningsGrowthPct !== undefined) {
    if (input.earningsGrowthPct > 20) score += 15;
    else if (input.earningsGrowthPct > 10) score += 10;
    else if (input.earningsGrowthPct > 0) score += 5;
    else if (input.earningsGrowthPct < -10) score -= 15;
    else if (input.earningsGrowthPct < 0) score -= 5;
  }

  if (input.peRatio !== undefined && input.sectorPeRatio !== undefined) {
    const relPE = input.peRatio / input.sectorPeRatio;
    if (relPE < 0.7) score += 12; // undervalued
    else if (relPE < 0.9) score += 6;
    else if (relPE > 1.5) score -= 12; // overvalued
    else if (relPE > 1.2) score -= 6;
  }

  if (input.debtToEquity !== undefined) {
    if (input.debtToEquity < 0.3) score += 8;
    else if (input.debtToEquity < 0.6) score += 4;
    else if (input.debtToEquity > 1.5) score -= 10;
    else if (input.debtToEquity > 1.0) score -= 5;
  }

  if (input.dividendYield !== undefined && input.dividendYield > 0) {
    score += Math.min(8, input.dividendYield * 200); // up to +8 for 4%+ yield
  }

  return Math.max(0, Math.min(100, score));
}

function getRecommendation(composite: number): ProbabilityResult['recommendation'] {
  if (composite >= 80) return 'Strong Buy';
  if (composite >= 65) return 'Buy';
  if (composite >= 40) return 'Hold';
  if (composite >= 25) return 'Sell';
  return 'Strong Sell';
}

// --- Main algorithm ----------------------------------------------------------

export function analyzeStock(input: StockInput): ProbabilityResult {
  const {
    ticker,
    currentPrice,
    historicalPrices,
    targetPrice,
    timeHorizonDays,
    riskFreeRate = 0.05,
    dividendYield = 0,
  } = input;

  // Daily log returns
  const logReturns: number[] = [];
  for (let i = 1; i < historicalPrices.length; i++) {
    logReturns.push(Math.log(historicalPrices[i] / historicalPrices[i - 1]));
  }

  const dailyMu = mean(logReturns);
  const dailyVol = stddev(logReturns);
  const annualizedVol = dailyVol * Math.sqrt(252) * 100;

  // Technical indicators
  const sma20 = computeSMA(historicalPrices, 20);
  const sma50 = computeSMA(historicalPrices, 50);
  const sma200 = computeSMA(historicalPrices, 200);
  const rsi14 = computeRSI(historicalPrices, 14);
  const macdData = computeMACD(historicalPrices);
  const bollingerPosition = computeBollingerPosition(historicalPrices);
  const atr14 = computeATR(historicalPrices);
  const trendStrength = computeTrendStrength(historicalPrices);

  const macdSignal: 'bullish' | 'bearish' | 'neutral' =
    macdData.histogram > 0.5 ? 'bullish' :
    macdData.histogram < -0.5 ? 'bearish' : 'neutral';

  const indicators: ProbabilityResult['indicators'] = {
    sma20, sma50, sma200, rsi14, macdSignal, bollingerPosition, atr14, trendStrength,
  };

  // Monte Carlo simulation (Geometric Brownian Motion)
  const simPrices = monteCarloSimulation(currentPrice, dailyMu, dailyVol, timeHorizonDays, 10000);

  // Probability of hitting target
  const isUpside = targetPrice >= currentPrice;
  const hitsTarget = isUpside
    ? simPrices.filter(p => p >= targetPrice).length
    : simPrices.filter(p => p <= targetPrice).length;
  const probabilityMC = (hitsTarget / simPrices.length) * 100;

  // Analytical probability (Black-Scholes style for comparison, blended)
  const totalDrift = dailyMu * timeHorizonDays;
  const totalVol = dailyVol * Math.sqrt(timeHorizonDays);
  const d = (Math.log(targetPrice / currentPrice) - totalDrift) / totalVol;
  const analyticalProb = isUpside ? (1 - normalCDF(d)) * 100 : normalCDF(d) * 100;

  // Blend MC and analytical (70/30 weighting towards MC)
  const probabilityOfTarget = 0.7 * probabilityMC + 0.3 * analyticalProb;

  // Expected return from MC median
  const medianPrice = percentile(simPrices, 50);
  const expectedReturn = ((medianPrice - currentPrice) / currentPrice) * 100;

  // Sharpe ratio (annualized)
  const annualizedReturn = dailyMu * 252 * 100;
  const sharpeRatio = annualizedVol > 0
    ? (annualizedReturn - riskFreeRate * 100 + dividendYield * 100) / annualizedVol
    : 0;

  // Max drawdown probability (>20% decline)
  const drawdownThreshold = currentPrice * 0.8;
  const drawdownHits = simPrices.filter(p => p <= drawdownThreshold).length;
  const maxDrawdownProbability = (drawdownHits / simPrices.length) * 100;

  // 90% confidence interval
  const confidenceInterval = {
    low: Math.round(percentile(simPrices, 5) * 100) / 100,
    high: Math.round(percentile(simPrices, 95) * 100) / 100,
  };

  // Risk-reward ratio
  const potentialGain = Math.abs(targetPrice - currentPrice);
  const potentialLoss = Math.abs(currentPrice - confidenceInterval.low);
  const riskRewardRatio = potentialLoss > 0 ? Math.round((potentialGain / potentialLoss) * 100) / 100 : 0;

  // Scores
  const technicalScore = Math.round(computeTechnicalScore(indicators, currentPrice));
  const fundamentalScore = Math.round(computeFundamentalScore(input));

  // Composite: 40% technical, 30% fundamental, 30% probability-adjusted
  const probScore = Math.min(100, probabilityOfTarget * (isUpside ? 1 : 0.5) + (sharpeRatio > 0 ? sharpeRatio * 15 : 0));
  const compositeScore = Math.round(0.4 * technicalScore + 0.3 * fundamentalScore + 0.3 * probScore);

  return {
    ticker,
    currentPrice,
    targetPrice,
    timeHorizonDays,
    probabilityOfTarget: Math.round(probabilityOfTarget * 100) / 100,
    expectedReturn: Math.round(expectedReturn * 100) / 100,
    annualizedVolatility: Math.round(annualizedVol * 100) / 100,
    sharpeRatio: Math.round(sharpeRatio * 100) / 100,
    maxDrawdownProbability: Math.round(maxDrawdownProbability * 100) / 100,
    confidenceInterval,
    riskRewardRatio,
    technicalScore,
    fundamentalScore,
    compositeScore: Math.max(0, Math.min(100, compositeScore)),
    recommendation: getRecommendation(compositeScore),
    monteCarloPercentiles: {
      p10: Math.round(percentile(simPrices, 10) * 100) / 100,
      p25: Math.round(percentile(simPrices, 25) * 100) / 100,
      p50: Math.round(percentile(simPrices, 50) * 100) / 100,
      p75: Math.round(percentile(simPrices, 75) * 100) / 100,
      p90: Math.round(percentile(simPrices, 90) * 100) / 100,
    },
    indicators: {
      ...indicators,
      sma20: Math.round(sma20 * 100) / 100,
      sma50: Math.round(sma50 * 100) / 100,
      sma200: Math.round(sma200 * 100) / 100,
      rsi14: Math.round(rsi14 * 100) / 100,
      bollingerPosition: Math.round(bollingerPosition * 1000) / 1000,
      atr14: Math.round(atr14 * 100) / 100,
      trendStrength: Math.round(trendStrength * 100) / 100,
    },
  };
}

/** Generate sample historical prices for demo/testing using random walk */
export function generateSamplePrices(startPrice: number, days: number, annualVol: number = 0.25, annualDrift: number = 0.08): number[] {
  const dailyVol = annualVol / Math.sqrt(252);
  const dailyDrift = annualDrift / 252;
  const prices = [startPrice];
  for (let i = 1; i < days; i++) {
    const prev = prices[i - 1];
    const ret = dailyDrift + dailyVol * randomNormal();
    prices.push(prev * Math.exp(ret));
  }
  return prices.map(p => Math.round(p * 100) / 100);
}
