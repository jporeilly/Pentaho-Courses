-- explain_slow_query.sql - asks MySQL how it would run the detail query the
-- Customers by Classic Cars 2005 report sends: one that no aggregate table
-- answers, so it reads ORDERFACT_BIG.
--
-- Database: sampledata in MySQL (jdbc:mysql://localhost:3306/sampledata).
-- Run it before and after index_star_schema.sql and compare the plans.
-- EXPLAIN FORMAT=TREE prints one line per step. For the fact table, f, look
-- for "Table scan on f" (every row read) or "Index lookup on f using ..."
-- (only the rows an index points at). EXPLAIN ANALYZE runs the query too and
-- adds the actual time and rows of each step.

EXPLAIN FORMAT=TREE
SELECT c.CUSTOMERNAME,
       SUM(f.TOTALPRICE)      AS SALES,
       SUM(f.QUANTITYORDERED) AS QUANTITY
FROM   ORDERFACT_BIG f,
       DIM_TIME t,
       PRODUCTS p,
       CUSTOMER_W_TER c
WHERE  f.TIME_ID        = t.TIME_ID
  AND  f.PRODUCTCODE    = p.PRODUCTCODE
  AND  f.CUSTOMERNUMBER = c.CUSTOMERNUMBER
  AND  t.YEAR_ID        = 2005
  AND  p.PRODUCTLINE    = 'Classic Cars'
GROUP BY c.CUSTOMERNAME;
