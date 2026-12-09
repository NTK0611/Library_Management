import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import { bookApi } from '../../api/bookApi'
import { categoryApi } from '../../api/categoryApi'
import type { Book, Category } from '../../types'

export default function BookListPage() {
  const [books,setBooks]=useState<Book[]>([])
  const [categories,setCategories]=useState<Category[]>([])
  const [search,setSearch]=useState('')
  const [categoryId,setCategoryId]=useState('')
  const [language,setLanguage]=useState('')
  const [error,setError]=useState('')
  const load=async()=>{ try { const [result, cats]=await Promise.all([bookApi.list({search,categoryId,language,limit:50}),categoryApi.list()]); setBooks(result.items); setCategories(cats) } catch { setError('Unable to load the book catalog') } }
  useEffect(()=>{ void load() },[])
  return <Navbar><div className="page">
    <div className="page-head"><div><h1>Book Catalog</h1><p>Search and filter library resources</p></div></div>
    <div className="toolbar card card-pad"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Title, ISBN or publisher"/>
      <select value={categoryId} onChange={e=>setCategoryId(e.target.value)}><option value="">All categories</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <select value={language} onChange={e=>setLanguage(e.target.value)}><option value="">All languages</option><option>Vietnamese</option><option>English</option></select>
      <button className="btn" onClick={()=>void load()} type="button">Search</button>
    </div>
    {error&&<p className="error">{error}</p>}
    {books.length===0?<div className="card empty">No books found.</div>:<div className="book-grid">{books.map(book=><Link className="card book-card" key={book.id} to={`/books/${book.id}`}><div className="book-cover">L</div><div className="book-body"><h3>{book.title}</h3><p className="muted">{book.publisher||'-'} · {book.publishYear||'-'}</p><p className="muted">ISBN: {book.isbn}</p></div></Link>)}</div>}
  </div></Navbar>
}
