import { Link } from 'react-router-dom'
import type { Book } from '../types'
import { getAssetUrl } from '../utils/assetUrl'

export default function BookCard({ book }: { book: Book }) {
  const authors = book.bookAuthors?.map(({ author }) => author.name).filter(Boolean) ?? []
  const categories = book.bookCategories?.map(({ category }) => category) ?? []

  return (
    <Link className="card book-card" to={`/books/${book.id}`} aria-label={`View ${book.title}`}>
      <div className="book-cover">
        {book.coverImageUrl ? <img src={getAssetUrl(book.coverImageUrl)} crossOrigin={book.coverImageUrl.startsWith('/uploads/') ? 'anonymous' : undefined} alt={`Cover of ${book.title}`} /> : <span aria-hidden="true">L</span>}
      </div>
      <div className="book-body">
        <h3>{book.title}</h3>
        <p className="muted">{authors.length ? authors.join(', ') : 'Author unavailable'}</p>
        <p className="muted">{book.publisher || 'Publisher unavailable'} · {book.publishYear ?? 'Year unavailable'}</p>
        <p className="muted">ISBN: {book.isbn}</p>
        {book.availableCopies !== undefined && <p className="muted">{book.availableCopies} copies available</p>}
        {categories.length > 0 && <div className="category-badges">
          {categories.map((category) => <span className="badge" key={category.id}>{category.name}</span>)}
        </div>}
      </div>
    </Link>
  )
}