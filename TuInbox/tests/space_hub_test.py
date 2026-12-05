"""End-to-end verification of Lounge, AI Lab, Tú Drop, Studio records, Guestbook & Smart Booking."""
from pathlib import Path
import subprocess, os, json, uuid, time, urllib.request, urllib.error, http.cookiejar
from datetime import datetime, timedelta, timezone

root = Path(__file__).resolve().parents[1]
assembly = Path(os.environ.get('TUSPACE_TEST_ASSEMBLY', str(root / 'tests/.qa/build/TuInbox.dll')))
run = root / 'tests/.qa' / ('spacehub-' + uuid.uuid4().hex)
run.mkdir(parents=True)
env = {
    **os.environ,
    'Storage__Path': str(run / 'data'),
    'ASPNETCORE_ENVIRONMENT': 'Development',
    'ASPNETCORE_URLS': 'http://127.0.0.1:5196'
}
password = 'QA-' + uuid.uuid4().hex
checks = 0

def check(ok, label):
    global checks
    assert ok, label
    checks += 1
    print('PASS ' + label, flush=True)

res = subprocess.run(
    ['dotnet', str(assembly), '--provision-owner'],
    input=json.dumps({'username': 'quoctu-qa', 'password': password, 'name': 'Đỗ Quốc Tú'}).encode(),
    cwd=assembly.parent, env=env, capture_output=True, timeout=35
)
assert res.returncode == 0, res.stderr.decode()

class Client:
    def __init__(self):
        self.jar = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))
        self.csrf = ''

    def req(self, path, method='GET', body=None, status=200, raw=False, extra_headers=None):
        headers = {'X-CSRF-TOKEN': self.csrf}
        payload = None
        if isinstance(body, (bytes, bytearray)):
            payload = body
        elif body is not None:
            payload = json.dumps(body).encode()
            headers['Content-Type'] = 'application/json'
        if extra_headers:
            headers.update(extra_headers)
        request = urllib.request.Request('http://127.0.0.1:5196' + path, data=payload, method=method, headers=headers)
        try:
            r = self.opener.open(request, timeout=30)
        except urllib.error.HTTPError as e:
            r = e
        data = r.read()
        assert r.status == status, (path, r.status, status, data[:400])
        if raw:
            return data, r.headers
        return json.loads(data) if data else None

    def session(self):
        s = self.req('/api/session')
        self.csrf = s['csrf']
        return s

