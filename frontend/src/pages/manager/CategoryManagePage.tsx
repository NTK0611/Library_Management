import { useEffect,useState } from 'react'
import type { FormEvent } from 'react'
import Navbar from '../../components/Navbar'
import { categoryApi } from '../../api/categoryApi'
import type { Category } from '../../types'
export default function CategoryManagePage(){
 const [rows,setRows]=useState<Category[]>([]);const [name,setName]=useState('');const [description,setDescription]=useState('');const [error,setError]=useState('')
 const load=async()=>{try{setRows(await categoryApi.list())}catch{setError('Unable to load categories')}}
 useEffect(()=>{let active=true;categoryApi.list().then(data=>{if(active)setRows(data)}).catch(()=>{if(active)setError('Unable to load categories')});return()=>{active=false}},[])
 const submit=async(e:FormEvent)=>{e.preventDefault();try{await categoryApi.create({name,description});setName('');setDescription('');await load()}catch{setError('Unable to create category')}}
 const remove=async(id:string)=>{try{await categoryApi.remove(id);await load()}catch{setError('Unable to delete category')}}
 return <Navbar><div className="page"><div className="page-head"><div><h1>Category Management</h1><p>Add, review and remove book categories</p></div></div>{error&&<p className="error">{error}</p>}
 <form className="card card-pad toolbar" onSubmit={submit}><input required value={name} onChange={e=>setName(e.target.value)} placeholder="Category name"/><input value={description} onChange={e=>setDescription(e.target.value)} placeholder="Description"/><button className="btn" type="submit">Add category</button></form>
 <section className="card table-wrap"><table><thead><tr><th>Name</th><th>Slug</th><th>Description</th><th></th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.name}</td><td>{r.slug}</td><td>{r.description||'-'}</td><td><button className="btn danger small" type="button" onClick={()=>void remove(r.id)}>Delete</button></td></tr>)}</tbody></table>{rows.length===0&&<div className="empty">No categories found.</div>}</section></div></Navbar>
}
