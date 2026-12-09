import { useEffect, useState } from 'react'
import Navbar from '../../components/Navbar'
import api from '../../api/axiosClient'
export default function MyReservationsPage(){
 const [rows,setRows]=useState<Array<{id:string;status:string;reservedAt:string;book:{title:string}}>>([])
 const load=()=>{void api.get('/reservations').then(r=>setRows(r.data.data)).catch(()=>setRows([]))}
 useEffect(load,[])
 const cancel=async(id:string)=>{await api.post(`/reservations/${id}/cancel`);load()}
 return <Navbar><div className="page"><div className="page-head"><div><h1>My Reservations</h1><p>Track reservation queue status</p></div></div><section className="card table-wrap"><table><thead><tr><th>Book</th><th>Reserved date</th><th>Status</th><th></th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.book.title}</td><td>{new Date(r.reservedAt).toLocaleDateString()}</td><td><span className={`badge ${r.status.toLowerCase()}`}>{r.status}</span></td><td>{r.status==='PENDING'&&<button className="btn danger small" type="button" onClick={()=>void cancel(r.id)}>Cancel</button>}</td></tr>)}</tbody></table>{rows.length===0&&<div className="empty">No reservations found.</div>}</section></div></Navbar>
}
