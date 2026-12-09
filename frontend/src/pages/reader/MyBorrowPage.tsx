import { useEffect, useState } from 'react'
import Navbar from '../../components/Navbar'
import api from '../../api/axiosClient'
export default function MyBorrowPage(){
 const [rows,setRows]=useState<Array<{id:string;borrowDate:string;details:Array<{id:string;dueDate:string;status:string;copy:{barcode:string;book:{title:string}}}>}>>([])
 useEffect(()=>{void api.get('/borrow-records').then(r=>setRows(r.data.data)).catch(()=>setRows([]))},[])
 return <Navbar> <div className="page"><div className="page-head"><div><h1>My Borrow Records</h1><p>Track due dates and return status</p></div></div><section className="card table-wrap">
 <table><thead><tr><th>Book</th><th>Barcode</th><th>Borrowed</th><th>Due date</th><th>Status</th></tr></thead><tbody>{rows.flatMap(r=>r.details.map(d=><tr key={d.id}><td>{d.copy.book.title}</td><td>{d.copy.barcode}</td><td>{new Date(r.borrowDate).toLocaleDateString('vi-VN')}</td><td>{new Date(d.dueDate).toLocaleDateString('vi-VN')}</td><td><span className={`badge ${d.status.toLowerCase()}`}>{d.status}</span></td></tr>))}</tbody></table>
 {rows.length===0&&<div className="empty">No borrow records found.</div>}
 </section></div></Navbar>
}
