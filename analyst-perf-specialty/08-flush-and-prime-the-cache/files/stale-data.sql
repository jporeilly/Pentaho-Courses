-- stale-data.sql - changes ORDERFACT_BIG behind Mondrian's back, as a nightly
-- load would, so the cached figures go stale.
--
-- Database: sampledata in MySQL (jdbc:mysql://localhost:3306/sampledata), as pentaho_admin.
--
-- Adds one copy of the 2005 orders (copy 201). The 2005 Sales and Quantity grow
-- by one two-hundredth; 2003 and 2004 do not change.

INSERT INTO ORDERFACT_BIG
SELECT 201, f.ORDERNUMBER, f.PRODUCTCODE, f.CUSTOMERNUMBER, f.TIME_ID,
       f.STATUS, f.QUANTITYORDERED, f.TOTALPRICE
FROM   ORDERFACT f
       JOIN DIM_TIME t ON f.TIME_ID = t.TIME_ID
WHERE  t.YEAR_ID = 2005;

COMMIT;

-- Check: the late rows, one per 2005 order line.
SELECT COUNT(*) AS LATE_ROWS FROM ORDERFACT_BIG WHERE COPY_ID = 201;
