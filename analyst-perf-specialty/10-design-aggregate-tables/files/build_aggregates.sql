-- build_aggregates.sql - builds two aggregate tables for the SlowSales cube
-- from ORDERFACT_BIG.
--
-- Database: sampledata in MySQL (jdbc:mysql://localhost:3306/sampledata), as pentaho_admin.
-- Needs ORDERFACT_BIG from Profile a Slow Analyzer Report.
--
-- PERF_AGG_TERR_LINE_YEAR  collapsed: Territory x Line x Year, no foreign keys.
--                          Declared in the schema with <AggName>.
-- AGG_CUST_QTR_ORDERFACT_BIG
--                          keeps the CUSTOMERNUMBER foreign key, so every
--                          Markets and Customers level can join to it, with
--                          Year and Quarter collapsed. Product and Order
--                          Status are lost (rolled up to All). Matched by the
--                          schema's <AggPattern>, and its name also follows
--                          Mondrian's default agg_<anything>_<fact table> rule.
--
-- Every aggregate carries FACT_COUNT: how many fact rows each row stands for.

DROP TABLE IF EXISTS PERF_AGG_TERR_LINE_YEAR;
DROP TABLE IF EXISTS AGG_CUST_QTR_ORDERFACT_BIG;

CREATE TABLE PERF_AGG_TERR_LINE_YEAR AS
    SELECT c.TERRITORY,
           p.PRODUCTLINE,
           t.YEAR_ID,
           SUM(f.TOTALPRICE)      AS TOTALPRICE,
           SUM(f.QUANTITYORDERED) AS QUANTITYORDERED,
           COUNT(*)               AS FACT_COUNT
    FROM   ORDERFACT_BIG f
           JOIN CUSTOMER_W_TER c ON f.CUSTOMERNUMBER = c.CUSTOMERNUMBER
           JOIN PRODUCTS       p ON f.PRODUCTCODE    = p.PRODUCTCODE
           JOIN DIM_TIME       t ON f.TIME_ID        = t.TIME_ID
    GROUP BY c.TERRITORY, p.PRODUCTLINE, t.YEAR_ID;

CREATE TABLE AGG_CUST_QTR_ORDERFACT_BIG AS
    SELECT f.CUSTOMERNUMBER,
           t.YEAR_ID,
           t.QTR_NAME,
           SUM(f.TOTALPRICE)      AS TOTALPRICE,
           SUM(f.QUANTITYORDERED) AS QUANTITYORDERED,
           COUNT(*)               AS FACT_COUNT
    FROM   ORDERFACT_BIG f
           JOIN DIM_TIME t ON f.TIME_ID = t.TIME_ID
    GROUP BY f.CUSTOMERNUMBER, t.YEAR_ID, t.QTR_NAME;

COMMIT;

-- Check: each aggregate is a few hundred rows at most, and each one's
-- FACT_COUNT adds up to ORDERFACT_BIG's 599,200 rows.
SELECT 'ORDERFACT_BIG' AS TABLE_NAME, COUNT(*) AS ROW_COUNT, COUNT(*) AS FACT_ROWS
FROM   ORDERFACT_BIG
UNION ALL
SELECT 'PERF_AGG_TERR_LINE_YEAR', COUNT(*), SUM(FACT_COUNT) FROM PERF_AGG_TERR_LINE_YEAR
UNION ALL
SELECT 'AGG_CUST_QTR_ORDERFACT_BIG', COUNT(*), SUM(FACT_COUNT) FROM AGG_CUST_QTR_ORDERFACT_BIG;
