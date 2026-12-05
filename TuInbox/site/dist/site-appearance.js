export const defaultSettings = Object.freeze({productName:'Tú Space',registrationOpen:true,accentTheme:'cyan',motionQuality:'auto',announcement:''});
export function normalizeSettings(value={}) {
 return {...defaultSettings,productName:typeof value.productName==='string'&&value.productName.trim()?value.productName.slice(0,60):defaultSettings.productName,
  registrationOpen:value.registrationOpen!==false,accentTheme:['cyan','violet','emerald'].includes(value.accentTheme)?value.accentTheme:'cyan',
  motionQuality:value.motionQuality==='light'?'light':'auto',announcement:typeof value.announcement==='string'?value.announcement.slice(0,300):''};
}
export function applySiteSettings(value) {
 const settings=normalizeSettings(value);
 document.documentElement.dataset.accent=settings.accentTheme;
 document.querySelectorAll('[data-site-name]').forEach(el=>{el.textContent=settings.productName;});
 // Create text nodes instead of parsing public/admin supplied HTML.
 let notice=document.querySelector('#site-announcement');
 const target=document.querySelector('#page')||document.querySelector('.auth-form-wrap')||document.querySelector('main');
 if(!notice&&settings.announcement&&target){notice=document.createElement('aside');notice.id='site-announcement';notice.setAttribute('aria-label','Thông báo website');target.prepend(notice);}
 if(notice){notice.hidden=!settings.announcement;notice.textContent=settings.announcement;}
 document.querySelectorAll('[data-registration-link]').forEach(el=>{el.hidden=!settings.registrationOpen;});
 return settings;
}
