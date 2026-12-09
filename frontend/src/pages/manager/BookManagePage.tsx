import { useEffect,useState } from 'react'
import Navbar from '../../components/Navbar'
import { bookApi } from '../../api/bookApi'
import type { Book } from '../../types'
export default function BookManagePage(){
 const [rows,setRows]=useState<Book[]>([]);const [search,setSearch]=useState('');const [error,setError]=useState('')
 const load=async()=>{try{setRows((await bookApi.list({search,limit:50})).items)}catch{setError('Unable to load books')}}
 useEffect(()=>{void load()},[])
 const remove=async(id:string)=>{try{await bookApi.remove(id);await load()}catch{setError('Unable to delete book')}}
 return <Navbar><div className="page"><div className="page-head"><div><h1>Book Management</h1><p>Search and manage book records</p></div></div>{error&&<p className="error">{error}</p>}
 <div className="toolbar card card-pad"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search books"/><button className="btn" type="button" onClick={()=>void load()}>Search</button></div>
 <section className="card table-wrap"><table><thead><tr><th>ISBN</th><th>Title</th><th>Publisher</th><th>Year</th><th></th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.isbn}</td><td>{r.title}</td><td>{r.publisher||'-'}</td><td>{r.publishYear||'-'}</td><td><button className="btn danger small" type="button" onClick={()=>void remove(r.id)}>Delete</button></td></tr>)}</tbody></table>{rows.length===0&&<div className="empty">No books found.</div>}</section></div></Navbar>
}
