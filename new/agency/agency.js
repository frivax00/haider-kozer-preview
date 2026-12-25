// The form checks the fields in the browser; nothing is sent anywhere.
const form=document.querySelector('.hcForm')
form.onsubmit=e=>{e.preventDefault();hcLang.put(form.querySelector('[role=status]'),'كل الحقول المطلوبة مكتملة. لم تُرسل أي بيانات.','All required fields are complete. No details were sent.')}
