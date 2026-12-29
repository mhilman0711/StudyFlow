# Laporan Sesi Belajar

Open **Laporan** in the sidebar. Select a month and year, then choose
**Muat Turun Laporan PDF**. Years are populated from the account's actual task
deadlines and the current year.

The report uses the signed-in account's existing Supabase-backed task data.
Downloading is enabled only after account synchronization succeeds. It does not
create demo data or write report records to the database.

Tasks are filtered by deadline using ISO calendar dates. Overdue means an
unfinished task with a deadline before today in Asia/Kuala_Lumpur. Tasks due
today are not overdue. The Completed, Incomplete and Overdue lists are mutually
exclusive. The Incomplete summary counts all unfinished tasks, including overdue
ones. Status is the current task status, not a reconstructed historical snapshot.

Completion through the task button, task edit or learning reflection now stores
`completedAt` in the existing JSON payload. Reopening clears that timestamp.
Previously completed records without a completion timestamp show
**Tidak direkodkan**. No historical completion date is inferred.

The browser generates a searchable A4 PDF with an embedded locally hosted
Liberation Sans font, student name and email, summary, category tables and page
numbers. The font license is included in `frontend/public/fonts`. Long tables
continue onto additional pages. Empty months can also be downloaded with a
zero summary and an explicit empty state.

The output name follows
`StudyFlow_Laporan_Tugasan_Bulanan_December_2026.pdf`.

Pending deletions remain reportable until the existing Google Calendar deletion
workflow removes the record successfully.

Tests are in `frontend/tests/monthlyReport.test.mjs` and
`frontend/tests/reportPdf.test.mjs`. Synthetic records used in tests never enter
application storage or the real database.
