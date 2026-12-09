import { useEffect, useState } from 'react'
import Navbar from '../../components/Navbar'
import api from '../../api/axiosClient'
export default function MyFinesPage(){
 const [rows,setRows]=useState<Array<{id:string;amount:number|string;reason:string;isPaid:boolean;description?:string|null}>>([])
 useEffect(()=>{void api.get('/fines').then(r=>setRows(r.data.data)).catch(()=>setRows([]))},[])
 return <Navbar><div className="page"><div className="page-head"><div><h1>My Fines</h1><p>Review fines assigned to this account</p></div></div><section className="card table-wrap"><table><thead><tr><th>Reason</th><th>Amount</th><th>Description</th><th>Status</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.reason}</td><td>{Number(r.amount).toLocaleString()} VND</td><td>{r.description||'-'}</td><td><span className={`badge ${r.isPaid?'paid':'unpaid'}`}>{r.isPaid?'Paid':'Unpaid'}</span></td></tr>)}</tbody></table>{rows.length===0&&<div className="empty">No fines found.</div>}</section></div></Navbar>
}
