import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import { bookApi } from '../../api/bookApi'
import api from '../../api/axiosClient'
import { getErrorMessage } from '../../api/apiError'
import { useAuth } from '../../context/useAuth'
import { getAssetUrl } from '../../utils/assetUrl'
import type { Book } from '../../types'

export default function BookDetailPage(){
 const {user}=useAuth()
 const {id}=useParams(); const [book,setBook]=useState<Book|null>(null); const [message,setMessage]=useState('')
 useEffect(()=>{if(id)void bookApi.get(id).then(setBook).catch(()=>setMessage('Unable to load book information'))},[id])
 const reserve=async()=>{try{await api.post('/reservations',{bookId:id});setMessage('Reservation created successfully')}catch(error){setMessage(getErrorMessage(error))}}
 if(!book)return <Navbar><div className="page"><p>{message||'Loading...'}</p></div></Navbar>
 const categories=book.bookCategories?.map(x=>x.category.name).join(', ')||'-'
 const authors=book.bookAuthors?.map(x=>x.author.name).join(', ')||'-'
 const available=book.availableCopies ?? book.copies?.filter(x=>x.availabilityStatus==='AVAILABLE').length ?? 0
 const canReserve=(user?.role==='STUDENT'||user?.role==='LECTURER')&&available===0
 return <Navbar><div className="page"><section className="card card-pad">
  <div className="page-head"><div><h1>{book.title}</h1><p>{authors}</p></div>{canReserve&&<button className="btn" onClick={()=>void reserve()} type="button">Reserve</button>}</div>
  {book.coverImageUrl&&<img className="book-detail-cover" src={getAssetUrl(book.coverImageUrl)} crossOrigin={book.coverImageUrl.startsWith('/uploads/')?'anonymous':undefined} alt={`Cover of ${book.title}`} />}
  {message&&<p className="muted">{message}</p>}<p>{book.description||'No description available.'}</p>
  <div className="form-grid" style={{marginTop:20}}><p><strong>ISBN:</strong> {book.isbn}</p><p><strong>Publisher:</strong> {book.publisher||'-'}</p><p><strong>Year:</strong> {book.publishYear||'-'}</p><p><strong>Language:</strong> {book.language}</p><p><strong>Categories:</strong> {categories}</p><p><strong>Copies:</strong> {available}/{book.copies?.length||0} available</p></div>
 </section></div></Navbar>
}
