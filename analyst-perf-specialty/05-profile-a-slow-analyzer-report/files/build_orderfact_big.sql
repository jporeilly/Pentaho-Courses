-- build_orderfact_big.sql - builds ORDERFACT_BIG, the slow fact table for this
-- course: 200 copies of the Steel Wheels ORDERFACT rows (2,996 x 200 = 599,200).
--
-- Database: sampledata, the Steel Wheels sample data in the lab machine's MySQL.
--   URL:  jdbc:mysql://localhost:3306/sampledata
--   User: pentaho_admin
-- Run the whole script in DBeaver (Execute SQL Script, Alt+X).
--
-- ORDERFACT_BIG has no primary key and no indexes on purpose: that is what
-- makes it slow, and what Indexes and the Star Schema fixes.

DROP TABLE IF EXISTS ORDERFACT_BIG;
DROP TABLE IF EXISTS PERF_DIGITS;

-- 0 to 9, crossed with itself to count copies.
CREATE TABLE PERF_DIGITS (D INT NOT NULL);
INSERT INTO PERF_DIGITS VALUES (0), (1), (2), (3), (4), (5), (6), (7), (8), (9);

-- The columns of ORDERFACT the cube uses, plus COPY_ID. No key, no index.
CREATE TABLE ORDERFACT_BIG (
    COPY_ID         INT          NOT NULL,
    ORDERNUMBER     INT,
    PRODUCTCODE     VARCHAR(15),
    CUSTOMERNUMBER  INT,
    TIME_ID         VARCHAR(10),
    STATUS          VARCHAR(15),
    QUANTITYORDERED INT,
    TOTALPRICE      DOUBLE
) ENGINE=InnoDB;

-- Copies 1 to 200. Change 200 to make the table bigger or smaller; the
-- course's checkpoints assume 200.
INSERT INTO ORDERFACT_BIG
SELECT n.N, f.ORDERNUMBER, f.PRODUCTCODE, f.CUSTOMERNUMBER, f.TIME_ID,
       f.STATUS, f.QUANTITYORDERED, f.TOTALPRICE
FROM   ORDERFACT f
       CROSS JOIN (SELECT a.D * 100 + b.D * 10 + c.D + 1 AS N
                   FROM PERF_DIGITS a, PERF_DIGITS b, PERF_DIGITS c) n
WHERE  n.N <= 200;

COMMIT;

-- Fresh statistics, so the optimizer knows the table's size.
ANALYZE TABLE ORDERFACT_BIG;

-- Check: ORDERFACT 2,996 rows, ORDERFACT_BIG 599,200.
SELECT 'ORDERFACT' AS TABLE_NAME, COUNT(*) AS ROW_COUNT FROM ORDERFACT
UNION ALL
SELECT 'ORDERFACT_BIG', COUNT(*) FROM ORDERFACT_BIG;
