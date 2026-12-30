document.getElementById('theme').addEventListener('change',event=>{
 document.querySelector('folio-book').setAttribute('theme',event.target.value)
})
if(location.protocol==='file:'){
 const localLinks=document.querySelectorAll('a[href="Folio-Kit.zip"]')
 localLinks.forEach(a=>{a.removeAttribute('download');a.href='START-HERE.html';a.textContent='Explore the kit'})
 document.querySelector('folio-book').removeAttribute('kit')
}
