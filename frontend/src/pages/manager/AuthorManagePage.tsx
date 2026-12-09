import { useEffect,useState } from 'react'
import type { FormEvent } from 'react'
import Navbar from '../../components/Navbar'
import { authorApi } from '../../api/authorApi'
import type { Author } from '../../types'
export default function AuthorManagePage(){
 const [rows,setRows]=useState<Author[]>([]);const [name,setName]=useState('');const [nationality,setNationality]=useState('');const [error,setError]=useState('')
 const load=async()=>{try{setRows(await authorApi.list())}catch{setError('Unable to load authors')}}
 useEffect(()=>{let active=true;authorApi.list().then(data=>{if(active)setRows(data)}).catch(()=>{if(active)setError('Unable to load authors')});return()=>{active=false}},[])
 const submit=async(e:FormEvent)=>{e.preventDefault();try{await authorApi.create({name,nationality});setName('');setNationality('');await load()}catch{setError('Unable to create author')}}
 const remove=async(id:string)=>{try{await authorApi.remove(id);await load()}catch{setError('Unable to delete author')}}
 return <Navbar><div className="page"><div className="page-head"><div><h1>Author Management</h1><p>Manage the library author catalog</p></div></div>{error&&<p className="error">{error}</p>}
 <form className="card card-pad toolbar" onSubmit={submit}><input required value={name} onChange={e=>setName(e.target.value)} placeholder="Author name"/><input value={nationality} onChange={e=>setNationality(e.target.value)} placeholder="Nationality"/><button className="btn" type="submit">Add author</button></form>
 <section className="card table-wrap"><table><thead><tr><th>Name</th><th>Nationality</th><th>Birth year</th><th></th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.name}</td><td>{r.nationality||'-'}</td><td>{r.birthYear||'-'}</td><td><button className="btn danger small" type="button" onClick={()=>void remove(r.id)}>Delete</button></td></tr>)}</tbody></table>{rows.length===0&&<div className="empty">No authors found.</div>}</section></div></Navbar>
}
