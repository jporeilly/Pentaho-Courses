-- build_orderfact_review.sql - builds ORDERFACT_REVIEW, the fact table behind the
-- capstone's SalesReview cube: 300 copies of the Steel Wheels ORDERFACT rows
-- (2,996 x 300 = 898,800).
--
-- Database: sampledata, the Steel Wheels sample data in the lab machine's MySQL.
--   URL:  jdbc:mysql://localhost:3306/sampledata
--   User: pentaho_admin
-- Run the whole script in DBeaver (Execute SQL Script, Alt+X).
--
-- ORDERFACT_REVIEW has no primary key and no indexes on purpose: that is what
-- makes it slow. Making it fast is the capstone.

DROP TABLE IF EXISTS ORDERFACT_REVIEW;
DROP TABLE IF EXISTS REVIEW_DIGITS;

-- 0 to 9, crossed with itself to count copies.
CREATE TABLE REVIEW_DIGITS (D INT NOT NULL);
INSERT INTO REVIEW_DIGITS VALUES (0), (1), (2), (3), (4), (5), (6), (7), (8), (9);

-- The columns of ORDERFACT the cube uses, plus COPY_ID. No key, no index.
CREATE TABLE ORDERFACT_REVIEW (
    COPY_ID         INT          NOT NULL,
    ORDERNUMBER     INT,
    PRODUCTCODE     VARCHAR(15),
    CUSTOMERNUMBER  INT,
    TIME_ID         VARCHAR(10),
    STATUS          VARCHAR(15),
    QUANTITYORDERED INT,
    TOTALPRICE      DOUBLE
) ENGINE=InnoDB;

-- Copies 1 to 300. The capstone's verification figures assume 300; keep it.
INSERT INTO ORDERFACT_REVIEW
SELECT n.N, f.ORDERNUMBER, f.PRODUCTCODE, f.CUSTOMERNUMBER, f.TIME_ID,
       f.STATUS, f.QUANTITYORDERED, f.TOTALPRICE
FROM   ORDERFACT f
       CROSS JOIN (SELECT a.D * 100 + b.D * 10 + c.D + 1 AS N
                   FROM REVIEW_DIGITS a, REVIEW_DIGITS b, REVIEW_DIGITS c) n
WHERE  n.N <= 300;

COMMIT;

ANALYZE TABLE ORDERFACT_REVIEW;

-- Check: ORDERFACT 2,996 rows, ORDERFACT_REVIEW 898,800.
SELECT 'ORDERFACT' AS TABLE_NAME, COUNT(*) AS ROW_COUNT FROM ORDERFACT
UNION ALL
SELECT 'ORDERFACT_REVIEW', COUNT(*) FROM ORDERFACT_REVIEW;
