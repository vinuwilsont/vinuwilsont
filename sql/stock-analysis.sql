-- Database schema for Stock Probability Analysis
-- Run this in your Azure SQL database after init.sql

-- Stores each stock analysis session
CREATE TABLE StockAnalysis (
    id INT IDENTITY(1,1) PRIMARY KEY,
    ticker NVARCHAR(10) NOT NULL,
    current_price DECIMAL(12,2) NOT NULL,
    target_price DECIMAL(12,2) NOT NULL,
    time_horizon_days INT NOT NULL,
    probability_of_target DECIMAL(6,2) NOT NULL,
    expected_return DECIMAL(8,2) NOT NULL,
    annualized_volatility DECIMAL(8,2) NOT NULL,
    sharpe_ratio DECIMAL(6,2) NOT NULL,
    max_drawdown_probability DECIMAL(6,2) NOT NULL,
    confidence_low DECIMAL(12,2) NOT NULL,
    confidence_high DECIMAL(12,2) NOT NULL,
    risk_reward_ratio DECIMAL(6,2) NOT NULL,
    technical_score INT NOT NULL,
    fundamental_score INT NOT NULL,
    composite_score INT NOT NULL,
    recommendation NVARCHAR(20) NOT NULL,
    mc_p10 DECIMAL(12,2) NOT NULL,
    mc_p25 DECIMAL(12,2) NOT NULL,
    mc_p50 DECIMAL(12,2) NOT NULL,
    mc_p75 DECIMAL(12,2) NOT NULL,
    mc_p90 DECIMAL(12,2) NOT NULL,
    sma20 DECIMAL(12,2) NOT NULL,
    sma50 DECIMAL(12,2) NOT NULL,
    sma200 DECIMAL(12,2) NOT NULL,
    rsi14 DECIMAL(6,2) NOT NULL,
    macd_signal NVARCHAR(10) NOT NULL,
    bollinger_position DECIMAL(5,3) NOT NULL,
    atr14 DECIMAL(12,2) NOT NULL,
    trend_strength DECIMAL(8,2) NOT NULL,
    created_at DATETIME2 DEFAULT GETDATE()
);

CREATE INDEX IX_StockAnalysis_Ticker ON StockAnalysis(ticker);
CREATE INDEX IX_StockAnalysis_CreatedAt ON StockAnalysis(created_at DESC);
