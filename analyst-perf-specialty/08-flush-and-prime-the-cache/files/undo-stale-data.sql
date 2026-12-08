-- undo-stale-data.sql - removes the late 2005 rows stale-data.sql added, so
-- ORDERFACT_BIG holds its 599,200 rows again. Run it at the end of the lab.
--
-- Database: sampledata in MySQL (jdbc:mysql://localhost:3306/sampledata), as pentaho_admin.

DELETE FROM ORDERFACT_BIG WHERE COPY_ID = 201;

COMMIT;

SELECT COUNT(*) AS ROW_COUNT FROM ORDERFACT_BIG;
