import { ChevronLeft, ChevronRight, Inbox, Loader2 } from "lucide-react";

export function DataTable({
    columns,
    data,
    loading = false,
    emptyTitle = "No records found",
    emptyDescription = "There are no items matching your current view.",
    emptyAction = null,
    page = 1,
    pageSize = 8,
    onPageChange,
    totalItems,
}) {
    const total = totalItems ?? data.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(page, totalPages);
    const startIdx = (currentPage - 1) * pageSize;
    const paginatedRows = onPageChange ? data.slice(startIdx, startIdx + pageSize) : data;

    if (loading) {
        return (
            <div className="table-state">
                <Loader2 size={28} className="spin text-primary" />
                <p>Loading records...</p>
            </div>
        );
    }

    if (!data || data.length === 0) {
        return (
            <div className="table-state">
                <div className="empty-icon-wrap">
                    <Inbox size={26} />
                </div>
                <h4>{emptyTitle}</h4>
                <p>{emptyDescription}</p>
                {emptyAction && <div className="empty-action">{emptyAction}</div>}
            </div>
        );
    }

    return (
        <div className="table-wrapper">
            <div className="table-scroll">
                <table className="data-table">
                    <thead>
                        <tr>
                            {columns.map((col) => (
                                <th key={col.key} style={col.width ? { width: col.width } : undefined}>
                                    {col.header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedRows.map((row, rowIndex) => (
                            <tr key={row.id ?? rowIndex}>
                                {columns.map((col) => (
                                    <td key={col.key} className={col.className || ""}>
                                        {col.render ? col.render(row) : row[col.key] ?? "—"}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {onPageChange && total > pageSize && (
                <div className="table-pagination">
                    <span className="pagination-info">
                        Showing <strong>{startIdx + 1}</strong>–
                        <strong>{Math.min(startIdx + pageSize, total)}</strong> of{" "}
                        <strong>{total}</strong>
                    </span>
                    <div className="pagination-controls">
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onPageChange(currentPage - 1)}
                            disabled={currentPage <= 1}
                        >
                            <ChevronLeft size={15} />
                            Prev
                        </button>
                        <span className="page-indicator">
                            Page {currentPage} of {totalPages}
                        </span>
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onPageChange(currentPage + 1)}
                            disabled={currentPage >= totalPages}
                        >
                            Next
                            <ChevronRight size={15} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

