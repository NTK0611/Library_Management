interface PaginationProps {
  page: number
  pageSize: number
  totalItems: number
  onPageChange: (page: number) => void
  itemLabel?: string
}

export default function Pagination({ page, pageSize, totalItems, onPageChange, itemLabel = 'records' }: PaginationProps) {
  const pageCount = Math.ceil(totalItems / pageSize)
  if (pageCount <= 1) return null

  const visiblePageCount = Math.min(pageCount, 5)
  const firstPage = Math.min(Math.max(1, page - 2), pageCount - visiblePageCount + 1)
  const pages = Array.from({ length: visiblePageCount }, (_, index) => firstPage + index)

  return (
    <nav className="pagination" aria-label="Page navigation">
      <span className="muted">{totalItems.toLocaleString()} {itemLabel}</span>
      <div className="pagination-controls">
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
      </div>
    </nav>
  )
}