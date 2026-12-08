-- index_star_schema.sql - indexes the star schema behind the SlowSales cube
-- for the SQL Mondrian sends.
--
-- Database: sampledata in MySQL (jdbc:mysql://localhost:3306/sampledata), as pentaho_admin.
-- drop_star_indexes.sql removes every index this script creates. Run it first
-- if you run this script a second time: CREATE INDEX fails on a name that exists.
--
-- 1. The fact table: one index per foreign key, so a filter on a dimension
--    reaches only the matching fact rows instead of scanning all 599,200.
-- 2. The dimension tables: the level columns Mondrian filters and groups on,
--    so member lookups and WHERE clauses on them do not scan the dimension.

-- 1. Fact table foreign keys
CREATE INDEX IDX_OFB_TIME     ON ORDERFACT_BIG (TIME_ID);
CREATE INDEX IDX_OFB_PRODUCT  ON ORDERFACT_BIG (PRODUCTCODE);
CREATE INDEX IDX_OFB_CUSTOMER ON ORDERFACT_BIG (CUSTOMERNUMBER);

-- 2. Dimension level columns, top level first
CREATE INDEX IDX_DIM_TIME_YEAR_QTR    ON DIM_TIME (YEAR_ID, QTR_ID);
CREATE INDEX IDX_PRODUCTS_LINE        ON PRODUCTS (PRODUCTLINE);
CREATE INDEX IDX_CUSTOMER_TER_COUNTRY ON CUSTOMER_W_TER (TERRITORY, COUNTRY);

-- Fresh statistics, so the optimizer weighs the new indexes.
ANALYZE TABLE ORDERFACT_BIG, DIM_TIME, PRODUCTS, CUSTOMER_W_TER;

-- Check: the six indexes, one row per indexed column.
SELECT TABLE_NAME, INDEX_NAME, COLUMN_NAME
FROM   information_schema.STATISTICS
WHERE  TABLE_SCHEMA = DATABASE()
  AND  INDEX_NAME IN ('IDX_OFB_TIME', 'IDX_OFB_PRODUCT', 'IDX_OFB_CUSTOMER',
                      'IDX_DIM_TIME_YEAR_QTR', 'IDX_PRODUCTS_LINE', 'IDX_CUSTOMER_TER_COUNTRY')
ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX;
