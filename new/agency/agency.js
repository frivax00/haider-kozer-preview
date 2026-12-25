// The form checks the fields in the browser; nothing is sent anywhere.
const form=document.querySelector('.hcForm')
form.onsubmit=e=>{e.preventDefault();form.querySelector('[role=status]').textContent='All required fields are complete. No details were sent.'}
