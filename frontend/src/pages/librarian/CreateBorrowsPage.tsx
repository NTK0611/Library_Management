import { useState } from 'react'
import type { FormEvent } from 'react'
import Navbar from '../../components/Navbar'
import api from '../../api/axiosClient'
export default function CreateBorrowsPage() {
 const [borrowerId,setBorrowerId]=useState(''); const [copyIds,setCopyIds]=useState(''); const [message,setMessage]=useState('')
 const submit=async(e:FormEvent)=>{e.preventDefault();try{await api.post('/borrow-records',{borrowerId,copyIds:copyIds.split(',').map(x=>x.trim()).filter(Boolean),loanDays:14});setMessage('Borrow record created successfully')}catch{setMessage('Unable to create borrow record')}}
 return <Navbar><div className="page"><div className="page-head"><div><h1>Create Borrow Record</h1><p>Assign available copies to a borrower</p></div></div><form className="card card-pad form-grid" onSubmit={submit}>
 <label>Borrower ID<input required value={borrowerId} onChange={e=>setBorrowerId(e.target.value)} placeholder="User UUID"/></label>
 <label>Copy IDs<input required value={copyIds} onChange={e=>setCopyIds(e.target.value)} placeholder="Comma-separated copy UUIDs"/></label>
 <div className="full">{message&&<p className="muted">{message}</p>}<button className="btn" type="submit">Create record</button></div>
 </form></div></Navbar>
}
