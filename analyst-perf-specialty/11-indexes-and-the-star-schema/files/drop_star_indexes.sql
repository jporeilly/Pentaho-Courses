-- drop_star_indexes.sql - removes the indexes index_star_schema.sql creates,
-- to measure the star schema without them again. Safe to run when some or
-- none of them exist.
--
-- Database: sampledata in MySQL (jdbc:mysql://localhost:3306/sampledata), as pentaho_admin.
-- MySQL has no DROP INDEX ... IF EXISTS, so each drop is built only when
-- information_schema lists the index.

SET @t = 'ORDERFACT_BIG';  SET @i = 'IDX_OFB_TIME';
SET @s = (SELECT IF(COUNT(*) > 0, CONCAT('ALTER TABLE ', @t, ' DROP INDEX ', @i), 'DO 0')
          FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @t AND INDEX_NAME = @i);
PREPARE d FROM @s; EXECUTE d; DEALLOCATE PREPARE d;

SET @t = 'ORDERFACT_BIG';  SET @i = 'IDX_OFB_PRODUCT';
SET @s = (SELECT IF(COUNT(*) > 0, CONCAT('ALTER TABLE ', @t, ' DROP INDEX ', @i), 'DO 0')
          FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @t AND INDEX_NAME = @i);
PREPARE d FROM @s; EXECUTE d; DEALLOCATE PREPARE d;

SET @t = 'ORDERFACT_BIG';  SET @i = 'IDX_OFB_CUSTOMER';
SET @s = (SELECT IF(COUNT(*) > 0, CONCAT('ALTER TABLE ', @t, ' DROP INDEX ', @i), 'DO 0')
          FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @t AND INDEX_NAME = @i);
PREPARE d FROM @s; EXECUTE d; DEALLOCATE PREPARE d;

SET @t = 'DIM_TIME';       SET @i = 'IDX_DIM_TIME_YEAR_QTR';
SET @s = (SELECT IF(COUNT(*) > 0, CONCAT('ALTER TABLE ', @t, ' DROP INDEX ', @i), 'DO 0')
          FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @t AND INDEX_NAME = @i);
PREPARE d FROM @s; EXECUTE d; DEALLOCATE PREPARE d;

SET @t = 'PRODUCTS';       SET @i = 'IDX_PRODUCTS_LINE';
SET @s = (SELECT IF(COUNT(*) > 0, CONCAT('ALTER TABLE ', @t, ' DROP INDEX ', @i), 'DO 0')
          FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @t AND INDEX_NAME = @i);
PREPARE d FROM @s; EXECUTE d; DEALLOCATE PREPARE d;

SET @t = 'CUSTOMER_W_TER'; SET @i = 'IDX_CUSTOMER_TER_COUNTRY';
SET @s = (SELECT IF(COUNT(*) > 0, CONCAT('ALTER TABLE ', @t, ' DROP INDEX ', @i), 'DO 0')
          FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = @t AND INDEX_NAME = @i);
PREPARE d FROM @s; EXECUTE d; DEALLOCATE PREPARE d;

-- Check: no course index is left.
SELECT COUNT(*) AS COURSE_INDEXES_LEFT
FROM   information_schema.STATISTICS
WHERE  TABLE_SCHEMA = DATABASE() AND INDEX_NAME LIKE 'IDX\_OFB\_%'
   OR  TABLE_SCHEMA = DATABASE() AND INDEX_NAME IN ('IDX_DIM_TIME_YEAR_QTR', 'IDX_PRODUCTS_LINE', 'IDX_CUSTOMER_TER_COUNTRY');
