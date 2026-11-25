'use strict';
window.toast = function(message, error=false){ const el=document.getElementById('toast'); if(!el)return; el.textContent=message; el.classList.toggle('error',error); el.classList.add('visible'); clearTimeout(window.toastTimer); window.toastTimer=setTimeout(()=>el.classList.remove('visible'),4500); };
