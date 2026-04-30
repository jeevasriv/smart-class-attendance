import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const Navbar = () => {

const [user,setUser] = useState(null)
const [password,setPassword] = useState("")
const [photo,setPhoto] = useState(null)

useEffect(()=>{

const u = JSON.parse(localStorage.getItem("user"))
setUser(u)

},[])

/* ===== LOGOUT ===== */

const logout = ()=>{

localStorage.removeItem("user")
window.location.href="/"

}

/* ===== CHANGE PASSWORD ===== */

const changePassword = async ()=>{

if(!password){
alert("Enter New Password")
return
}

await axios.post("http://localhost:5000/change-password",{
id:user.id,
password
})

alert("Password Changed ✅")

}

/* ===== UPLOAD PROFILE PHOTO ===== */

const uploadPhoto = async ()=>{

if(!photo){
alert("Select Photo")
return
}

const formData = new FormData()

formData.append("photo",photo)
formData.append("id",user.id)

await axios.post("http://localhost:5000/upload-photo",formData)

alert("Profile Updated ✅")

}

return (

<nav style={{
padding:"10px",
background:"#f0f0f0",
display:"flex",
justifyContent:"space-between",
alignItems:"center"
}}>

<div>

<Link to="/student" style={{ marginRight: "10px" }}>
Student Page
</Link>

<Link to="/teacher" style={{ marginRight: "10px" }}>
Teacher Page
</Link>

<Link to="/admin">
Admin Page
</Link>

</div>

{/* ===== PROFILE SECTION ===== */}

{user && (

<div style={{display:"flex",alignItems:"center",gap:"10px"}}>

<img
src={`https://ui-avatars.com/api/?name=${user.name}`}
width="40"
style={{borderRadius:"50%"}}
/>

<span>{user.name}</span>

<input
type="file"
onChange={(e)=>setPhoto(e.target.files[0])}
/>

<button onClick={uploadPhoto}>
Upload
</button>

<input
placeholder="New Password"
onChange={(e)=>setPassword(e.target.value)}
/>

<button onClick={changePassword}>
Change
</button>

<button className="logout-btn" onClick={logout}>
Logout
</button>

</div>

)}

</nav>

);

};

export default Navbar;