import { useEffect,useState } from 'react'
import Navbar from '../../components/Navbar'
import api from '../../api/axiosClient'
type Fine={id:string;amount:number|string;reason:string;isPaid:boolean}
export default function FinePaymentPage(){
 const [rows,setRows]=useState<Fine[]>([]);const [error,setError]=useState('')
 const load=async()=>{try{const r=await api.get('/fines');setRows(r.data.data)}catch{setError('Unable to load fines')}}
 useEffect(()=>{void load()},[])
 const pay=async(id:string)=>{try{await api.post(`/fines/${id}/pay`);await load()}catch{setError('Unable to record payment')}}
 return <Navbar><div className="page"><div className="page-head"><div><h1>Fine Payments</h1><p>Review and collect outstanding fines</p></div></div>{error&&<p className="error">{error}</p>}
 <section className="card table-wrap"><table><thead><tr><th>Reason</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.reason}</td><td>{Number(r.amount).toLocaleString()} VND</td><td><span className={`badge ${r.isPaid?'paid':'unpaid'}`}>{r.isPaid?'Paid':'Unpaid'}</span></td><td>{!r.isPaid&&<button className="btn small" type="button" onClick={()=>void pay(r.id)}>Record payment</button>}</td></tr>)}</tbody></table>{rows.length===0&&<div className="empty">No fines found.</div>}</section></div></Navbar>
}
