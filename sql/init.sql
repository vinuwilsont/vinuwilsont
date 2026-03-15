-- Database initialization script for Tablet Weaning Calculator
-- Run this against your SQL Server instance to set up the schema

CREATE DATABASE TabletWeaningDB;
GO

USE TabletWeaningDB;
GO

-- Stores each weaning schedule session
CREATE TABLE WeaningSession (
    id INT IDENTITY(1,1) PRIMARY KEY,
    drug_name NVARCHAR(100) NOT NULL DEFAULT 'Prednisone',
    starting_dose_mg INT NOT NULL,
    reduction_mg INT NOT NULL,
    reduction_interval_days INT NOT NULL,
    pills_25mg_initial INT NOT NULL,
    pills_5mg_initial INT NOT NULL,
    created_at DATETIME2 DEFAULT GETDATE()
);
GO

-- Stores daily schedule entries for each session
CREATE TABLE DailySchedule (
    id INT IDENTITY(1,1) PRIMARY KEY,
    session_id INT NOT NULL FOREIGN KEY REFERENCES WeaningSession(id) ON DELETE CASCADE,
    day_number INT NOT NULL,
    target_dose_mg INT NOT NULL,
    dose_taken_mg INT NOT NULL,
    pills_25mg_used INT NOT NULL,
    pills_5mg_used INT NOT NULL,
    pills_25mg_remaining INT NOT NULL,
    pills_5mg_remaining INT NOT NULL,
    note NVARCHAR(255) NULL
);
GO

CREATE INDEX IX_DailySchedule_SessionId ON DailySchedule(session_id);
GO
