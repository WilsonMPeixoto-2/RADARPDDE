WITH ranked_documents AS (
    SELECT *, ROW_NUMBER() OVER (
        PARTITION BY drive_id, item_id
        ORDER BY version_sequence DESC
    ) AS version_rank
    FROM document_versions
), latest_documents AS (
    SELECT * FROM ranked_documents WHERE version_rank = 1
), documents_by_expense AS (
    SELECT expense_id, COUNT(*) AS document_count
    FROM latest_documents GROUP BY expense_id
), pendencies_by_expense AS (
    SELECT expense_id, COUNT(*) FILTER (WHERE status = 'open') AS open_count
    FROM pendencies GROUP BY expense_id
)
SELECT e.school_id, s.name AS school_name, e.competence, e.program,
       COUNT(*) AS expense_count, SUM(e.amount) AS total_amount,
       SUM(COALESCE(d.document_count, 0)) AS document_count,
       SUM(COALESCE(p.open_count, 0)) AS open_pendency_count,
       COUNT(*) FILTER (WHERE s.school_id IS NULL) AS missing_school_count
FROM expenses e
LEFT JOIN schools s USING (school_id)
LEFT JOIN documents_by_expense d USING (expense_id)
LEFT JOIN pendencies_by_expense p USING (expense_id)
GROUP BY e.school_id, s.name, e.competence, e.program
ORDER BY e.school_id, e.competence, e.program
