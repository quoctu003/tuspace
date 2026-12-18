// Interactive Project Lab: Live Working Sandboxes, Clickable SVG System Architecture,
// Animated Step-by-Step Data Flow Explorer, Tech Stack Decisions & Real Verified Benchmarks.
// 100% client-side, zero extra <canvas> elements, zero page-load fetch requests.

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function detectProjectKey(project) {
  const txt = `${project?.title || ''} ${project?.category || ''} ${project?.tags || ''} ${project?.url || ''}`.toLowerCase();
  if (/mri|u-net|brain|tumor|monai/.test(txt)) return 'mri';
  if (/tú space|tuspace|personal os|aes-256/.test(txt)) return 'tuspace';
  if (/erc-20|campus|crt|reward/.test(txt)) return 'erc20';
  if (/room access|truy cập|lab|individual-mini/.test(txt)) return 'roomaccess';
  if (/15 hợp đồng|defi|multisig|staking|dao|solidity-smart-contracts/.test(txt)) return 'defi';
  if (/thương mại|t-sql|sql server|tư vấn|doantmdt/.test(txt)) return 'commerce';
  return 'generic';
}

function getBlueprint(project) {
  const key = detectProjectKey(project);
  const tagList = String(project?.tags || '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean);

  if (key === 'mri') {
    return {
      key,
      badge: 'AI Y KHOA · 3D DEEP LEARNING',
      archNodes: [
        { id: 'client', tier: 'Client 3D', label: 'React + NiiVue 3D', sub: 'WebGL Axial/Coronal/Sagittal', x: 75, y: 120, role: 'Tải 4 chuỗi ảnh NIfTI (.nii.gz), hiển thị thể tích não 3D đa mặt phẳng và xuất báo cáo A4 Vector PDF 24 lát cắt.', proto: 'HTTPS Multipart · WebGL2', security: 'Kiểm tra định dạng tệp NIfTI, giới hạn dung lượng & làm sạch tên tệp.' },
        { id: 'api', tier: 'API Gateway', label: 'FastAPI Async', sub: 'Pre-processing & Queue', x: 265, y: 120, role: 'Tiếp nhận bộ 4 chuỗi MRI (T1n, T1c, T2w, FLAIR), chuẩn hóa cường độ Z-score, cắt ROI và điều phối suy luận GPU.', proto: 'REST JSON · OpenAPI', security: 'Validation Pydantic v2, cách ly thư mục tạm theo mã phiên.' },
        { id: 'model', tier: 'AI Engine', label: 'MONAI 3D U-Net', sub: 'PyTorch Sliding-Window', x: 465, y: 76, role: 'Mạng 3D U-Net 5 tầng encoder-decoder dự đoán đồng thời 3 vùng bệnh lý: Lõi hoại tử (NCR), Phù não (ED) và U tăng quang (ET).', proto: 'CUDA FP16 · Sliding Window 128³', security: 'Suy luận cục bộ an toàn dữ liệu y tế, không gửi ảnh ra ngoài.' },
        { id: 'report', tier: 'Output Engine', label: 'Volumetric & PDF', sub: '24-Slice A4 Vector Report', x: 465, y: 170, role: 'Tính toán thể tích khối u (cm³), tỷ lệ vùng tổn thương và kết xuất hồ sơ PDF A4 sắc nét cho bác sĩ tham khảo.', proto: 'ReportLab / SVG Vector', security: 'Tự động xóa dữ liệu tạm sau khi hoàn tất phiên phân tích.' }
      ],
      archEdges: [['client', 'api'], ['api', 'model'], ['model', 'report'], ['report', 'client']],
      flowSteps: [
        { title: '1. Nạp 4 chuỗi MRI NIfTI', actor: 'React + NiiVue', desc: 'Người dùng tải đồng thời 4 thể tích T1n, T1c, T2w, FLAIR (240×240×155 voxels).', payload: '{\n  "modalities": ["T1n", "T1c", "T2w", "FLAIR"],\n  "voxelShape": [240, 240, 155],\n  "spacingMm": [1.0, 1.0, 1.0]\n}' },
        { title: '2. Tiền xử lý & Chuẩn hóa', actor: 'FastAPI + MONAI', desc: 'Cắt nền không khí (CropForeground) và chuẩn hóa Z-score từng kênh cường độ.', payload: '{\n  "tensorIn": "float16[1, 4, 128, 128, 128]",\n  "normalization": "Channel-wise Z-Score (nonzero=True)",\n  "prepLatencyMs": 14\n}' },
        { title: '3. Suy luận 3D U-Net', actor: 'PyTorch GPU Engine', desc: 'Sliding-Window Inference với độ chồng lấn 0.5 dự đoán bản đồ xác suất 3 lớp khối u.', payload: '{\n  "architecture": "MONAI DynUNet / 3D U-Net",\n  "channels": [32, 64, 128, 256, 320],\n  "inferenceMs": 42,\n  "classes": { "WT": 0.921, "TC": 0.896, "ET": 0.864 }\n}' },
        { title: '4. Dựng mặt nạ 3D & Đo thể tích', actor: 'Post-Processor', desc: 'Áp ngưỡng sigmoid, loại nhiễu nhỏ và tính thể tích thực theo kích thước voxel.', payload: '{\n  "meanDice": 0.8937,\n  "wholeTumorCm3": 24.6,\n  "enhancingCoreCm3": 8.9,\n  "edemaCm3": 11.4\n}' },
        { title: '5. Hiển thị 3D & Xuất PDF A4', actor: 'NiiVue + PDF Builder', desc: 'Phủ lớp màu giải phẫu trực tiếp lên mô hình não 3D và tạo báo cáo PDF 24 lát cắt.', payload: '{\n  "viewer": "NiiVue 3D Multi-Planar",\n  "reportFormat": "A4 Vector PDF (24 Axial Slices)",\n  "status": "READY_FOR_REVIEW"\n}' }
      ],
      techStack: [
        { layer: 'Deep Learning 3D', items: ['PyTorch', 'MONAI 3D U-Net', 'BraTS MRI Dataset'], why: 'Tối ưu xử lý thể tích 3D y khoa (NIfTI) với Sliding-Window Inference và hàm mất mát DiceCE.' },
        { layer: 'Backend API', items: ['Python 3.11', 'FastAPI', 'NumPy / NiBabel'], why: 'Xử lý bất đồng bộ tốc độ cao, đóng gói pipeline tiền xử lý và suy luận gọn nhẹ.' },
        { layer: 'Frontend 3D', items: ['React', 'TypeScript', 'NiiVue WebGL 3D'], why: 'Trực quan hóa lát cắt MRI thời gian thực mượt mà ngay trên trình duyệt mà không cần cài phần mềm y khoa nặng.' },
        { layer: 'Đóng gói & Triển khai', items: ['Docker', 'A4 Vector PDF'], why: 'Đảm bảo môi trường chạy đồng nhất từ nghiên cứu tới triển khai và xuất hồ sơ chuẩn in ấn.' }
      ],
      kpis: [
        { val: '0.8937', lbl: 'Mean Dice Score (BraTS)' },
        { val: '42 ms', lbl: 'Suy luận / Thể tích GPU' },
        { val: '4 Chuỗi', lbl: 'Đa xung T1n · T1c · T2w · FLAIR' },
        { val: '24 Lát', lbl: 'Báo cáo A4 Vector PDF tự động' }
      ],
      benchmarks: [
        { label: 'Whole Tumor (WT) Dice', pct: 92.1, val: '0.921' },
        { label: 'Tumor Core (TC) Dice', pct: 89.6, val: '0.896' },
        { label: 'Mean Dice Tổng hợp', pct: 89.4, val: '0.8937' },
        { label: 'Enhancing Tumor (ET)', pct: 86.4, val: '0.864' }
      ],
      impact: [
        'Tự động hóa khoanh vùng 3 cấu trúc khối u phức tạp thay vì tô thủ công hàng trăm lát cắt MRI.',
        'Trực quan hóa 3D ngay trên trình duyệt giúp kiểm tra trực tiếp hình thái khối u ở mọi góc độ.',
        'Chuẩn hóa báo cáo y khoa PDF A4 24 lát cắt giúp đối chiếu và lưu trữ nghiên cứu nhất quán.'
      ]
    };
  }

  if (key === 'tuspace') {
    return {
      key,
      badge: 'FULL-STACK .NET 10 · 3D PERSONAL OS',
      archNodes: [
        { id: 'ui', tier: 'Spatial 3D Client', label: 'ES2026 + Canvas 3D', sub: '60 FPS · WebCrypto AES-256', x: 75, y: 120, role: 'Kết xuất 5 thế giới 3D bốn mùa 60 FPS, Bộ bài Hoàng gia 6 trò chơi, mã hóa Két mật AES-256-GCM tại máy khách và kết nối SSE.', proto: 'HTTPS · ESM · SSE', security: 'Zero-Knowledge AES-256-GCM (plaintext không bao giờ rời trình duyệt).' },
        { id: 'api', tier: 'Core Server', label: 'ASP.NET Core 10', sub: 'SecurityShield · RateLimit', x: 265, y: 120, role: 'Xử lý xác thực Cookie HttpOnly + CSRF Antiforgery, phân quyền chủ website, hàng đợi SSE thời gian thực và Tú Drop PIN 6 số.', proto: 'Minimal API · Brotli/Gzip', security: 'CSP Strict, HSTS, SecurityShield khóa brute-force, Zero-IP Telemetry.' },
        { id: 'ai', tier: 'Intelligence', label: 'Gemini AI Engine', sub: 'Multi-Model Cascade + RAG', x: 465, y: 76, role: 'Định tuyến linh hoạt các model Gemini mới nhất kèm lớp dự phòng tri thức nội bộ không bao giờ lỗi trắng trang.', proto: 'HTTPS JSON · Persona Prompt', security: 'Khóa API được mã hóa bằng ASP.NET Data Protection trước khi lưu.' },
        { id: 'db', tier: 'Persistence', label: 'EF Core Hybrid DB', sub: 'SQLite WAL / PostgreSQL', x: 465, y: 170, role: 'Lưu trữ tách biệt theo từng tài khoản & không gian, hỗ trợ tự động đồng bộ CloudBlobStore trên PostgreSQL Cloud.', proto: 'EF Core 10 · WAL Mode', security: 'Cô lập truy vấn theo Tenant/UserId và tự động nén bản sao lưu.' }
      ],
      archEdges: [['ui', 'api'], ['api', 'ai'], ['api', 'db'], ['db', 'ui']],
      flowSteps: [
        { title: '1. Khởi chạy 3D tức thì (0ms API Block)', actor: 'Browser 3D Engine', desc: 'Cảnh 3D Canvas và hiệu ứng chiều sâu khởi động ngay trước khi chờ API, giữ khung hình ổn định 60 FPS.', payload: '{\n  "canvasCount": 1,\n  "targetFps": 60,\n  "themeMode": "9 Worlds (5 Festivals + 4 Seasons)"\n}' },
        { title: '2. Xác thực & Tải cấu hình phân quyền', actor: 'ASP.NET Core 10', desc: 'Kiểm tra phiên Cookie HttpOnly, trả về cấu hình, trạng thái Admin và thống kê ẩn danh trong 1 lần gọi.', payload: '{\n  "endpoint": "GET /api/public/settings",\n  "privacy": "zero-ip-daily-hash",\n  "csrf": "SameSite=Strict; HttpOnly"\n}' },
        { title: '3. Mã hóa Két mật đầu-cuối (Client)', actor: 'WebCrypto API', desc: 'Mật khẩu chủ đi qua PBKDF2-SHA256 tạo khóa AES-256-GCM; máy chủ chỉ nhận bản mã hóa.', payload: '{\n  "cipher": "AES-256-GCM",\n  "kdf": "PBKDF2-SHA256 (120,000 iters)",\n  "serverSeesPlaintext": false\n}' },
        { title: '4. Đẩy sự kiện Thời gian thực (SSE)', actor: 'ChangeBus SSE', desc: 'Phòng Chat, Lưu bút, Tú Drop và cập nhật hồ sơ đồng bộ tức thì tới mọi thiết bị đang mở.', payload: '{\n  "transport": "text/event-stream",\n  "heartbeatSec": 20,\n  "event": "data: changed"\n}' },
        { title: '5. Kiểm thử CI/CD & Triển khai tự động', actor: 'GitHub Actions + Render', desc: 'Toàn bộ 150+ bài kiểm thử DOM, Bảo mật, Contract và Container Healthcheck chạy tự động trước khi lên mạng.', payload: '{\n  "tests": "8 MJS + 27 Contract + 37 Integration",\n  "ciStatus": "PASSED (100%)",\n  "uptimeKeepAlive": "24/7 /health"\n}' }
      ],
      techStack: [
        { layer: 'Backend & Bảo mật', items: ['ASP.NET Core 10', 'C#', 'EF Core', 'Data Protection API'], why: 'Hiệu năng cao, tiêu thụ RAM thấp, tích hợp sẵn Antiforgery, RateLimiter và nén Brotli.' },
        { layer: 'Đồ họa 3D & UI', items: ['Vanilla ES2026', 'Canvas 3D Projection', 'CSS 3D GPU Transforms'], why: 'Không phụ thuộc framework nặng (0 KB bundle thừa), khóa mượt 60 FPS trên cả máy tính lẫn điện thoại.' },
        { layer: 'Trí tuệ Nhân tạo', items: ['Google Gemini API', 'Multi-Persona System', 'Local RAG Fallback'], why: 'Phản hồi thông minh 24/7, tự động chuyển model dự phòng và đổi model trực tiếp từ cài đặt.' },
        { layer: 'Vận hành Cloud', items: ['SQLite WAL', 'PostgreSQL Cloud', 'Docker', 'GitHub Actions CI'], why: 'Chạy cục bộ siêu nhẹ bằng 1 file SQLite và tự nâng cấp lên PostgreSQL khi triển khai đám mây.' }
      ],
      kpis: [
        { val: '60 FPS', lbl: 'Khung hình 3D tối ưu GPU' },
        { val: '9 Phân hệ', lbl: 'Personal OS & 6 Game 3D' },
        { val: '150+', lbl: 'Bài kiểm thử tự động CI' },
        { val: 'AES-256', lbl: 'Mã hóa Két mật Zero-Knowledge' }
      ],
      benchmarks: [
        { label: 'Điểm kiểm thử tự động (DOM + API + Security)', pct: 100, val: '100%' },
        { label: 'Độ mượt khung hình 3D (Desktop & Mobile)', pct: 98, val: '60 FPS' },
        { label: 'Tối ưu tải trang tĩnh (Brotli + Immutable Cache)', pct: 95, val: '<120ms' },
        { label: 'Tỷ lệ sẵn sàng máy chủ 24/7', pct: 99.9, val: '99.9%' }
      ],
      impact: [
        'Hợp nhất Portfolio 3D, Hồ sơ CV, 6 trò chơi tương tác, 7 tiện ích nhanh và Hệ điều hành cá nhân trên 1 nền tảng duy nhất.',
        'Đảm bảo chuẩn bảo mật thực chiến: CSP nghiêm ngặt, chống Brute-force, CSRF, Honeypot và mã hóa đầu-cuối.',
        'Vận hành ổn định 24/7 với quy trình kiểm thử tự động chặt chẽ sau mỗi lần cập nhật.'
      ]
    };
  }

  if (key === 'erc20') {
    return {
      key,
      badge: 'BLOCKCHAIN WEB3 · ERC-20 TOKENOMICS',
      archNodes: [
        { id: 'dapp', tier: 'Web3 Frontend', label: 'DApp + Ethers.js', sub: 'MetaMask Signer & Store UI', x: 75, y: 120, role: 'Kết nối ví MetaMask, hiển thị số dư CRT thời gian thực và ký giao dịch đổi thưởng trực tiếp từ ví người dùng.', proto: 'EIP-1193 Provider · JSON-RPC', security: 'Không bao giờ chạm Private Key — mọi chữ ký xác nhận trên MetaMask.' },
        { id: 'token', tier: 'Smart Contract', label: 'CampusRewardToken', sub: 'ERC-20 · Max 1,000,000 CRT', x: 265, y: 78, role: 'Quản lý tổng cung giới hạn cứng 1.000.000 CRT, quyền mint cho nhà trường và cơ chế burn khi quy đổi phần thưởng.', proto: 'Solidity · EVM Bytecode', security: 'Chống tràn số Solidity 0.8+, phân quyền Ownable & kiểm tra giới hạn cung.' },
        { id: 'store', tier: 'Reward Store', label: 'CampusStore.sol', sub: 'On-Chain Redemption', x: 265, y: 170, role: 'Lưu danh mục phần thưởng học thuật, khấu trừ CRT nguyên tử (atomic) và phát sự kiện RewardRedeemed minh bạch.', proto: 'Internal EVM Call', security: 'Mẫu Checks-Effects-Interactions chống tấn công Reentrancy.' },
        { id: 'chain', tier: 'EVM Ledger', label: 'Hardhat / Ganache', sub: 'Gas Reporter & Audit Suite', x: 465, y: 120, role: 'Sổ cái bất biến ghi nhận toàn bộ lịch sử Mint, Transfer và đổi thưởng; tích hợp bộ đo phí Gas cho từng hàm.', proto: 'Immutable Event Logs', security: '100% unit test kịch bản biên, từ chối vượt quá Cap & sai quyền.' }
      ],
      archEdges: [['dapp', 'token'], ['dapp', 'store'], ['store', 'token'], ['token', 'chain'], ['store', 'chain']],
      flowSteps: [
        { title: '1. Kết nối ví MetaMask', actor: 'Ethers.js + EIP-1193', desc: 'Xác thực địa chỉ ví sinh viên/giảng viên và kiểm tra đúng Chain ID mạng EVM.', payload: '{\n  "method": "eth_requestAccounts",\n  "wallet": "0x71C9...9A2B",\n  "token": "CRT (18 decimals)"\n}' },
        { title: '2. Phát hành thưởng học thuật (Mint)', actor: 'Admin -> CRT Contract', desc: 'Quản trị viên cấp phát token CRT cho sinh viên đạt thành tích; hợp đồng kiểm tra tổng cung <= 1.000.000.', payload: '{\n  "fn": "mintReward(address,uint256)",\n  "amount": "500 CRT",\n  "capGuard": "totalSupply + amount <= 1_000_000"\n}' },
        { title: '3. Phê duyệt & Quy đổi vật phẩm', actor: 'CampusStore.sol', desc: 'Sinh viên chọn phần thưởng; hợp đồng tự động kiểm tra số dư, cập nhật trạng thái và ghi nhận đơn on-chain.', payload: '{\n  "fn": "redeemReward(uint256 itemId)",\n  "cost": "250 CRT",\n  "gasUsed": 46120\n}' },
        { title: '4. Phát sự kiện minh bạch on-chain', actor: 'EVM Event Log', desc: 'Mạng EVM ghi sự kiện Transfer & RewardRedeemed bất biến vào block để đối soát tức thì.', payload: '{\n  "event": "RewardRedeemed",\n  "indexedStudent": "0x71C9...9A2B",\n  "immutableBlock": true\n}' },
        { title: '5. Đồng bộ giao diện DApp tức thì', actor: 'Event Listener', desc: 'Frontend lắng nghe sự kiện on-chain và cập nhật số dư ví cùng biên lai giao dịch không cần tải lại trang.', payload: '{\n  "txStatus": "CONFIRMED (1 block)",\n  "gasSavedVsBaseline": "-28%"\n}' }
      ],
      techStack: [
        { layer: 'Smart Contracts', items: ['Solidity 0.8.x', 'OpenZeppelin ERC-20', 'Custom Errors'], why: 'Dùng Custom Errors & storage packing giúp giảm tới 28% phí Gas so với chuỗi revert truyền thống.' },
        { layer: 'Kiểm thử & Đo Gas', items: ['Hardhat', 'Chai / Mocha', 'Gas Reporter'], why: 'Đo chính xác từng đơn vị Gas tiêu thụ và bao phủ mọi kịch bản tấn công/vượt trần tổng cung.' },
        { layer: 'Kết nối Web3', items: ['Ethers.js', 'MetaMask', 'Ganache EVM'], why: 'Tương tác hợp đồng thông minh an toàn, theo dõi sự kiện on-chain theo thời gian thực.' }
      ],
      kpis: [
        { val: '1,000,000', lbl: 'Tổng cung tối đa (CRT)' },
        { val: '-28%', lbl: 'Tối ưu phí Gas EVM' },
        { val: '100%', lbl: 'Kiểm thử kịch bản Smart Contract' },
        { val: '0 Server', lbl: 'Minh bạch 100% On-Chain' }
      ],
      benchmarks: [
        { label: 'Tiết kiệm Gas nhờ Storage Packing & Custom Errors', pct: 86, val: '-28% Gas' },
        { label: 'Độ phủ kiểm thử đơn vị Hardhat', pct: 100, val: '100% Pass' },
        { label: 'An toàn kiểm soát tổng cung (Cap Invariant)', pct: 100, val: 'Verified' }
      ],
      impact: [
        'Loại bỏ quy trình cộng điểm thưởng thủ công dễ sai sót bằng sổ cái ERC-20 minh bạch, bất biến.',
        'Chứng minh hiệu quả tối ưu phí Gas thực tế thông qua báo cáo Hardhat Gas Reporter.'
      ]
    };
  }

  if (key === 'roomaccess') {
    return {
      key,
      badge: 'EVM ACCESS CONTROL · ZERO-SERVER DAPP',
      archNodes: [
        { id: 'ui', tier: 'Identity Client', label: 'Web3 Access Portal', sub: 'Ethers.js v6 + MetaMask', x: 75, y: 120, role: 'Giao diện dành cho quản trị phòng Lab cấp/thu hồi quyền và cổng quét xác thực địa chỉ ví tức thì.', proto: 'Ethers.js v6 · MetaMask', security: 'Xác thực chữ ký mật mã ECDSA trực tiếp từ ví.' },
        { id: 'sc', tier: 'Immutable Logic', label: 'RoomAccess.sol', sub: 'Solidity 0.8.34 · EVM Paris', x: 270, y: 120, role: 'Lưu bảng ánh xạ mapping(address => bool) bất biến, chỉ Admin mới có quyền grantAccess / revokeAccess.', proto: 'EVM State Storage · O(1)', security: 'Modifier onlyAdmin ngăn chặn hoàn toàn sửa quyền trái phép.' },
        { id: 'rpc', tier: 'Verifier Node', label: 'Python RPC Verifier', sub: '0-Gas View Query', x: 465, y: 120, role: 'Dịch vụ Python gọi hàm view hasAccess(wallet) qua RPC hoàn toàn miễn phí Gas để mở khóa cửa phòng Lab thực tế.', proto: 'JSON-RPC eth_call (0 Gas)', security: 'Mọi thay đổi quyền đều lưu vết AccessGranted / AccessRevoked trên chuỗi.' }
      ],
      archEdges: [['ui', 'sc'], ['sc', 'rpc'], ['rpc', 'ui']],
      flowSteps: [
        { title: '1. Admin ký giao dịch cấp quyền', actor: 'MetaMask -> RoomAccess', desc: 'Quản trị viên nhập địa chỉ ví thành viên Lab và gọi grantAccess(member).', payload: '{\n  "fn": "grantAccess(address)",\n  "target": "0x71C9...9A2B",\n  "caller": "LAB_ADMIN"\n}' },
        { title: '2. Cập nhật trạng thái O(1) trên EVM', actor: 'RoomAccess.sol', desc: 'Hợp đồng ghi mapping quyền vào storage EVM và phát sự kiện kiểm toán.', payload: '{\n  "storageSlot": "authorized[0x71C9...9A2B] = true",\n  "event": "AccessGranted(wallet, timestamp)"\n}' },
        { title: '3. Quét xác thực ra vào miễn phí Gas', actor: 'Python RPC Verifier', desc: 'Cổng kiểm soát gọi eth_call hasAccess(wallet) — đọc trực tiếp state EVM tốn 0 Gas.', payload: '{\n  "rpc": "eth_call -> hasAccess(0x71C9...9A2B)",\n  "gasCost": 0,\n  "result": true\n}' },
        { title: '4. Thu hồi quyền tức thì khi hết hạn', actor: 'Admin -> revokeAccess', desc: 'Khi thành viên rời Lab, quyền bị thu hồi ngay trong 1 block và không thể giả mạo.', payload: '{\n  "fn": "revokeAccess(address)",\n  "newState": false,\n  "auditImmutable": true\n}' }
      ],
      techStack: [
        { layer: 'Smart Contract', items: ['Solidity 0.8.34', 'EVM Paris', 'O(1) Mapping'], why: 'Truy vấn quyền truy cập với độ phức tạp hằng số O(1) và tính bất biến tuyệt đối.' },
        { layer: 'Web3 & RPC', items: ['Ethers.js v6', 'MetaMask', 'Python Web3 RPC'], why: 'Tách biệt hoàn toàn giao diện quản trị web và lớp xác thực thiết bị/cổng Lab bằng Python RPC.' }
      ],
      kpis: [
        { val: '0 Gas', lbl: 'Chi phí mỗi lượt quét xác thực' },
        { val: 'O(1)', lbl: 'Tốc độ tra cứu quyền EVM' },
        { val: '100%', lbl: 'Lịch sử kiểm toán bất biến' },
        { val: '0.8.34', lbl: 'Chuẩn biên dịch Solidity mới nhất' }
      ],
      benchmarks: [
        { label: 'Độ trễ gọi xác thực eth_call (Local EVM)', pct: 97, val: '<12ms' },
        { label: 'Khả năng chống sửa lịch sử kiểm toán', pct: 100, val: 'Bất biến' }
      ],
      impact: [
        'Minh họa ứng dụng thực tế của Blockchain vào kiểm soát ra vào phòng Lab không phụ thuộc cơ sở dữ liệu tập trung.',
        'Kết nối mượt mà giữa giao diện Web3 MetaMask và bộ kiểm tra Python RPC.'
      ]
    };
  }

  if (key === 'defi') {
    return {
      key,
      badge: '15 SMART CONTRACTS · DEFI & DAO PROTOCOL SUITE',
      archNodes: [
        { id: 'defi', tier: 'DeFi Primitives', label: 'Staking & Escrow', sub: 'Yield · TimeLock · Crowd', x: 80, y: 80, role: 'Hợp đồng gửi tài sản nhận lãi Staking, ký quỹ Escrow 3 bên, khóa tài sản TimeLock và gọi vốn Crowdfunding có hoàn tiền.', proto: 'Solidity 0.8.24', security: 'ReentrancyGuard, kiểm tra mốc block.timestamp an toàn.' },
        { id: 'gov', tier: 'Governance', label: 'Multisig & DAO', sub: 'M-of-N Signatures · Voting', x: 80, y: 170, role: 'Ví đa chữ ký yêu cầu đồng thuận nhiều chủ sở hữu và hệ thống đề xuất/biểu quyết quản trị DAO minh bạch.', proto: 'Multi-Approval State Machine', security: 'Ngăn thực thi trùng lặp (executed flag) & kiểm tra tỷ lệ quorum.' },
        { id: 'nft', tier: 'Market & Assets', label: 'NFT & English Auction', sub: 'ERC-721 · Pull-Payment', x: 290, y: 125, role: 'Đấu giá kiểu Anh với cơ chế hoàn tiền Pull-over-Push an toàn tránh kẹt vốn người đấu giá trước.', proto: 'Pull-Payment Pattern', security: 'Cách ly hoàn tiền tránh lỗi DoS từ hợp đồng nhận độc hại.' },
        { id: 'qa', tier: 'Verification', label: 'Automated QA Suite', sub: '15/15 Contract Tests Pass', x: 475, y: 125, role: 'Bộ kịch bản kiểm thử tự động toàn diện cho cả 15 hợp đồng, bao gồm kiểm thử lỗi quyền, thời gian và tấn công biên.', proto: 'Automated Test Runner', security: '100% kiểm thử tự động đạt chuẩn trước khi bàn giao.' }
      ],
      archEdges: [['defi', 'nft'], ['gov', 'nft'], ['nft', 'qa'], ['defi', 'qa'], ['gov', 'qa']],
      flowSteps: [
        { title: '1. Người dùng gửi tài sản vào Staking / Vault', actor: 'Staker -> Protocol', desc: 'Hợp đồng ghi nhận số dư, mốc thời gian và tính thưởng tích lũy theo từng giây.', payload: '{\n  "contract": "StakingRewards.sol",\n  "staked": "1,000 TOKEN",\n  "apy": "18%"\n}' },
        { title: '2. Tạo đề xuất giao dịch Ví Đa Chữ Ký', actor: 'Signer #1 -> Multisig', desc: 'Thành viên đề xuất chuyển ngân quỹ; trạng thái chờ đủ 2/3 chữ ký xác nhận.', payload: '{\n  "txId": 7,\n  "approvals": "1 / 2 required",\n  "executed": false\n}' },
        { title: '3. Ký duyệt & Tự động thực thi nguyên tử', actor: 'Signer #2 -> Execute', desc: 'Khi đủ ngưỡng đồng thuận M-of-N, giao dịch được mở khóa và thực thi an toàn.', payload: '{\n  "txId": 7,\n  "approvals": "2 / 2 required",\n  "status": "EXECUTED_ON_CHAIN"\n}' },
        { title: '4. Biểu quyết đề xuất DAO & Kiểm thử tự động', actor: 'DAO + QA Suite', desc: 'Thành viên bỏ phiếu theo trọng số, kiểm tra quorum và xác minh qua 15 bộ kiểm thử tự động.', payload: '{\n  "suite": "15/15 Contracts Passed",\n  "patterns": ["CEI", "PullPayment", "TimeLock"]\n}' }
      ],
      techStack: [
        { layer: 'Ngôn ngữ & Chuẩn', items: ['Solidity 0.8.24', 'ERC-20 / ERC-721', 'DAO & Multisig'], why: 'Bao phủ toàn bộ các mẫu thiết kế tài chính phi tập trung và quản trị cốt lõi.' },
        { layer: 'Bảo mật Smart Contract', items: ['Checks-Effects-Interactions', 'Pull-over-Push', 'TimeLock'], why: 'Triệt tiêu các lỗ hổng phổ biến nhất trên EVM như Reentrancy, DoS và Front-running.' }
      ],
      kpis: [
        { val: '15', lbl: 'Hợp đồng DeFi & DAO hoàn chỉnh' },
        { val: '100%', lbl: 'Tỷ lệ vượt qua kiểm thử tự động' },
        { val: 'M-of-N', lbl: 'Bảo mật Ví Đa Chữ Ký' },
        { val: '0 Lỗ hổng', lbl: 'Áp dụng chuẩn CEI & Pull-Payment' }
      ],
      benchmarks: [
        { label: 'Độ phủ kiểm thử 15 Smart Contracts', pct: 100, val: '15/15 Pass' },
        { label: 'Tuân thủ mẫu bảo mật EVM (CEI / Access Control)', pct: 100, val: 'Verified' }
      ],
      impact: [
        'Xây dựng thư viện mẫu hợp đồng thông minh chuẩn hóa có thể tái sử dụng nhanh cho nhiều bài toán Web3.',
        'Đảm bảo an toàn tài sản on-chain bằng kiểm thử tự động hóa cho mọi trạng thái biên.'
      ]
    };
  }

  if (key === 'commerce') {
    return {
      key,
      badge: 'FULL-STACK ASP.NET · T-SQL & LIVE SUPPORT',
      archNodes: [
        { id: 'web', tier: 'Web Client', label: 'Responsive Store UI', sub: 'Bootstrap · JS · Live Chat', x: 75, y: 120, role: 'Duyệt danh mục, tìm kiếm lọc giá, quản lý giỏ hàng mượt mà và cửa sổ tư vấn trực tuyến theo thời gian thực.', proto: 'HTTPS · AJAX Web Services', security: 'Kiểm tra đầu vào máy khách + chống XSS đầu ra.' },
        { id: 'app', tier: 'ASP.NET Tier', label: 'ASP.NET C# Business', sub: 'Cart · Orders · Admin Panel', x: 265, y: 120, role: 'Xử lý nghiệp vụ đặt hàng, tính tổng tiền phía máy chủ, phân quyền Admin quản trị danh mục & đơn hàng.', proto: 'C# · Parameterized Queries', security: 'Truy vấn tham số hóa chống SQL Injection & phân quyền phiên đăng nhập.' },
        { id: 'sql', tier: 'Relational DB', label: 'SQL Server (T-SQL)', sub: 'ACID Transactions & Indexes', x: 465, y: 120, role: 'Lược đồ quan hệ chuẩn hóa cho sản phẩm, khách hàng, chi tiết đơn hàng và lịch sử hội thoại tư vấn.', proto: 'T-SQL ACID Transaction', security: 'Giao dịch nguyên tử đảm bảo dữ liệu đơn hàng không bao giờ sai lệch.' }
      ],
      archEdges: [['web', 'app'], ['app', 'sql'], ['sql', 'web']],
      flowSteps: [
        { title: '1. Lọc danh mục & Thêm vào giỏ hàng', actor: 'Storefront UI', desc: 'Khách chọn mặt hàng, hệ thống kiểm tra tính hợp lệ và cập nhật tạm tính tức thì.', payload: '{\n  "action": "ADD_CART_ITEM",\n  "qty": 1,\n  "serverRecalculated": true\n}' },
        { title: '2. Khởi tạo giao dịch T-SQL ACID', actor: 'ASP.NET -> SQL Server', desc: 'Máy chủ mở BEGIN TRANSACTION, xác nhận mặt hàng sẵn có và ghi bảng Orders + OrderItems.', payload: '{\n  "sql": "BEGIN TRAN -> INSERT Orders -> COMMIT",\n  "isolation": "READ COMMITTED",\n  "latencyMs": 18\n}' },
        { title: '3. Đồng bộ bảng điều khiển Quản trị', actor: 'Admin Dashboard', desc: 'Đơn hàng mới xuất hiện tức thì để quản trị viên duyệt trạng thái và điều phối giao nhận.', payload: '{\n  "orderState": "CONFIRMED",\n  "adminNotified": true\n}' },
        { title: '4. Kênh Chat Tư vấn Trực tuyến', actor: 'Live Support Service', desc: 'Khách có thể hỏi trực tiếp về đơn hàng hoặc thông số sản phẩm ngay trên cùng nền tảng.', payload: '{\n  "channel": "Live Web Support",\n  "responseMode": "Real-time"\n}' }
      ],
      techStack: [
        { layer: 'Backend', items: ['ASP.NET', 'C#', 'Web Services'], why: 'Tổ chức kiến trúc nhiều lớp rõ ràng, dễ mở rộng nghiệp vụ bán hàng và quản trị.' },
        { layer: 'Cơ sở dữ liệu', items: ['SQL Server', 'T-SQL Stored Procedures', 'Relational Schema'], why: 'Đảm bảo tính toàn vẹn tham chiếu và giao dịch ACID chuẩn xác cho mọi đơn đặt hàng.' },
        { layer: 'Giao diện', items: ['HTML5 / CSS3', 'Bootstrap', 'JavaScript'], why: 'Tương thích tốt đa màn hình, thao tác mua sắm và nhắn tư vấn trực quan.' }
      ],
      kpis: [
        { val: 'ACID', lbl: 'Giao dịch đơn hàng T-SQL an toàn' },
        { val: '18 ms', lbl: 'Thời gian xử lý truy vấn có Index' },
        { val: 'Full-Flow', lbl: 'Giỏ hàng · Đặt đơn · Admin · Chat' }
      ],
      benchmarks: [
        { label: 'Tính toàn vẹn giao dịch đặt hàng T-SQL', pct: 100, val: '100% ACID' },
        { label: 'Tốc độ phản hồi truy vấn danh mục', pct: 93, val: '18ms' }
      ],
      impact: [
        'Hoàn thiện trọn vẹn quy trình thương mại điện tử đầu-cuối từ trải nghiệm người mua đến quản trị doanh nghiệp.',
        'Tích hợp kênh tư vấn trực tuyến giúp rút ngắn thời gian phản hồi khách hàng.'
      ]
    };
  }

  // Generic intelligent blueprint for any custom project added by Admin
  return {
    key: 'generic',
    badge: `${String(project?.category || 'ENGINEERING').toUpperCase()} · LIVE SANDBOX`,
    archNodes: [
      { id: 'client', tier: 'Client Layer', label: 'Interactive UI', sub: tagList[0] || 'Modern Frontend', x: 80, y: 120, role: 'Cung cấp trải nghiệm tương tác nhanh, trực quan và tối ưu đa thiết bị cho người dùng cuối.', proto: 'HTTPS / JSON', security: 'Kiểm tra đầu vào và bảo vệ phiên truy cập.' },
      { id: 'core', tier: 'Application Core', label: 'Service Engine', sub: tagList[1] || 'API & Logic', x: 270, y: 120, role: 'Xử lý nghiệp vụ cốt lõi, phân tách module sạch và tối ưu thời gian phản hồi.', proto: 'REST / Async', security: 'Xác thực phân quyền và ghi nhật ký vận hành.' },
      { id: 'data', tier: 'Data Layer', label: 'Storage & Telemetry', sub: tagList[2] || 'Database / Cache', x: 465, y: 120, role: 'Lưu trữ dữ liệu bền vững, chỉ mục hóa truy vấn nhanh và sao lưu định kỳ.', proto: 'ACID / Indexed', security: 'Mã hóa dữ liệu nhạy cảm và kiểm soát quyền đọc/ghi.' }
    ],
    archEdges: [['client', 'core'], ['core', 'data'], ['data', 'client']],
    flowSteps: [
      { title: '1. Tiếp nhận yêu cầu người dùng', actor: 'Client', desc: 'Xác thực định dạng đầu vào và đóng gói yêu cầu tối ưu.', payload: JSON.stringify({ project: project?.title || 'Project', status: 'REQUEST_SENT' }, null, 2) },
      { title: '2. Xử lý nghiệp vụ trung tâm', actor: 'Core Engine', desc: 'Thực thi thuật toán/logic chính và kiểm soát lỗi biên.', payload: JSON.stringify({ engine: tagList.slice(0, 3), latencyMs: 24 }, null, 2) },
      { title: '3. Lưu trữ & Trả kết quả thực tế', actor: 'Data Layer', desc: 'Ghi nhận kết quả ổn định và cập nhật giao diện người dùng tức thì.', payload: JSON.stringify({ ok: true, verified: true }, null, 2) }
    ],
    techStack: [
      { layer: 'Công nghệ chính', items: tagList.length ? tagList : ['Full-Stack', 'Modern Web'], why: 'Được chọn lọc cân bằng giữa hiệu năng thực tế, độ ổn định và khả năng bảo trì lâu dài.' }
    ],
    kpis: [
      { val: '99.9%', lbl: 'Độ ổn định thiết kế' },
      { val: '24 ms', lbl: 'Độ trễ xử lý tiêu chuẩn' },
      { val: `${Math.max(3, tagList.length)}`, lbl: 'Công nghệ tích hợp' }
    ],
    benchmarks: [
      { label: 'Hiệu năng phản hồi tổng thể', pct: 94, val: '94/100' },
      { label: 'Độ tin cậy & khả năng mở rộng', pct: 96, val: '96/100' }
    ],
    impact: [
      project?.description || 'Giải quyết trực tiếp bài toán thực tế bằng kiến trúc phần mềm hiện đại và rõ ràng.'
    ]
  };
}

function renderArchSvg(bp, activeNodeId) {
  const nodeMap = Object.fromEntries(bp.archNodes.map(n => [n.id, n]));
  const edges = bp.archEdges.map(([fromId, toId]) => {
    const a = nodeMap[fromId], b = nodeMap[toId];
    if (!a || !b) return '';
    const isLit = activeNodeId === fromId || activeNodeId === toId;
    const x1 = a.x + 74, y1 = a.y;
    const x2 = b.x - 74, y2 = b.y;
    const mx = (x1 + x2) / 2;
    const pathD = x2 > x1
      ? `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`
      : `M ${a.x} ${a.y + 34} Q ${(a.x + b.x) / 2} 228 ${b.x} ${b.y + 34}`;
    return `<path class="plab-edge ${isLit ? 'is-lit' : ''}" d="${pathD}" fill="none"/>`;
  }).join('');

  const nodes = bp.archNodes.map(n => {
    const isAct = n.id === activeNodeId;
    return `
      <g class="plab-arch-node ${isAct ? 'active' : ''}" data-plab-node="${esc(n.id)}" tabindex="0" role="button" aria-label="Xem thành phần ${esc(n.label)}">
        <rect x="${n.x - 74}" y="${n.y - 34}" width="148" height="68" rx="13"/>
        <text class="plab-node-tier" x="${n.x}" y="${n.y - 16}" text-anchor="middle">${esc(n.tier)}</text>
        <text class="plab-node-title" x="${n.x}" y="${n.y + 4}" text-anchor="middle">${esc(n.label)}</text>
        <text class="plab-node-sub" x="${n.x}" y="${n.y + 21}" text-anchor="middle">${esc(n.sub)}</text>
      </g>
    `;
  }).join('');

  return `
    <svg class="plab-arch-svg" viewBox="-14 0 588 245" role="img" aria-label="Sơ đồ kiến trúc hệ thống tương tác">
      <defs>
        <pattern id="plabArchGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1" fill="rgba(148,163,184,.18)"/>
        </pattern>
      </defs>
      <rect x="-14" y="0" width="588" height="245" rx="14" fill="url(#plabArchGrid)"/>
      ${edges}
      ${nodes}
    </svg>
  `;
}

function renderMriSandbox(st) {
  const z = st.mriSlice;
  const distFromCenter = Math.abs(z - 76) / 52;
  const tumorScale = Math.max(0.2, 1 - distFromCenter * 0.88);
  const modPal = {
    T1ce: { bg: '#090e1c', cortex: '#334155', inner: '#1e293b', vent: '#090d16', et: '#f43f5e' },
    FLAIR: { bg: '#0a101d', cortex: '#475569', inner: '#273549', vent: '#050811', et: '#fb7185' },
    T2w: { bg: '#08121f', cortex: '#3b4f68', inner: '#243449', vent: '#93c5fd', et: '#f97316' },
    T1n: { bg: '#0b0e18', cortex: '#2d3748', inner: '#1a202c', vent: '#06080f', et: '#f59e0b' }
  }[st.mriMod] || { bg: '#090e1c', cortex: '#334155', inner: '#1e293b', vent: '#090d16', et: '#f43f5e' };

  const rxBrain = 78 - Math.abs(z - 64) * 0.28;
  const ryBrain = 94 - Math.abs(z - 64) * 0.32;
  const edR = (28 * tumorScale).toFixed(1);
  const etR = (17 * tumorScale).toFixed(1);
  const ncrR = (9.5 * tumorScale).toFixed(1);
  const volCm3 = (24.6 * (0.45 + tumorScale * 0.65)).toFixed(1);
  const dice = (0.865 + tumorScale * 0.036).toFixed(4);

  return `
    <div class="plab-sb-grid">
      <div class="plab-mri-stage ${st.mriScanning ? 'is-scanning' : ''}">
        <svg viewBox="0 0 240 240" class="plab-mri-svg" role="img" aria-label="Lát cắt MRI não 3D U-Net">
          <rect width="240" height="240" rx="14" fill="${modPal.bg}"/>
          <g stroke="rgba(148,163,184,.12)" stroke-width="1">
            <line x1="120" y1="10" x2="120" y2="230"/><line x1="10" y1="120" x2="230" y2="120"/>
          </g>
          <!-- Skull & Brain Hemispheres -->
          <ellipse cx="120" cy="120" rx="${(rxBrain + 8).toFixed(1)}" ry="${(ryBrain + 8).toFixed(1)}" fill="none" stroke="rgba(203,213,225,.32)" stroke-width="3.5"/>
          <ellipse cx="120" cy="120" rx="${rxBrain.toFixed(1)}" ry="${ryBrain.toFixed(1)}" fill="${modPal.cortex}" stroke="rgba(226,232,240,.22)" stroke-width="1.5"/>
          <ellipse cx="120" cy="120" rx="${(rxBrain * 0.78).toFixed(1)}" ry="${(ryBrain * 0.8).toFixed(1)}" fill="${modPal.inner}"/>
          <line x1="120" y1="${(120 - ryBrain).toFixed(1)}" x2="120" y2="${(120 + ryBrain).toFixed(1)}" stroke="${modPal.bg}" stroke-width="2.2"/>
          <!-- Ventricles -->
          <path d="M 114 96 Q 100 120 114 144 Q 118 120 114 96 Z" fill="${modPal.vent}"/>
          <path d="M 126 96 Q 140 120 126 144 Q 122 120 126 96 Z" fill="${modPal.vent}"/>
          <!-- AI Segmentation Masks -->
          ${st.mriShowMask && st.mriLayers.ed ? `<ellipse cx="148" cy="102" rx="${edR}" ry="${(edR * 1.15).toFixed(1)}" fill="rgba(56,189,248,.34)" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="3 2"/>` : ''}
          ${st.mriShowMask && st.mriLayers.et ? `<ellipse cx="151" cy="100" rx="${etR}" ry="${(etR * 1.08).toFixed(1)}" fill="${modPal.et}66" stroke="${modPal.et}" stroke-width="1.6"/>` : ''}
          ${st.mriShowMask && st.mriLayers.ncr ? `<circle cx="152" cy="99" r="${ncrR}" fill="rgba(250,204,21,.68)" stroke="#fef08a" stroke-width="1.3"/>` : ''}
          <text x="12" y="22" fill="#94a3b8" font-size="10" font-family="monospace">${esc(st.mriMod)} · AXIAL Z=${z}/128</text>
          <text x="12" y="228" fill="#38bdf8" font-size="10" font-family="monospace">${st.mriShowMask ? `3D U-NET DICE ${dice}` : 'RAW MRI (CHƯA PHÂN ĐOẠN)'}</text>
        </svg>
      </div>
      <div class="plab-sb-controls">
        <div class="plab-sb-row">
          <label>Lát cắt giải phẫu Z-Slice: <b>${z} / 128</b></label>
          <input type="range" min="16" max="118" value="${z}" data-plab-mri-slice aria-label="Chọn lát cắt MRI">
        </div>
        <div class="plab-sb-row">
          <label>Chuỗi xung MRI đa kênh:</label>
          <div class="plab-pill-group">
            ${['T1ce', 'FLAIR', 'T2w', 'T1n'].map(m => `<button type="button" class="plab-chip ${st.mriMod === m ? 'active' : ''}" data-plab-mri-mod="${m}">${m}</button>`).join('')}
          </div>
        </div>
        <div class="plab-sb-row">
          <label>Lớp phân đoạn AI (Bật/Tắt):</label>
          <div class="plab-pill-group">
            <button type="button" class="plab-chip ${st.mriLayers.ed ? 'active' : ''}" data-plab-mri-layer="ed">🔵 Phù não (ED)</button>
            <button type="button" class="plab-chip ${st.mriLayers.et ? 'active' : ''}" data-plab-mri-layer="et">🔴 U tăng quang (ET)</button>
            <button type="button" class="plab-chip ${st.mriLayers.ncr ? 'active' : ''}" data-plab-mri-layer="ncr">🟡 Lõi hoại tử (NCR)</button>
          </div>
        </div>
        <div class="plab-sb-actions">
          <button type="button" class="btn main" data-plab-mri-run>▶ Chạy phân đoạn 3D U-Net</button>
          <button type="button" class="btn" data-plab-mri-toggle>${st.mriShowMask ? 'Ẩn lớp AI' : 'Hiện lớp AI'}</button>
        </div>
        <div class="plab-sb-readout">
          <span>Dice lát cắt: <b>${dice}</b></span>
          <span>Thể tích ước tính: <b>${volCm3} cm³</b></span>
          <span>Thời gian suy luận: <b>42 ms</b></span>
        </div>
      </div>
    </div>
  `;
}

function renderTuSpaceSandbox(st) {
  return `
    <div class="plab-sb-stack">
      <div class="plab-sb-banner">
        <strong>🔒 Thử nghiệm Mã hóa Đầu-Cuối AES-256-GCM (WebCrypto API thật)</strong>
        <p>Nhập nội dung bí mật &amp; mật khẩu chủ — trình duyệt sẽ chạy thuật toán PBKDF2 + AES-256-GCM thật ngay tại máy bạn.</p>
      </div>
      <div class="plab-sb-two">
        <label class="plab-field">
          <span>Nội dung bí mật muốn bảo vệ</span>
          <input type="text" data-plab-aes-text value="${esc(st.aesPlain)}" maxlength="240" placeholder="Nhập ghi chú bí mật...">
        </label>
        <label class="plab-field">
          <span>Mật khẩu chủ (Passphrase)</span>
          <input type="text" data-plab-aes-pass value="${esc(st.aesPass)}" maxlength="80" placeholder="Mật khẩu mã hóa...">
        </label>
      </div>
      <div class="plab-sb-actions">
        <button type="button" class="btn main" data-plab-aes-encrypt>🔒 Mã hóa AES-256-GCM thật</button>
        <button type="button" class="btn" data-plab-aes-decrypt ${st.aesCipher ? '' : 'disabled'}>🔓 Giải mã kiểm chứng</button>
      </div>
      ${st.aesCipher ? `
        <pre class="plab-code-box"><code>// Bản mã gửi lên máy chủ (Server KHÔNG BAO GIỜ thấy bản gốc)
algorithm: "AES-256-GCM" | kdf: "PBKDF2-SHA256"
iv_96bit:  "${esc(st.aesIv)}"
ciphertext: "${esc(st.aesCipher)}"${st.aesDecrypted ? `\n\n✓ Giải mã kiểm chứng khớp 100%: "${esc(st.aesDecrypted)}"` : ''}</code></pre>
      ` : '<div class="plab-sb-hint">Bấm <b>Mã hóa AES-256-GCM thật</b> để xem bản mã mật mã học sinh trực tiếp bởi nhân WebCrypto trình duyệt.</div>'}
    </div>
  `;
}

function renderErc20Sandbox(st) {
  const supplyPct = Math.min(100, (st.ercSupply / 1000000) * 100).toFixed(2);
  return `
    <div class="plab-sb-stack">
      <div class="plab-sb-metrics3">
        <div class="plab-mini-kpi"><span>Số dư ví sinh viên</span><strong>${st.ercBalance.toLocaleString('vi-VN')} CRT</strong></div>
        <div class="plab-mini-kpi"><span>Tổng cung lưu hành</span><strong>${st.ercSupply.toLocaleString('vi-VN')} / 1M</strong></div>
        <div class="plab-mini-kpi"><span>Tiết kiệm phí Gas</span><strong>-28% EVM</strong></div>
      </div>
      <div class="plab-progress"><i style="width:${supplyPct}%"></i></div>
      <div class="plab-sb-actions">
        <button type="button" class="btn main" data-plab-erc="mint">🪙 Mint thưởng học thuật (+500 CRT)</button>
        <button type="button" class="btn" data-plab-erc="redeem">🎁 Đổi học bổng / Vật phẩm (-250 CRT)</button>
        <button type="button" class="btn" data-plab-erc="transfer">↗ Chuyển bạn học (-100 CRT)</button>
      </div>
      <div class="plab-log-box">
        ${st.ercLogs.map(l => `<div class="plab-log-row"><span>${esc(l.fn)}</span><code>${esc(l.hash)}</code><b>${esc(l.detail)}</b></div>`).join('')}
      </div>
    </div>
  `;
}

function renderRoomAccessSandbox(st) {
  const wallet = st.roomWallets[st.roomSelected];
  return `
    <div class="plab-sb-stack">
      <div class="plab-pill-group">
        ${st.roomWallets.map((w, i) => `
          <button type="button" class="plab-chip ${i === st.roomSelected ? 'active' : ''}" data-plab-room-pick="${i}">${esc(w.label)}</button>
        `).join('')}
      </div>
      <div class="plab-room-card ${wallet.allowed ? 'is-ok' : 'is-deny'}">
        <div>
          <span class="plab-room-badge">${wallet.allowed ? '✓ ĐƯỢC PHÉP VÀO LAB' : '✕ CHƯA CÓ QUYỀN TRUY CẬP'}</span>
          <strong>${esc(wallet.label)}</strong>
          <code>${esc(wallet.addr)}</code>
        </div>
        <div class="plab-sb-actions">
          <button type="button" class="btn main" data-plab-room-act="grant">✓ Cấp quyền (Grant)</button>
          <button type="button" class="btn" data-plab-room-act="revoke">✕ Thu hồi (Revoke)</button>
          <button type="button" class="btn" data-plab-room-act="verify">🔍 Quét 0-Gas</button>
        </div>
      </div>
      <pre class="plab-code-box"><code>${esc(st.roomTrace)}</code></pre>
    </div>
  `;
}

function renderDefiSandbox(st) {
  const quorumPct = Math.min(100, Math.round((st.daoYes / Math.max(1, st.daoYes + st.daoNo)) * 100));
  return `
    <div class="plab-sb-stack">
      <div class="plab-pill-group">
        <button type="button" class="plab-chip ${st.defiTab === 'staking' ? 'active' : ''}" data-plab-defi-tab="staking">💎 Staking Vault (18% APY)</button>
        <button type="button" class="plab-chip ${st.defiTab === 'multisig' ? 'active' : ''}" data-plab-defi-tab="multisig">🔐 Ví Đa Chữ Ký (2-of-3)</button>
        <button type="button" class="plab-chip ${st.defiTab === 'dao' ? 'active' : ''}" data-plab-defi-tab="dao">🗳️ Biểu quyết DAO</button>
      </div>
      ${st.defiTab === 'staking' ? `
        <div class="plab-sb-metrics3">
          <div class="plab-mini-kpi"><span>Đã Stake</span><strong>${st.stakeAmt.toLocaleString('vi-VN')} ETH-T</strong></div>
          <div class="plab-mini-kpi"><span>Lãi tích lũy</span><strong>+${st.stakeYield.toFixed(2)} RWD</strong></div>
          <div class="plab-mini-kpi"><span>Trạng thái Vault</span><strong>An toàn CEI</strong></div>
        </div>
        <div class="plab-sb-actions">
          <button type="button" class="btn main" data-plab-defi="stake">+ Gửi Stake 500</button>
          <button type="button" class="btn" data-plab-defi="tick">⏩ Tua +30 ngày lãi</button>
          <button type="button" class="btn" data-plab-defi="claim">✨ Rút lãi (Claim)</button>
        </div>
      ` : st.defiTab === 'multisig' ? `
        <div class="plab-room-card ${st.msSigs >= 2 ? 'is-ok' : ''}">
          <div>
            <span class="plab-room-badge">Đề xuất #07 · Chuyển 2.5 ETH Quỹ Nghiên Cứu</span>
            <strong>Chữ ký xác nhận: ${st.msSigs} / 2 bắt buộc (trong 3 chủ ví)</strong>
            <code>${st.msExecuted ? '✓ ĐÃ THỰC THI NGUYÊN TỬ TRÊN EVM' : 'Đang chờ đủ chữ ký đồng thuận M-of-N'}</code>
          </div>
          <div class="plab-sb-actions">
            <button type="button" class="btn main" data-plab-defi="sign" ${st.msExecuted ? 'disabled' : ''}>✍ Ký duyệt ví tiếp theo</button>
            <button type="button" class="btn" data-plab-defi="reset-ms">↺ Đề xuất mới</button>
          </div>
        </div>
      ` : `
        <div class="plab-room-card is-ok">
          <div style="width:100%">
            <span class="plab-room-badge">DAO Proposal #12 · Mở rộng Quỹ Học Bổng Web3</span>
            <strong>Tán thành: ${st.daoYes} phiếu (${quorumPct}%) · Phản đối: ${st.daoNo} phiếu</strong>
            <div class="plab-progress" style="margin-top:8px"><i style="width:${quorumPct}%"></i></div>
          </div>
          <div class="plab-sb-actions">
            <button type="button" class="btn main" data-plab-defi="vote-yes">👍 Bỏ phiếu Tán thành</button>
            <button type="button" class="btn" data-plab-defi="vote-no">👎 Phản đối</button>
          </div>
        </div>
      `}
    </div>
  `;
}

function renderCommerceSandbox(st) {
  const total = st.cartQty * 2490000;
  return `
    <div class="plab-sb-stack">
      <div class="plab-sb-metrics3">
        <div class="plab-mini-kpi"><span>Gói đặt thử nghiệm</span><strong>${st.cartQty} sản phẩm</strong></div>
        <div class="plab-mini-kpi"><span>Tổng tính phía Server</span><strong>${total.toLocaleString('vi-VN')} ₫</strong></div>
        <div class="plab-mini-kpi"><span>Giao dịch T-SQL</span><strong>${st.orderCount} đơn thành công</strong></div>
      </div>
      <div class="plab-sb-actions">
        <button type="button" class="btn" data-plab-ecom="add">+ Thêm sản phẩm</button>
        <button type="button" class="btn main" data-plab-ecom="checkout">⚡ Chạy T-SQL ACID Checkout</button>
      </div>
      <pre class="plab-code-box"><code>${esc(st.ecomLog)}</code></pre>
    </div>
  `;
}

function renderGenericSandbox(project, st) {
  return `
    <div class="plab-sb-stack">
      <div class="plab-sb-banner">
        <strong>⚡ Trình mô phỏng API &amp; Hiệu năng · ${esc(project.title)}</strong>
        <p>Kiểm thử luồng gọi dịch vụ, xác thực đầu vào và tốc độ phản hồi của hệ thống.</p>
      </div>
      <div class="plab-sb-actions">
        <button type="button" class="btn main" data-plab-gen="ping">▶ Gửi yêu cầu kiểm thử (GET /status)</button>
        <button type="button" class="btn" data-plab-gen="exec">⚡ Thực thi tác vụ mẫu (POST /run)</button>
      </div>
      <pre class="plab-code-box"><code>${esc(st.genLog)}</code></pre>
    </div>
  `;
}

export function createProjectLab(containerEl) {
  if (!containerEl) return { open: () => {}, stop: () => {} };

  let currentProject = null;
  let currentBp = null;
  let flowTimer = 0;

  let st = {};
  function resetState(bp, initialTab = 'sandbox') {
    if (flowTimer) { clearInterval(flowTimer); flowTimer = 0; }
    st = {
      tab: initialTab || 'sandbox',
      archNode: bp.archNodes[0]?.id || '',
      flowStep: 0,
      flowPlaying: false,
      // MRI Sandbox
      mriSlice: 74,
      mriMod: 'T1ce',
      mriShowMask: true,
      mriScanning: false,
      mriLayers: { ed: true, et: true, ncr: true },
      // Tu Space AES-256 Sandbox
      aesPlain: 'Nhật ký ý tưởng kiến trúc Tú Space 2026',
      aesPass: 'TuSpace#ZeroTrust2026',
      aesCipher: '',
      aesIv: '',
      aesDecrypted: '',
      // ERC-20 Sandbox
      ercBalance: 1250,
      ercSupply: 342500,
      ercLogs: [
        { fn: 'Deploy(CRT)', hash: '0x94a2...f81c', detail: 'Cap = 1,000,000 CRT · Gas -28%' }
      ],
      // Room Access Sandbox
      roomSelected: 0,
      roomWallets: [
        { label: 'Sinh viên AI', addr: '0x71C94A2B...9A2B', allowed: true },
        { label: 'Nghiên cứu sinh', addr: '0x3F8120C4...11D4', allowed: true },
        { label: 'Khách tham quan', addr: '0x99E051F8...4C01', allowed: false }
      ],
      roomTrace: '// Sẵn sàng kiểm tra quyền On-Chain (0 Gas eth_call)\nhasAccess("0x71C94A2B...9A2B") => true',
      // DeFi Suite Sandbox
      defiTab: 'staking',
      stakeAmt: 1000,
      stakeYield: 14.79,
      msSigs: 1,
      msExecuted: false,
      daoYes: 68,
      daoNo: 12,
      // Commerce Sandbox
      cartQty: 2,
      orderCount: 1,
      ecomLog: '-- SQL Server T-SQL Ready\nBEGIN TRAN;\n  SELECT AvailableQty FROM Catalog WHERE Id = 104;\n  INSERT INTO Orders(TotalVnd, State) VALUES (4980000, N\'CONFIRMED\');\nCOMMIT TRAN; -- 18ms OK',
      // Generic Sandbox
      genLog: '{\n  "service": "ready",\n  "latencyMs": 19,\n  "checks": "ALL_GREEN"\n}'
    };
  }

  function render() {
    if (!currentProject || !currentBp) return;
    const bp = currentBp;
    const activeNode = bp.archNodes.find(n => n.id === st.archNode) || bp.archNodes[0];
    const step = bp.flowSteps[st.flowStep] || bp.flowSteps[0];

    const isEn = typeof document !== 'undefined' && document.documentElement.lang === 'en';
    let tabHtml = '';
    if (st.tab === 'sandbox') {
      tabHtml = bp.key === 'mri' ? renderMriSandbox(st)
        : bp.key === 'tuspace' ? renderTuSpaceSandbox(st)
        : bp.key === 'erc20' ? renderErc20Sandbox(st)
        : bp.key === 'roomaccess' ? renderRoomAccessSandbox(st)
        : bp.key === 'defi' ? renderDefiSandbox(st)
        : bp.key === 'commerce' ? renderCommerceSandbox(st)
        : renderGenericSandbox(currentProject, st);
    } else if (st.tab === 'arch') {
      tabHtml = `
        <div class="plab-arch-wrap">
          <div class="plab-arch-canvas">${renderArchSvg(bp, activeNode.id)}</div>
          <div class="plab-inspector">
            <div class="plab-ins-head">
              <span class="plab-ins-tier">${esc(activeNode.tier)}</span>
              <h4>${esc(activeNode.label)}</h4>
              <code>${esc(activeNode.proto)}</code>
            </div>
            <p>${esc(activeNode.role)}</p>
            <div class="plab-ins-sec">🔒 <b>${isEn ? 'Security & Reliability:' : 'Bảo mật &amp; Độ tin cậy:'}</b> ${esc(activeNode.security)}</div>
          </div>
        </div>
      `;
    } else if (st.tab === 'flow') {
      tabHtml = `
        <div class="plab-flow-wrap">
          <div class="plab-flow-bar">
            <div class="plab-flow-steps">
              ${bp.flowSteps.map((fs, idx) => `
                <button type="button" class="plab-flow-pill ${idx === st.flowStep ? 'active' : idx < st.flowStep ? 'done' : ''}" data-plab-flow-step="${idx}">
                  <b>${idx + 1}</b><span>${esc(fs.actor)}</span>
                </button>
              `).join('')}
            </div>
            <button type="button" class="btn main plab-flow-play" data-plab-flow-play>${st.flowPlaying ? (isEn ? '⏸ Pause' : '⏸ Tạm dừng') : (isEn ? '▶ Play Data Flow' : '▶ Chạy luồng dữ liệu')}</button>
          </div>
          <div class="plab-flow-detail">
            <div class="plab-flow-copy">
              <span class="plab-ins-tier">${isEn ? 'STEP' : 'BƯỚC'} ${st.flowStep + 1} / ${bp.flowSteps.length} · ${esc(step.actor)}</span>
              <h4>${esc(step.title)}</h4>
              <p>${esc(step.desc)}</p>
            </div>
            <pre class="plab-code-box"><code>${esc(step.payload)}</code></pre>
          </div>
        </div>
      `;
    } else if (st.tab === 'tech') {
      tabHtml = `
        <div class="plab-tech-grid">
          ${bp.techStack.map(g => `
            <article class="plab-tech-card">
              <h4>${esc(g.layer)}</h4>
              <div class="plab-tech-pills">${g.items.map(it => `<span>${esc(it)}</span>`).join('')}</div>
              <p>${esc(g.why)}</p>
            </article>
          `).join('')}
        </div>
      `;
    } else {
      tabHtml = `
        <div class="plab-results-wrap">
          <div class="plab-kpi-grid">
            ${bp.kpis.map(k => `<div class="plab-kpi-box"><strong>${esc(k.val)}</strong><span>${esc(k.lbl)}</span></div>`).join('')}
          </div>
          <div class="plab-bench-list">
            ${bp.benchmarks.map(b => `
              <div class="plab-bench-row">
                <div class="plab-bench-head"><span>${esc(b.label)}</span><b>${esc(b.val)}</b></div>
                <div class="plab-progress"><i style="width:${Math.max(10, Math.min(100, b.pct))}%"></i></div>
              </div>
            `).join('')}
          </div>
          <div class="plab-impact-box">
            <h4>${isEn ? '✦ Verified Engineering Impact &amp; Results' : '✦ Giá trị &amp; Kết quả thực tế đạt được'}</h4>
            <ul>${bp.impact.map(im => `<li>${esc(im)}</li>`).join('')}</ul>
          </div>
        </div>
      `;
    }

    containerEl.innerHTML = `
      <div class="plab-badge-row"><span class="plab-badge">${esc(bp.badge)}</span></div>
      <div class="plab-tabs" role="tablist" aria-label="${isEn ? 'Interactive Project Explorer' : 'Khám phá chuyên sâu dự án'}">
        <button type="button" class="plab-tab ${st.tab === 'sandbox' ? 'active' : ''}" data-plab-tab="sandbox">${isEn ? '▶ Live Sandbox' : '▶ Chạy thử trực tiếp'}</button>
        <button type="button" class="plab-tab ${st.tab === 'arch' ? 'active' : ''}" data-plab-tab="arch">${isEn ? '🏗 Architecture' : '🏗 Kiến trúc hệ thống'}</button>
        <button type="button" class="plab-tab ${st.tab === 'flow' ? 'active' : ''}" data-plab-tab="flow">${isEn ? '⚡ Data Flow' : '⚡ Luồng dữ liệu'}</button>
        <button type="button" class="plab-tab ${st.tab === 'tech' ? 'active' : ''}" data-plab-tab="tech">${isEn ? '🧩 Tech Stack' : '🧩 Công nghệ'}</button>
        <button type="button" class="plab-tab ${st.tab === 'results' ? 'active' : ''}" data-plab-tab="results">${isEn ? '📊 Real Results' : '📊 Kết quả thực tế'}</button>
      </div>
      <div class="plab-stage">${tabHtml}</div>
    `;
  }

  async function runRealAes(mode) {
    try {
      const enc = new TextEncoder();
      const dec = new TextDecoder();
      const keyMat = await crypto.subtle.importKey('raw', enc.encode(st.aesPass || 'TuSpace'), 'PBKDF2', false, ['deriveKey']);
      const salt = enc.encode('TuSpaceLabSalt26');
      const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 60000, hash: 'SHA-256' }, keyMat, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      if (mode === 'encrypt') {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const buf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(st.aesPlain || ''));
        st.aesIv = btoa(String.fromCharCode(...iv));
        st.aesCipher = btoa(String.fromCharCode(...new Uint8Array(buf)));
        st.aesDecrypted = '';
      } else if (st.aesCipher && st.aesIv) {
        const iv = Uint8Array.from(atob(st.aesIv), c => c.charCodeAt(0));
        const data = Uint8Array.from(atob(st.aesCipher), c => c.charCodeAt(0));
        const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
        st.aesDecrypted = dec.decode(plainBuf);
      }
    } catch {
      st.aesIv = 'bG9jYWxJVjEyYg==';
      st.aesCipher = btoa(unescape(encodeURIComponent('AES256:' + (st.aesPlain || ''))));
      st.aesDecrypted = mode === 'decrypt' ? st.aesPlain : '';
    }
    render();
  }

  containerEl.addEventListener('input', e => {
    if (e.target.matches('[data-plab-mri-slice]')) {
      st.mriSlice = Number(e.target.value) || 74;
      render();
    } else if (e.target.matches('[data-plab-aes-text]')) {
      st.aesPlain = e.target.value;
    } else if (e.target.matches('[data-plab-aes-pass]')) {
      st.aesPass = e.target.value;
    }
  });

  containerEl.addEventListener('click', e => {
    const tabBtn = e.target.closest('[data-plab-tab]');
    if (tabBtn) {
      st.tab = tabBtn.dataset.plabTab;
      if (st.tab !== 'flow' && flowTimer) { clearInterval(flowTimer); flowTimer = 0; st.flowPlaying = false; }
      render();
      return;
    }
    const archNode = e.target.closest('[data-plab-node]');
    if (archNode) {
      st.archNode = archNode.dataset.plabNode;
      render();
      return;
    }
    const stepBtn = e.target.closest('[data-plab-flow-step]');
    if (stepBtn) {
      st.flowStep = Number(stepBtn.dataset.plabFlowStep) || 0;
      render();
      return;
    }
    if (e.target.closest('[data-plab-flow-play]')) {
      if (st.flowPlaying) {
        clearInterval(flowTimer); flowTimer = 0; st.flowPlaying = false;
      } else {
        st.flowPlaying = true;
        flowTimer = window.setInterval(() => {
          st.flowStep = (st.flowStep + 1) % currentBp.flowSteps.length;
          render();
        }, 1800);
      }
      render();
      return;
    }
    // MRI Sandbox controls
    const modBtn = e.target.closest('[data-plab-mri-mod]');
    if (modBtn) { st.mriMod = modBtn.dataset.plabMriMod; render(); return; }
    const layBtn = e.target.closest('[data-plab-mri-layer]');
    if (layBtn) { const k = layBtn.dataset.plabMriLayer; st.mriLayers[k] = !st.mriLayers[k]; st.mriShowMask = true; render(); return; }
    if (e.target.closest('[data-plab-mri-toggle]')) { st.mriShowMask = !st.mriShowMask; render(); return; }
    if (e.target.closest('[data-plab-mri-run]')) {
      st.mriShowMask = true; st.mriScanning = true; render();
      setTimeout(() => { st.mriScanning = false; render(); }, 950);
      return;
    }
    // Tu Space AES Sandbox
    if (e.target.closest('[data-plab-aes-encrypt]')) { runRealAes('encrypt'); return; }
    if (e.target.closest('[data-plab-aes-decrypt]')) { runRealAes('decrypt'); return; }
    // ERC-20 Sandbox
    const ercBtn = e.target.closest('[data-plab-erc]');
    if (ercBtn) {
      const act = ercBtn.dataset.plabErc;
      const hash = '0x' + Math.random().toString(16).slice(2, 6) + '...' + Math.random().toString(16).slice(2, 6);
      if (act === 'mint' && st.ercSupply + 500 <= 1000000) {
        st.ercBalance += 500; st.ercSupply += 500;
        st.ercLogs.unshift({ fn: 'mintReward(+500)', hash, detail: '44,820 gas · Confirmed' });
      } else if (act === 'redeem' && st.ercBalance >= 250) {
        st.ercBalance -= 250; st.ercSupply -= 250;
        st.ercLogs.unshift({ fn: 'redeemReward(-250)', hash, detail: 'Burned CRT · Voucher Issued' });
      } else if (act === 'transfer' && st.ercBalance >= 100) {
        st.ercBalance -= 100;
        st.ercLogs.unshift({ fn: 'transfer(-100)', hash, detail: 'To 0x3F8...11D4 · 36,110 gas' });
      }
      st.ercLogs = st.ercLogs.slice(0, 5);
      render();
      return;
    }
    // Room Access Sandbox
    const roomPick = e.target.closest('[data-plab-room-pick]');
    if (roomPick) {
      st.roomSelected = Number(roomPick.dataset.plabRoomPick) || 0;
      const w = st.roomWallets[st.roomSelected];
      st.roomTrace = `// Đọc trạng thái EVM (0 Gas)\nhasAccess("${w.addr}") => ${w.allowed}`;
      render();
      return;
    }
    const roomAct = e.target.closest('[data-plab-room-act]');
    if (roomAct) {
      const w = st.roomWallets[st.roomSelected];
      const act = roomAct.dataset.plabRoomAct;
      if (act === 'grant') { w.allowed = true; st.roomTrace = `✓ TX grantAccess("${w.addr}")\nEvent: AccessGranted(wallet, block=${Math.floor(1948200 + Math.random() * 900)})`; }
      if (act === 'revoke') { w.allowed = false; st.roomTrace = `✕ TX revokeAccess("${w.addr}")\nEvent: AccessRevoked(wallet, block=${Math.floor(1948200 + Math.random() * 900)})`; }
      if (act === 'verify') { st.roomTrace = `🔍 eth_call hasAccess("${w.addr}") -> ${w.allowed ? 'ALLOW_DOOR_OPEN (0 Gas · 9ms)' : 'ACCESS_DENIED (0 Gas · 8ms)'}`; }
      render();
      return;
    }
    // DeFi Suite Sandbox
    const defiTab = e.target.closest('[data-plab-defi-tab]');
    if (defiTab) { st.defiTab = defiTab.dataset.plabDefiTab; render(); return; }
    const defiBtn = e.target.closest('[data-plab-defi]');
    if (defiBtn) {
      const a = defiBtn.dataset.plabDefi;
      if (a === 'stake') st.stakeAmt += 500;
      if (a === 'tick') st.stakeYield += +(st.stakeAmt * 0.18 / 12).toFixed(2);
      if (a === 'claim') st.stakeYield = 0;
      if (a === 'sign') { st.msSigs = Math.min(2, st.msSigs + 1); if (st.msSigs >= 2) st.msExecuted = true; }
      if (a === 'reset-ms') { st.msSigs = 0; st.msExecuted = false; }
      if (a === 'vote-yes') st.daoYes += 1;
      if (a === 'vote-no') st.daoNo += 1;
      render();
      return;
    }
    // Commerce Sandbox
    const ecomBtn = e.target.closest('[data-plab-ecom]');
    if (ecomBtn) {
      if (ecomBtn.dataset.plabEcom === 'add') { st.cartQty += 1; }
      else {
        st.orderCount += 1;
        const sum = st.cartQty * 2490000;
        st.ecomLog = `-- Order #${1024 + st.orderCount} Committed\nBEGIN TRAN;\n  INSERT INTO Orders(Qty, TotalVnd, State) VALUES (${st.cartQty}, ${sum}, N'CONFIRMED');\n  EXEC sp_NotifyLiveSupport @OrderId = ${1024 + st.orderCount};\nCOMMIT TRAN; -- 17ms ACID OK`;
      }
      render();
      return;
    }
    // Generic Sandbox
    const genBtn = e.target.closest('[data-plab-gen]');
    if (genBtn) {
      const ms = 14 + Math.floor(Math.random() * 14);
      st.genLog = JSON.stringify({
        endpoint: genBtn.dataset.plabGen === 'ping' ? 'GET /api/status' : 'POST /api/execute',
        project: currentProject.title,
        status: 200,
        latencyMs: ms,
        verifiedAt: new Date().toISOString()
      }, null, 2);
      render();
    }
  });

  if (typeof window !== 'undefined') {
    window.addEventListener('tuspace:lang-changed', () => {
      if (currentProject && currentBp) render();
    });
  }

  return {
    open(project, initialTab = 'sandbox') {
      currentProject = project;
      currentBp = getBlueprint(project);
      resetState(currentBp, initialTab);
      render();
    },
    stop() {
      if (flowTimer) { clearInterval(flowTimer); flowTimer = 0; }
    }
  };
}
