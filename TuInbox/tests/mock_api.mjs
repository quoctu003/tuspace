// API transport stub for DOM unit tests only. Never included in website artifacts.
import {readFileSync} from 'node:fs';
export function mockApi(){
 const data=JSON.parse(readFileSync(new URL('./fixtures/inbox.json',import.meta.url),'utf8'));
 let profile={name:'Owner',bio:'Safe',defaultSeason:'dong',autoSeason:true,eventTheme:'default',motionEnabled:true,contactEnabled:true,featuredProjects:[],skillGroups:[],milestones:[]};
 const session={csrf:'qa-csrf',user:{id:'demo-owner',name:'Owner',email:'owner@example.test'},shopId:'demo-shop',shops:[{id:'demo-shop',name:'QA workspace',role:'owner'}],isSiteOwner:false,aiEnabled:false,geminiConfigured:false};
 const loungePosts=[{id:'lp-1',room:'general',senderId:'peer-1',senderName:'Minh Anh',recipientId:null,content:'Chào mọi người trên Tú Space!',kind:'text',pinned:false,reactions:{},createdAt:new Date().toISOString()}];
 const drops=[];
 const guestbook=[{id:'gb-1',authorId:'peer-1',authorName:'Minh Anh',badge:'Bạn đại học',mood:'✨',message:'Không gian 3D rất ấn tượng!',signature:'— Minh Anh —',accent:'cyan',pinned:true,approved:true,likes:2,createdAt:new Date().toISOString()}];
 const bookings=[];

 return async(input,options={})=>{
  const path=String(input),method=options.method||'GET';
  let body={};
  if(options.body){
   if(typeof FormData!=='undefined'&&options.body instanceof FormData){
    body=Object.fromEntries(options.body);
   }else if(typeof options.body==='string'){
    body=JSON.parse(options.body);
   }
  }
  if(path==='/api/lounge/bootstrap')return Response.json({
   rooms:[
    {id:'general',name:'Sảnh chung Tú Space',icon:'💬',desc:'Trò chuyện chung'},
    {id:'ai-lab',name:'Góc AI & Nghiên cứu',icon:'🧠',desc:'Thảo luận AI'},
    {id:'code-share',name:'Chia sẻ Code & Đồ án',icon:'💻',desc:'Gửi code'},
    {id:'chill',name:'Góc Âm nhạc & Đời sống',icon:'🎧',desc:'Thư giãn'}
   ],
   members:[
    {id:'demo-owner',name:'Owner',isSiteOwner:session.isSiteOwner,online:true},
    {id:'peer-1',name:'Minh Anh',isSiteOwner:false,online:true}
   ],
   messages:loungePosts,
   visitorThreads:[]
  });
  if(path==='/api/lounge/messages'&&method==='POST'){
   const room=body.recipientId?`dm:${[session.user.id,body.recipientId].sort().join(':')}`:(body.room||'general');
   const post={id:crypto.randomUUID(),room,senderId:session.user.id,senderName:session.user.name,recipientId:body.recipientId||null,content:body.content,kind:body.kind||'text',pinned:false,reactions:{},createdAt:new Date().toISOString()};
   loungePosts.push(post);
   return Response.json(post);
  }
  if(path.startsWith('/api/lounge/messages/')&&path.endsWith('/react')&&method==='POST'){
   const id=path.split('/')[4];
   const post=loungePosts.find(p=>p.id===id);
   post.reactions[body.emoji]=[session.user.id];
   return Response.json(post);
  }
  if(path==='/api/ailab/generate'&&method==='POST'){
   if(body.mode==='study')return Response.json({mode:'study',model:'gemini-3.5-flash-lite',provider:'Gemini',fallback:false,pack:{title:body.title||'Bộ thẻ AI QA',summary:'Tóm tắt cốt lõi từ tài liệu.',keyPoints:['Điểm nhấn 1','Điểm nhấn 2'],flashcards:[{front:'3D U-Net là gì?',back:'Mạng tích chập 3 chiều phân đoạn ảnh MRI.',tag:'AI'},{front:'Dice Loss dùng làm gì?',back:'Tối ưu độ chồng lấp vùng phân đoạn.',tag:'Loss'}],quiz:[{question:'Đâu là ưu điểm của Skip Connections?',options:['Giữ chi tiết không gian','Tăng lỗi','Xóa biên','Giảm chiều'],answerIndex:0,explanation:'Skip Connections truyền đặc trưng độ phân giải cao sang nhánh giải mã.'}]}});
   if(body.mode==='council')return Response.json({mode:'council',model:'gemini-3.5-flash-lite',provider:'Gemini',fallback:false,council:{advisors:[{role:'💻 Kiến Trúc Sư Kỹ Thuật',stance:'Ủng hộ Kiến trúc Sạch',analysis:'Ưu tiên nền tảng .NET 10 kết hợp AI mô-đun.'},{role:'💰 Chuyên Gia Tài Chính & ROI',stance:'Tối ưu Đòn bẩy',analysis:'Tập trung dự án tạo giá trị thực tiễn cao.'},{role:'⚖️ Người Phản Biện',stance:'Cảnh báo Rủi ro',analysis:'Tránh ôm đồm quá nhiều công nghệ cùng lúc.'},{role:'🚀 Chiến Lược Gia Đột Phá',stance:'Khác biệt hóa',analysis:'Xây dựng Personal OS độc bản.'}],verdict:'Kết hợp chiều sâu hệ thống .NET 10 và ứng dụng AI thực chiến.',actionSteps:['Hoàn thiện dự án cốt lõi','Đo lường hiệu năng thực tế','Công bố mã nguồn chuẩn']}});
   if(body.mode==='interview'){
    if(body.step==='question')return Response.json({mode:'interview',step:'question',data:{question:'Thiết kế hệ thống SSE chịu tải 50.000 kết nối trên .NET 10 như thế nào?',hint:'Chú ý backpressure và quản lý bộ nhớ.'}});
    return Response.json({mode:'interview',step:'evaluate',data:{score:92,grade:'Senior · Rất thuyết phục',strengths:'Nắm vững bất đồng bộ và tối ưu tài nguyên.',improvements:'Bổ sung kịch bản failover đa node.',modelAnswer:'Sử dụng Channel<T> có giới hạn kết hợp Redis Backplane.'}});
   }
   return Response.json({mode:body.mode,model:'gemini-3.5-flash-lite',provider:'Gemini',fallback:false,result:'### Kết quả phân tích chuẩn\n- Độ phức tạp `O(n)`.\n- Khung giờ `08:00 - 10:00`: Deep Work.'});
  }
  if(path==='/api/drop/mine')return Response.json(drops);
  if(path==='/api/drop'&&method==='POST'){
   const d={id:crypto.randomUUID(),pin:'482916',title:body.title||'Gói truyền nhanh',creatorName:session.user.name,hasText:!!body.textContent,textPreview:body.textContent||'',hasFile:false,fileName:'',fileSize:0,hasPassword:!!body.password,burnAfterRead:!!body.burnAfterRead,downloadCount:0,expiresAt:new Date(Date.now()+3600000).toISOString(),createdAt:new Date().toISOString(),_text:body.textContent||''};
   drops.push(d);
   return Response.json(d);
  }
  if(path==='/api/drop/claim'&&method==='POST'){
   const found=drops.find(d=>d.pin===String(body.pin||'').replace(/\D/g,''))||{id:'d1',pin:'482916',title:'Gói truyền nhanh',creatorName:'Owner',_text:'Clipboard bí mật QA'};
   return Response.json({requiresPassword:false,id:found.id,pin:found.pin,title:found.title,creatorName:found.creatorName,textContent:found._text||'Clipboard bí mật QA',fileName:'',fileSize:0,burnAfterRead:false,expiresAt:new Date(Date.now()+3600000).toISOString(),downloadUrl:null});
  }
  if(path==='/api/public/hub')return Response.json({csrf:'qa-csrf',ownerName:'Đỗ Quốc Tú',guestbook,busySlots:[]});
  if(path==='/api/guestbook'&&method==='POST'){
   const g={id:crypto.randomUUID(),authorId:session.user.id,authorName:body.authorName,badge:body.badge||'Bạn bè',mood:body.mood||'✨',message:body.message,signature:body.signature||'',accent:body.accent||'gold',pinned:false,approved:true,likes:0,createdAt:new Date().toISOString()};
   guestbook.unshift(g);
   return Response.json(g);
  }
  if(path==='/api/bookings'&&method==='GET')return Response.json(bookings);
  if(path==='/api/bookings'&&method==='POST'){
   const bk={id:crypto.randomUUID(),guestName:body.guestName,guestEmail:body.guestEmail,topic:body.topic||'project',title:body.title,note:body.note||'',slotStart:body.slotStart,durationMinutes:body.durationMinutes||30,meetMode:body.meetMode||'online',status:'pending',ownerReply:'',createdAt:new Date().toISOString(),ics:'BEGIN:VCALENDAR\r\nEND:VCALENDAR'};
   bookings.unshift(bk);
   return Response.json({booking:bk,ics:bk.ics});
  }
  if(path==='/api/admin/settings'&&method==='PUT'){session.settings={...body};return Response.json(session.settings);}
  if(path==='/api/admin/season'&&method==='PUT'){profile={...profile,defaultSeason:body.defaultSeason,autoSeason:!!body.autoSeason,eventTheme:body.eventTheme||profile.eventTheme||'default',motionEnabled:true};return Response.json(profile);}
  if(path==='/api/session')return Response.json(session);
  if(path==='/api/ai/models')return Response.json({currentModel:session.aiModel||'gemini-2.5-flash',defaultModel:'gemini-2.5-flash',live:true,models:['gemini-3.5-flash-lite','gemini-2.5-pro','gemini-2.5-flash']});
  if(path==='/api/ai/model'&&method==='PUT'){session.aiModel=body.model;return Response.json({ok:true,model:body.model});}
  if(path==='/api/bootstrap')return Response.json(data);
  if(path==='/api/public/profile')return Response.json(profile);
  if(path==='/api/profile'){profile={...body};return Response.json(profile);}
  if(path==='/api/gemini-key'&&method==='POST'){session.geminiConfigured=true;return Response.json({ok:true});}
  if(path==='/api/gemini-key'&&method==='DELETE'){session.geminiConfigured=false;return Response.json({ok:true});}
  if(path==='/api/chatbot/knowledge')return Response.json({answer:'Chỉ chủ website được chỉnh sửa CV công khai.',sources:[]});
  const [,collection,id]=path.replace('/api/','').split(/^([^/]+)\/?(.*)$/);
  if(collection==='records'){
   if(method==='POST'){const record={...body,id:crypto.randomUUID(),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};data.records.push(record);return Response.json(record);}
   if(method==='PATCH'){const item=data.records.find(x=>x.id===id);Object.assign(item,body);return Response.json(item);}
   if(method==='DELETE'){data.records=data.records.filter(x=>x.id!==id);return Response.json({ok:true});}
  }
  throw new Error('Unexpected simulated API request: '+path+' '+method);
 };
}
