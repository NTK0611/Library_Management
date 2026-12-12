interface PaginationProps {
  page: number
  pageSize: number
  totalItems: number
  onPageChange: (page: number) => void
  itemLabel?: string
  pageSizeOptions?: number[]
  onPageSizeChange?: (pageSize: number) => void
}

export default function Pagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  itemLabel = 'records',
  pageSizeOptions,
  onPageSizeChange,
}: PaginationProps) {
  if ((totalItems <= 0 && !(pageSizeOptions && onPageSizeChange)) || pageSize <= 0) return null

  const pageCount = Math.ceil(totalItems / pageSize)
  const visiblePageCount = Math.min(pageCount, 5)
  const firstPage = Math.min(Math.max(1, page - 2), pageCount - visiblePageCount + 1)
  const pages = Array.from({ length: visiblePageCount }, (_, index) => firstPage + index)
  const firstItem = totalItems > 0 ? (page - 1) * pageSize + 1 : 0
  const lastItem = Math.min(page * pageSize, totalItems)

  return (
    <nav className="pagination" aria-label="Page navigation">
      <span className="muted">Showing {firstItem.toLocaleString()}–{lastItem.toLocaleString()} of {totalItems.toLocaleString()} {itemLabel}</span>
      <div className="pagination-controls">
        {pageSizeOptions && onPageSizeChange && (
          <label className="page-size-control">
            <span>Per page</span>
            <select
              aria-label={`Results per page for ${itemLabel}`}
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
            >
              {pageSizeOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
        )}
        {pageCount > 1 && <>
          <button className="btn secondary" type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            Previous
          </button>
          {pages.map((pageNumber) => (
            <button
              className={pageNumber === page ? 'btn' : 'btn secondary'}
              type="button"
              key={pageNumber}
              aria-current={pageNumber === page ? 'page' : undefined}
              aria-label={`Page ${pageNumber}`}
              onClick={() => onPageChange(pageNumber)}
            >
              {pageNumber}
            </button>
          ))}
          <button className="btn secondary" type="button" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
            Next
          </button>
        </>}
      </div>
    </nav>
  )
}