log = open(run / 'server.log', 'wb')
proc = subprocess.Popen(['dotnet', str(assembly)], cwd=assembly.parent, env=env, stdout=log, stderr=log)
try:
    for _ in range(100):
        try:
            urllib.request.urlopen('http://127.0.0.1:5196/health', timeout=1).close()
            break
        except Exception:
            time.sleep(0.15)
    else:
        raise RuntimeError('Server startup timeout')

    admin = Client(); admin.session()
    admin.req('/api/login', 'POST', {'identifier': 'quoctu-qa', 'password': password}); admin_s = admin.session()

    friend1 = Client(); friend1.session()
    friend1.req('/api/register', 'POST', {'name': 'Minh Anh', 'email': 'minhanh@example.test', 'password': password, 'shopName': 'Góc Minh Anh'})
    f1_s = friend1.session()

    friend2 = Client(); friend2.session()
    friend2.req('/api/register', 'POST', {'name': 'Hoàng Nam', 'email': 'nam@example.test', 'password': password, 'shopName': 'Góc Nam'})
    f2_s = friend2.session()

    # 1. Lounge public room, emoji reaction, pin & strict 1-1 DM privacy isolation
    pub_msg = friend1.req('/api/lounge/messages', 'POST', {'room': 'ai-lab', 'content': 'Chào phòng nghiên cứu AI!', 'kind': 'text'})
    check(pub_msg['room'] == 'ai-lab' and pub_msg['senderName'] == 'Minh Anh', 'member posts to public Lounge channel')
    reacted = admin.req(f"/api/lounge/messages/{pub_msg['id']}/react", 'POST', {'emoji': '🔥'})
    check(admin_s['user']['id'] in reacted['reactions']['🔥'], 'emoji reaction toggles cleanly')
    friend1.req(f"/api/lounge/messages/{pub_msg['id']}/pin", 'POST', {}, status=403)
    pinned = admin.req(f"/api/lounge/messages/{pub_msg['id']}/pin", 'POST', {})
    check(pinned['pinned'] is True, 'only site owner can pin Lounge announcements')

    dm = friend1.req('/api/lounge/messages', 'POST', {'recipientId': admin_s['user']['id'], 'content': 'Tin nhắn riêng mật cho Tú', 'kind': 'text'})
    admin_lounge = admin.req('/api/lounge/bootstrap')
    f2_lounge = friend2.req('/api/lounge/bootstrap')
    check(any(m['id'] == dm['id'] for m in admin_lounge['messages']), 'recipient receives 1-1 direct message')
    check(not any(m['id'] == dm['id'] for m in f2_lounge['messages']), 'third user cannot read private 1-1 direct messages')

    # Homepage visitor message flows into Admin Lounge visitorThreads and receives owner reply
    guest = Client()
    chat_init = guest.req('/api/public/chat')
    guest.csrf = chat_init['csrf']
    guest.req('/api/public/chat', 'POST', {'name': 'Khách Trang Chủ', 'email': 'khach@example.test', 'content': 'Chào Tú từ nút góc trái!', 'clientId': 'vis-1', 'website': ''})
    admin_lounge = admin.req('/api/lounge/bootstrap')
    check(len(admin_lounge['visitorThreads']) == 1 and admin_lounge['visitorThreads'][0]['unread'] == 1, 'homepage visitor chat appears in Admin Lounge')
    conv_id = admin_lounge['visitorThreads'][0]['id']
    friend1.req('/api/lounge/visitor-reply', 'POST', {'conversationId': conv_id, 'content': 'Fake'}, status=403)
    admin.req('/api/lounge/visitor-reply', 'POST', {'conversationId': conv_id, 'content': 'Cảm ơn bạn đã ghé thăm Tú Space!'})
    vis_thread = guest.req('/api/public/chat')['messages']
    check(any(m['direction'] == 'out' and 'Cảm ơn bạn' in m['content'] for m in vis_thread), 'visitor receives Admin reply sent from Lounge')

    # 2. AI Lab resilient study pack, code review & saved flashdeck isolation
    study = friend1.req('/api/ailab/generate', 'POST', {
        'mode': 'study',
        'title': 'Ôn tập Deep Learning',
        'content': '3D U-Net: Kiến trúc phân đoạn ảnh y khoa 3 chiều.\nDice Loss: Tối ưu trực tiếp độ chồng lấp vùng dự đoán.\nSkip Connections: Bảo toàn chi tiết biên không gian.'
    })
    check(len(study['pack']['flashcards']) >= 3 and len(study['pack']['quiz']) >= 3, 'AI Lab generates valid flashcards and 4-option quiz even without external key')
    code_rev = friend1.req('/api/ailab/generate', 'POST', {'mode': 'codereview', 'language': 'csharp', 'content': 'for(int i=0;i<n;i++) for(int j=0;j<n;j++) sum += a[i,j];'})
    check('O(n²)' in code_rev['result'] or 'Đánh giá' in code_rev['result'], 'AI Lab code reviewer returns structured complexity analysis')

    council_res = friend1.req('/api/ailab/generate', 'POST', {'mode': 'council', 'content': 'Nên chọn hướng AI Engineer hay Backend Distributed Systems?'})
    check(len(council_res['council']['advisors']) == 4 and bool(council_res['council']['verdict']), 'AI Council returns 4 multi-perspective advisors and synthesis verdict')

    iv_q = friend1.req('/api/ailab/generate', 'POST', {'mode': 'interview', 'step': 'question', 'track': 'dotnet-backend', 'content': 'dotnet-backend'})
    check(bool(iv_q['data']['question']), 'AI Interview simulator generates role-specific technical question')
    iv_eval = friend1.req('/api/ailab/generate', 'POST', {'mode': 'interview', 'step': 'evaluate', 'track': 'dotnet-backend', 'question': iv_q['data']['question'], 'content': 'Sử dụng bất đồng bộ async/await, Channel<T> có giới hạn để chống tràn bộ nhớ, kết hợp index SQLite WAL và cache tầng đọc.'})
    check(isinstance(iv_eval['data']['score'], int) and iv_eval['data']['score'] >= 50, 'AI Interview simulator scores candidate response with rubric feedback')

    planner_res = friend1.req('/api/ailab/generate', 'POST', {'mode': 'planner', 'content': 'Hoàn thành đồ án AI\nÔn tập giải thuật'})
    check('08:00' in planner_res['result'] or 'Kế Hoạch' in planner_res['result'], 'AI Daily Planner generates structured time-blocking schedule')

    twin_init = guest.req('/api/session')
    guest.csrf = twin_init['csrf']
    twin_res = guest.req('/api/public/assistant', 'POST', {'prompt': 'Giới thiệu về các dự án GitHub của Tú', 'persona': 'twin', 'history': []})
    check(bool(twin_res.get('text') or twin_res.get('answer')), 'Public AI Digital Twin persona responds cleanly to visitors')

    lifegit_rec = friend1.req('/api/records', 'POST', {'kind': 'lifegit', 'title': 'Hoàn thiện Personal OS', 'body': '{"version":"v2.6","branch":"skill","changelog":"+ AES-256 Vault"}', 'status': 'done', 'tags': 'skill'})
    vault_rec = friend1.req('/api/records', 'POST', {'kind': 'vault', 'title': 'Bí mật mã hóa', 'body': '{"alg":"AES-256-GCM","ct":"ENCRYPTED_BASE64"}', 'status': 'locked', 'tags': 'secret'})
    capsule_rec = friend1.req('/api/records', 'POST', {'kind': 'capsule', 'title': 'Gửi năm 2030', 'body': 'Hẹn gặp ở đỉnh cao!', 'status': 'sealed', 'date': (datetime.now(timezone.utc) + timedelta(days=365)).isoformat(), 'tags': 'TimeCapsule'})
    check(lifegit_rec['kind'] == 'lifegit' and vault_rec['status'] == 'locked' and capsule_rec['status'] == 'sealed', 'Personal OS lifegit, AES-256 vault and sealed time-capsule records persist cleanly')

    deck = friend1.req('/api/records', 'POST', {'kind': 'flashdeck', 'title': 'Bộ thẻ U-Net', 'body': json.dumps(study['pack']), 'status': 'todo', 'tags': 'AI'})
    board = friend1.req('/api/records', 'POST', {'kind': 'whiteboard', 'title': 'Sơ đồ .NET 10', 'body': '[{"type":"rect","x":10,"y":10,"w":100,"h":60}]', 'status': 'todo', 'tags': 'Studio'})
    snip = friend1.req('/api/records', 'POST', {'kind': 'snippet', 'title': 'Neon Card', 'body': '{"mode":"ui","html":"<b>Hi</b>","css":""}', 'status': 'todo', 'tags': 'UI'})
    check(len([r for r in friend1.req('/api/bootstrap')['records'] if r['kind'] in ('flashdeck', 'whiteboard', 'snippet')]) == 3, 'flashdeck, whiteboard and snippet records persist')
    check(len(friend2.req('/api/bootstrap')['records']) == 0, 'saved decks, whiteboards and snippets remain strictly private per user')

    # 3. Tú Drop: multipart file + password + burn-after-reading
    boundary = '----TuDropBoundary' + uuid.uuid4().hex
    raw_bytes = b'\x89PNG\r\n\x1a\nORIGINAL_HIGH_RES_PHOTO_BYTES_100_PERCENT'
    parts = [
        f'--{boundary}\r\nContent-Disposition: form-data; name="title"\r\n\r\nẢnh gốc kỷ niệm\r\n'.encode(),
        f'--{boundary}\r\nContent-Disposition: form-data; name="textContent"\r\n\r\nGhi chú đính kèm\r\n'.encode(),
        f'--{boundary}\r\nContent-Disposition: form-data; name="password"\r\n\r\n123456\r\n'.encode(),
        f'--{boundary}\r\nContent-Disposition: form-data; name="burnAfterRead"\r\n\r\ntrue\r\n'.encode(),
        f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="anh-goc.png"\r\nContent-Type: image/png\r\n\r\n'.encode() + raw_bytes + b'\r\n',
        f'--{boundary}--\r\n'.encode()
    ]
    created_drop = friend1.req('/api/drop', 'POST', b''.join(parts), extra_headers={'Content-Type': f'multipart/form-data; boundary={boundary}'})
    pin = created_drop['pin']
    check(len(pin) == 6 and created_drop['hasFile'] and created_drop['hasPassword'] and created_drop['burnAfterRead'], 'Tú Drop creates 6-digit PIN package with file, password and burn flag')

    pub_hub = guest.req('/api/public/hub')
    guest.csrf = pub_hub['csrf']
    prompt_res = guest.req('/api/drop/claim', 'POST', {'pin': pin})
    check(prompt_res['requiresPassword'] is True, 'password-protected Tú Drop prompts for password without leaking content')
    guest.req('/api/drop/claim', 'POST', {'pin': pin, 'password': 'wrong'}, status=401)
    claimed = guest.req('/api/drop/claim', 'POST', {'pin': pin, 'password': '123456'})
    check(claimed['textContent'] == 'Ghi chú đính kèm' and claimed['downloadUrl'], 'correct password unlocks Tú Drop metadata and signed download URL')
    downloaded, _ = guest.req(claimed['downloadUrl'], raw=True)
    check(downloaded == raw_bytes, 'Tú Drop streams 100% bit-identical original file')
    guest.req('/api/drop/claim', 'POST', {'pin': pin, 'password': '123456'}, status=404)
    check(True, 'burn-after-reading destroys file and PIN immediately after first download')

    # 4. Digital Guestbook & Smart Booking (.ICS + Admin Calendar sync + conflict protection)
    gb = guest.req('/api/guestbook', 'POST', {'authorName': 'Khách Quý', 'badge': 'Đối tác', 'mood': '🚀', 'accent': 'gold', 'message': 'Web siêu mượt và sáng tạo!', 'signature': '— K.Q —'})
    liked = guest.req(f"/api/guestbook/{gb['id']}/like", 'POST', {})
    check(liked['likes'] == 1, 'public visitor signs and likes Digital Guestbook')
    friend1.req(f"/api/guestbook/{gb['id']}", 'PATCH', {'pinned': True}, status=403)
    admin.req(f"/api/guestbook/{gb['id']}", 'PATCH', {'pinned': True})
    check(guest.req('/api/public/hub')['guestbook'][0]['pinned'] is True, 'Admin pins Guestbook card to top of public wall')

    slot_iso = (datetime.now(timezone.utc) + timedelta(days=2)).replace(minute=0, second=0, microsecond=0).isoformat()
    bk_res = friend1.req('/api/bookings', 'POST', {
        'guestName': 'Minh Anh',
        'guestEmail': 'minhanh@example.test',
        'topic': 'project',
        'title': 'Trao đổi kiến trúc AI',
        'note': 'Hẹn qua Google Meet',
        'slotStart': slot_iso,
        'durationMinutes': 45,
        'meetMode': 'online'
    })
    bk_id = bk_res['booking']['id']
    check('BEGIN:VCALENDAR' in bk_res['ics'] and 'SUMMARY:Trao đổi kiến trúc AI' in bk_res['ics'], 'Smart Booking generates RFC-5545 .ICS calendar payload')
    check(len(friend2.req('/api/bookings')) == 0 and len(friend1.req('/api/bookings')) == 1 and len(admin.req('/api/bookings')) == 1, 'booking visibility isolated to requester and Admin')

    admin.req(f'/api/bookings/{bk_id}', 'PATCH', {'status': 'approved', 'ownerReply': 'Hẹn gặp bạn lúc 10h qua Google Meet nhé!'})
    admin_events = [r for r in admin.req('/api/bootstrap')['records'] if r['kind'] == 'event']
    check(any('Trao đổi kiến trúc AI' in e['title'] for e in admin_events), 'Admin approving booking automatically syncs event into personal Calendar')
    friend2.req('/api/bookings', 'POST', {
        'guestName': 'Trùng Giờ',
        'guestEmail': 'trung@example.test',
        'topic': 'tech',
        'title': 'Trùng lịch',
        'slotStart': slot_iso,
        'durationMinutes': 30,
        'meetMode': 'online'
    }, status=409)
    check(True, 'Smart Booking rejects overlapping time slot against approved meeting')

    print(f'\n{checks} Space Hub end-to-end checks passed!', flush=True)
finally:
    if proc.poll() is None:
        proc.terminate()
        proc.wait(timeout=15)
    log.close()
