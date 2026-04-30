import { useState,useEffect } from "react"
import axios from "axios"

export default function Dashboard(){

const [students,setStudents] = useState(0)
const [blocked,setBlocked] = useState(0)

useEffect(()=>{

loadData()

},[])

const loadData = async ()=>{

const s = await axios.get("http://localhost:5000/total-students")
const b = await axios.get("http://localhost:5000/blocked-count")

setStudents(s.data.count)
setBlocked(b.data.count)

}

return(

<div style={{
display:"flex",
gap:"20px",
marginBottom:"20px"
}}>

<div style={{
padding:"20px",
background:"#d9f3ff"
}}>

<h3>Total Students</h3>
<h1>{students}</h1>

</div>

<div style={{
padding:"20px",
background:"#ffd9d9"
}}>

<h3>Blocked Students</h3>
<h1>{blocked}</h1>

</div>

</div>

)

}