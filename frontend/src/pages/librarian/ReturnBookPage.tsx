import { useEffect,useState } from 'react'
import Navbar from '../../components/Navbar'
import api from '../../api/axiosClient'
type Row={id:string;dueDate:string;status:string;copy:{barcode:string;book:{title:string}}}
export default function ReturnBookPage(){
 const [rows,setRows]=useState<Row[]>([]);const [detailId,setDetailId]=useState('');const [condition,setCondition]=useState<'GOOD'|'DAMAGED'|'LOST'>('GOOD');const [message,setMessage]=useState('')
 useEffect(()=>{void api.get('/borrow-records').then(r=>setRows(r.data.data.flatMap((record:{details:Row[]})=>record.details.filter(d=>d.status==='BORROWED')))).catch(()=>setRows([]))},[])
 const submit=async()=>{try{await api.post(`/borrow-records/details/${detailId}/return`,{condition});setMessage('Return recorded successfully')}catch{setMessage('Unable to record return')}}
 return <Navbar><div className="page"><div className="page-head"><div><h1>Returns</h1><p>Record a copy return and condition</p></div></div>
 {message&&<p className="muted">{message}</p>}<div className="toolbar card card-pad"><select value={detailId} onChange={e=>setDetailId(e.target.value)}><option value="">Select active borrow</option>{rows.map(r=><option key={r.id} value={r.id}>{r.copy.book.title} — {r.copy.barcode}</option>)}</select><select value={condition} onChange={e=>setCondition(e.target.value as 'GOOD'|'DAMAGED'|'LOST')}><option value="GOOD">Good</option><option value="DAMAGED">Damaged</option><option value="LOST">Lost</option></select><button className="btn" type="button" onClick={()=>void submit()} disabled={!detailId}>Record return</button></div>
 </div></Navbar>
}
