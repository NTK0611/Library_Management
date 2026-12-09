import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import { bookApi } from '../../api/bookApi'
import { categoryApi } from '../../api/categoryApi'
import { authorApi } from '../../api/authorApi'
import type { Author, Book, Category } from '../../types'

export default function BookListPage() {
  const [books,setBooks]=useState<Book[]>([])
  const [categories,setCategories]=useState<Category[]>([])
  const [authors,setAuthors]=useState<Author[]>([])
  const [search,setSearch]=useState('')
  const [categoryId,setCategoryId]=useState('')
  const [authorId,setAuthorId]=useState('')
  const [publishYear,setPublishYear]=useState('')
  const [language,setLanguage]=useState('')
  const [availableOnly,setAvailableOnly]=useState(false)
  const [error,setError]=useState('')
  const load=async()=>{ try { setError(''); const [result, cats, authorList]=await Promise.all([bookApi.list({keyword:search,categoryId,authorId,publishYear:publishYear?Number(publishYear):undefined,language:language||undefined,availableOnly,page:1,limit:50}),categoryApi.list(),authorApi.list()]); setBooks(result.items); setCategories(cats); setAuthors(authorList) } catch { setError('Unable to load the book catalog') } }
  useEffect(()=>{
    let active=true
    Promise.all([bookApi.list({page:1,limit:50}),categoryApi.list(),authorApi.list()])
      .then(([result,cats,authorList])=>{if(!active)return;setBooks(result.items);setCategories(cats);setAuthors(authorList)})
      .catch(()=>{if(active)setError('Unable to load the book catalog')})
    return()=>{active=false}
  },[])
  return <Navbar><div className="page">
    <div className="page-head"><div><h1>Book Catalog</h1><p>Search and filter library resources</p></div></div>
    <div className="toolbar card card-pad"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Title, ISBN or publisher"/>
      <select value={categoryId} onChange={e=>setCategoryId(e.target.value)}><option value="">All categories</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <select value={authorId} onChange={e=>setAuthorId(e.target.value)}><option value="">All authors</option>{authors.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>
      <input type="number" min="0" value={publishYear} onChange={e=>setPublishYear(e.target.value)} placeholder="Publication year"/>
      <select value={language} onChange={e=>setLanguage(e.target.value)}><option value="">All languages</option><option>Vietnamese</option><option>English</option></select>
      <label className="availability-filter"><input type="checkbox" checked={availableOnly} onChange={e=>setAvailableOnly(e.target.checked)}/> Available copies only</label>
      <button className="btn" onClick={()=>void load()} type="button">Search</button>
    </div>
    {error&&<p className="error">{error}</p>}
    {books.length===0?<div className="card empty">No books found.</div>:<div className="book-grid">{books.map(book=><Link className="card book-card" key={book.id} to={`/books/${book.id}`}><div className="book-cover">{book.coverImageUrl?<img src={book.coverImageUrl} alt="" />:'L'}</div><div className="book-body"><h3>{book.title}</h3><p className="muted">{book.publisher||'-'} · {book.publishYear||'-'}</p><p className="muted">ISBN: {book.isbn}</p><div className="category-badges">{book.bookCategories?.map(item=><span className="badge" key={item.category.id}>{item.category.name}</span>)}</div></div></Link>)}</div>}
  </div></Navbar>
}
