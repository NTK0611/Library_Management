import { useEffect, useState } from 'react'
import Navbar from '../../components/Navbar'
import api from '../../api/axiosClient'
type CopyRow = { id: string; barcode: string; shelfLocation?: string | null; availabilityStatus: string; conditionStatus: string; book?: { title: string } }
export default function CopyManagePage() {
 const [rows,setRows]=useState<CopyRow[]>([]); const [barcode,setBarcode]=useState(''); const [error,setError]=useState('')
 const load=async()=>{try{const r=await api.get('/books/copies',{params:{barcode}});setRows(r.data.data)}catch{setError('Unable to load physical copies')}}
 useEffect(()=>{void load()},[])
 return <Navbar><div className="page"><div className="page-head"><div><h1>Physical Copies</h1><p>Search and manage book barcodes</p></div></div>
 {error&&<p className="error">{error}</p>}<div className="toolbar card card-pad"><input value={barcode} onChange={e=>setBarcode(e.target.value)} placeholder="Barcode"/><button className="btn" type="button" onClick={()=>void load()}>Search</button></div>
 <section className="card table-wrap"><table><thead><tr><th>Book</th><th>Barcode</th><th>Location</th><th>Availability</th><th>Condition</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.book?.title||'-'}</td><td>{r.barcode}</td><td>{r.shelfLocation||'-'}</td><td><span className={`badge ${r.availabilityStatus.toLowerCase()}`}>{r.availabilityStatus}</span></td><td>{r.conditionStatus}</td></tr>)}</tbody></table>{rows.length===0&&<div className="empty">No physical copies found.</div>}</section></div></Navbar>
}
