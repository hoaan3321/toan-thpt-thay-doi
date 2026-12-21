import { Fragment, useEffect, useMemo, useState } from 'react';
import MathText from './MathText';
import { eqParams, getSession, ilike, isSupabaseConfigured, signIn, signOut, signUp, recoverPassword, resendConfirmation, updatePassword, supabaseCount, supabaseDelete, supabaseGet, supabaseInsert, supabaseRpc, supabaseUpdate, type AuthSession } from './supabase';
import { LEVELS, QTYPES, QTYPE_LABEL, type Assignment, type ClassRecord, type ExamRecord, type Level, type QType, type Question, type StudentRecord, type Submission, type TheoryNote } from './types';
import { ADMIN_ZALO_QR } from './zaloAdminQr';

type Tab = 'overview' | 'bank' | 'theory' | 'english' | 'matrix' | 'created' | 'print' | 'assign' | 'take' | 'results' | 'admin' | 'users' | 'practice' | 'news' | 'games' | 'payment' | 'referral';

const TAB_META: Record<Tab, { eyebrow: string; title: string; desc: string }> = {
  overview: { eyebrow: 'Trang chủ', title: 'Toán Thầy Đôi - Love Math', desc: 'Nền tảng dạy và học Toán từ lớp 1 đến Ôn thi đại học.' },
  bank: { eyebrow: 'Ngân hàng câu hỏi', title: 'Kho câu hỏi Toán lớp 1–12 và Ôn thi đại học', desc: 'Lọc theo lớp, bài, dạng và mức độ; xem đáp án cùng lời giải chi tiết.' },
  theory: { eyebrow: 'Học liệu', title: 'Lý thuyết trọng tâm', desc: 'Tóm tắt kiến thức theo chương, trình bày ngắn gọn để dạy và ôn tập.' },
  english: { eyebrow: 'Toán tiếng Anh', title: 'English Math THPT', desc: 'Bài tập, lời giải song ngữ và từ vựng bắt buộc theo từng bài.' },
  matrix: { eyebrow: 'Tạo đề', title: 'Tạo đề theo ma trận', desc: 'Sinh nhiều mã đề tương đương, xem ma trận và bảng đặc tả trước khi xuất file.' },
  created: { eyebrow: 'Đề đã tạo', title: 'Đề đã tạo', desc: 'Mở lại từng đề đã lưu kèm ma trận đề, bảng đặc tả và đáp án của từng mã.' },
  print: { eyebrow: 'Xuất bản', title: 'In đề / đáp án', desc: 'Xem bản in chuẩn A4 và xuất DOCX, PDF, LaTeX cho đề và đáp án.' },
  assign: { eyebrow: 'Lớp học', title: 'Lớp học & giao bài', desc: 'Tạo lớp, nhập học sinh và giao bài bằng mã vào làm bài.' },
  take: { eyebrow: 'Làm bài trực tuyến', title: 'Học sinh làm bài', desc: 'Nhập mã giao bài để làm bài có bấm giờ và nộp trực tuyến.' },
  results: { eyebrow: 'Báo cáo', title: 'Kết quả / Thống kê', desc: 'Theo dõi điểm, tỉ lệ đúng và bài nộp của từng học sinh.' },
  admin: { eyebrow: 'Quản trị', title: 'Quản trị câu hỏi', desc: 'Thêm, sửa và kiểm soát chất lượng ngân hàng câu hỏi.' },
  users: { eyebrow: 'Quản trị hệ thống', title: 'Quản lý người dùng', desc: 'Cấp quyền giáo viên, học sinh và quyền Toán tiếng Anh.' },
  practice: { eyebrow: 'Tự luyện', title: 'Luyện tập cá nhân', desc: 'Chọn lớp, bài và mức độ để luyện theo nhịp của riêng bạn.' },
  news: { eyebrow: 'Cập nhật', title: 'Tin giáo dục', desc: 'Thông tin chính thức từ Bộ Giáo dục và Đào tạo.' },
  games: { eyebrow: 'Ôn tập vui', title: 'Trò chơi Toán học', desc: '15 trò chơi có âm thanh và sân khấu 3D cho tiết ôn tập sôi nổi.' },
  payment: { eyebrow: 'Tài khoản', title: 'Thanh toán / gia hạn', desc: 'Gia hạn gói sử dụng bằng chuyển khoản và mã QR tự động xác nhận.' },
  referral: { eyebrow: 'Giới thiệu người dùng', title: 'Giới thiệu bạn bè, nhận thêm ngày full', desc: 'Chia sẻ mã giới thiệu: bạn của bạn được thêm 3 ngày full tính năng, bạn cũng được thêm 3 ngày.' },
};

interface GeneratedCode {
  code: number;
  questions: Question[];
  rawPoints: number;
}

interface EnglishQuestion {
  id: number;
  grade: number;
  lesson: string;
  lesson_vi: string;
  dang: string;
  dang_vi: string;
  level: string;
  qtype: QType;
  title: string;
  problem: string;
  options: string[];
  answer: string;
  solution_en: string;
  solution_vi: string;
  vocabulary: { term: string; meaning: string }[];
  interesting: boolean;
}

interface Profile {
  user_id: string;
  email: string;
  role: 'student' | 'teacher' | 'admin';
  full_access: boolean;
  english_access: boolean;
  english_requested: boolean;
  muse_ai_access?: boolean;
  muse_daily_limit?: number;
  muse_token_balance?: number;
  muse_tokens_used?: number;
  trial_ends_at: string;
  created_at: string;
  referral_code?: string | null;
  referred_by?: string | null;
  referral_count?: number;
  last_ip?: string | null;
  must_change_password?: boolean;
}

interface EnglishVocabulary { id: string; grade: number; lesson: string; lesson_vi: string; term: string; meaning: string; freq: number; ipa?: string; }

interface PaymentRequest {
  id: number;
  user_id: string;
  email: string;
  package_days: number;
  amount: number;
  product_type?: string;
  token_amount?: number;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  note: string;
  transfer_code?: string | null;
  transaction_ref?: string;
  balance_after?: number | null;
  created_at: string;
  approved_at?: string | null;
  paid_at?: string | null;
}

interface PaymentTransaction {
  id: number;
  payment_request_id?: number | null;
  user_id?: string | null;
  email: string;
  amount: number;
  package_days: number;
  product_type?: string;
  token_amount?: number;
  status: string;
  provider: string;
  provider_ref: string;
  transfer_code: string;
  balance_after?: number | null;
  created_at: string;
}

const OFFICIAL_PRICE_START = new Date('2026-12-25T00:00:00+07:00').getTime();
const ADMIN_ZALO_URL = 'https://zaloapp.com/qr/p/1jut6lfj4mpt3';
const PAYMENT_PACKAGES = [
  { days: 7, amount: 49000, officialAmount: 79000, label: 'Gói 7 ngày', desc: 'Gia hạn full tính năng trong 7 ngày.' },
  { days: 30, amount: 99000, officialAmount: 169000, label: 'Gói 30 ngày', desc: 'Gia hạn full tính năng trong 30 ngày, tiết kiệm hơn gói 7 ngày.' },
];

const MUSE_TOKEN_PACKAGES = [
  { tokens: 100000, amount: 19000, label: 'Muse 100.000 token', desc: 'Dùng Muse Spark 1.3 theo token thật, trừ dần sau mỗi câu trả lời.' },
  { tokens: 300000, amount: 49000, label: 'Muse 300.000 token', desc: 'Gói tiết kiệm cho người dùng Muse AI thường xuyên.' },
  { tokens: 1000000, amount: 129000, label: 'Muse 1.000.000 token', desc: 'Gói lớn cho giáo viên dùng Muse AI nhiều.' },
];

function paymentProductLabel(req: { product_type?: string; token_amount?: number; package_days: number }) {
  return req.product_type === 'muse_tokens' ? `Gói token Muse ${(req.token_amount ?? 0).toLocaleString('vi-VN')} token` : `Gói ${req.package_days} ngày`;
}

function paymentPackagePrice(pack: (typeof PAYMENT_PACKAGES)[number], now = Date.now()) {
  return now >= OFFICIAL_PRICE_START ? pack.officialAmount : pack.amount;
}

function paymentDiscountPercent(pack: (typeof PAYMENT_PACKAGES)[number]) {
  return Math.round((1 - pack.amount / pack.officialAmount) * 100);
}

interface PaymentSettings {
  id: number;
  bank_id: string;
  account_number: string;
  account_name: string;
  updated_at?: string;
}


function paymentContent(code: string): string {
  const phrases = ['Thanh toan goi Toan Thay Doi', 'Phi su dung Toan Thay Doi', 'Thanh toan dich vu hoc Toan', 'Gia han goi Toan Thay Doi', 'Thanh toan tai khoan hoc Toan', 'Dang ky goi Toan Thay Doi', 'Thanh toan khoa hoc Toan', 'Phi hoc Toan truc tuyen', 'Mo khoa Toan Thay Doi', 'Thanh toan ung dung hoc Toan'];
  let h = 0; for (const ch of code) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `${phrases[h % phrases.length]} ${code}`;
}

function paymentQrUrl(settings: PaymentSettings | null, req: PaymentRequest): string {
  const bankId = (settings?.bank_id || '').trim().toUpperCase();
  const accountNumber = (settings?.account_number || '').replace(/\s+/g, '');
  const accountName = (settings?.account_name || '').trim();
  const code = (req.transfer_code || '').trim();
  const amount = Math.round(Number(req.amount || 0));
  if (!bankId || !accountNumber || !code || !amount) return '';
  const params = new URLSearchParams({ amount: String(amount), addInfo: paymentContent(code) });
  if (accountName) params.set('accountName', accountName);
  return `https://img.vietqr.io/image/${encodeURIComponent(bankId)}-${encodeURIComponent(accountNumber)}-compact2.png?${params.toString()}`;
}


const NEWS_SOURCES = [
  { title: 'Tin tức Bộ Giáo dục và Đào tạo', desc: 'Tin hoạt động của Bộ, thông cáo báo chí, tin tổng hợp giáo dục.', url: 'https://moet.gov.vn/tin-tuc' },
  { title: 'Giáo dục trung học', desc: 'Tin và văn bản liên quan bậc trung học, trường phổ thông, sách giáo khoa.', url: 'https://moet.gov.vn/chuyen-de-giao-duc-va-dao-tao/giao-duc-trung-hoc?menuId=Article.DraftText&categoryId=15165247' },
  { title: 'Thi tốt nghiệp THPT và chính sách giáo dục', desc: 'Dự thảo quy chế thi, chính sách đột phá phát triển giáo dục.', url: 'https://moet.gov.vn/tin-tuc/nganh-giao-duc-thuc-hien-nghi-quyet-71-nq-tw-ve-dot-pha-phat-trien-giao-duc-va-dao-tao' },
];

const NEWS_ITEMS = [
  { title: 'Dự thảo Thông tư ban hành Quy chế thi tốt nghiệp THPT', date: '26/11/2026', tag: 'Thi tốt nghiệp', desc: 'Bộ GDĐT đăng tải dự thảo Thông tư Quy chế thi tốt nghiệp THPT để lấy ý kiến góp ý, tăng cường an ninh, an toàn kỳ thi.', url: 'https://moet.gov.vn/tin-tuc/nganh-giao-duc-thuc-hien-nghi-quyet-71-nq-tw-ve-dot-pha-phat-trien-giao-duc-va-dao-tao' },
  { title: 'Hội thảo Giáo dục 2026: Hoàn thiện chính sách, bảo đảm nguồn lực', date: '27/11/2026', tag: 'Chính sách', desc: 'Hội thảo tại Nhà Quốc hội về cơ chế, chính sách và nguồn lực thực hiện đột phá phát triển giáo dục và đào tạo.', url: 'https://moet.gov.vn/tin-tuc' },
  { title: 'Công văn hướng dẫn xây dựng văn hóa học đường', date: '2026', tag: 'Công văn', desc: 'Công văn của Bộ GDĐT hướng dẫn tổ chức Ngày Văn hóa Việt Nam gắn với xây dựng văn hóa học đường, gửi các sở GDĐT và cơ sở giáo dục.', url: 'https://moet.gov.vn/upload/2007219/20261103/30_10_26_cong-van-huong-dan-chi-thi-35-bgddt_2012_30101545_signed_5742_01111914_signed_4075_02110916_signed_5673_5cae3.pdf' },
  { title: '25 năm giáo dục hòa nhập tại Việt Nam', date: '26/11/2026', tag: 'Tin Bộ', desc: 'Hội thảo kỷ niệm 25 năm giáo dục hòa nhập, nhìn lại kết quả và định hướng phát triển trong thời gian tới.', url: 'https://moet.gov.vn/tin-tuc' },
  { title: 'Thông tư về SGK điện tử và dạy thêm, học thêm', date: '2026', tag: 'Trung học', desc: 'Tin giáo dục trung học: quy định chuyển thể SGK bản in sang SGK điện tử; sửa đổi quy định về dạy thêm, học thêm.', url: 'https://moet.gov.vn/chuyen-de-giao-duc-va-dao-tao/giao-duc-trung-hoc?menuId=Article.DraftText&categoryId=15165247' },
];

export const SCHOOL_LEVELS = [
  { key: 'primary', label: 'Tiểu học', grades: [1, 2, 3, 4, 5] },
  { key: 'middle', label: 'THCS', grades: [6, 7, 8, 9] },
  { key: 'high', label: 'THPT', grades: [10, 11, 12] },
  { key: 'exam', label: 'Ôn thi đại học', grades: [13] },
] as const;

export function gradeLabel(g: number): string {
  return g === 13 ? 'Ôn thi đại học' : `Lớp ${g}`;
}

export const ENGLISH_LESSONS: Record<number, string[]> = {
  1: ["Các số đến 10", "Phép cộng, phép trừ trong phạm vi 10", "Các số đến 20", "Phép cộng, phép trừ trong phạm vi 20", "Các số đến 100", "Phép cộng, phép trừ trong phạm vi 100", "Độ dài và đo độ dài", "Thời gian", "Hình học phẳng cơ bản"],
  2: ["Phép cộng, phép trừ trong phạm vi 100", "Phép nhân, phép chia", "Các số đến 1000", "Phép cộng, phép trừ trong phạm vi 1000", "Đo lường", "Hình học và đo lường", "Thống kê cơ bản"],
  3: ["Các số đến 100000", "Phép nhân, phép chia trong phạm vi 100000", "Phân số", "Đo lường", "Hình học phẳng", "Thống kê và xác suất"],
  4: ["Số tự nhiên", "Phân số", "Phép tính với phân số", "Góc và đo góc", "Hình học phẳng", "Thống kê và xác suất"],
  5: ["Số thập phân", "Phép tính với số thập phân", "Tỉ số và tỉ lệ", "Diện tích và thể tích", "Chuyển động đều", "Thống kê và xác suất"],
  6: ["Tập hợp số tự nhiên", "Tính chia hết", "Số nguyên", "Phân số", "Số thập phân", "Hình học phẳng", "Thống kê và xác suất"],
  7: ["Số hữu tỉ", "Số thực", "Tỉ lệ thức", "Biểu thức đại số", "Đường thẳng song song", "Tam giác", "Thống kê và xác suất"],
  8: ["Đa thức", "Phân thức đại số", "Phương trình bậc nhất", "Hàm số bậc nhất", "Định lí Pythagore", "Tứ giác", "Xác suất"],
  9: ["Căn bậc hai", "Hàm số bậc hai", "Phương trình bậc hai", "Hệ phương trình", "Đường tròn", "Hình học không gian", "Thống kê và xác suất"],
  13: ["Hàm số và đồ thị", "Đạo hàm và ứng dụng", "Nguyên hàm, tích phân", "Mũ và lôgarit", "Hình học không gian Oxyz", "Xác suất và tổ hợp", "Dãy số, cấp số", "Hình học không gian cổ điển"],
  10: ['Mệnh đề','Tập hợp','Các phép toán trên tập hợp','Bất phương trình bậc nhất hai ẩn','Hệ bất phương trình bậc nhất hai ẩn','Giá trị lượng giác của một góc từ 0° đến 180°','Hệ thức lượng trong tam giác','Các khái niệm mở đầu','Tổng và hiệu của hai vectơ','Tích của một vectơ với một số','Vectơ trong mặt phẳng tọa độ','Tích vô hướng của hai vectơ','Số gần đúng và sai số','Các số đặc trưng đo xu thế trung tâm','Các số đặc trưng đo độ phân tán','Hàm số','Hàm số bậc hai','Dấu của tam thức bậc hai','Phương trình quy về phương trình bậc hai','Phương trình đường thẳng','Vị trí tương đối giữa hai đường thẳng. Góc và khoảng cách','Đường tròn trong mặt phẳng tọa độ','Ba đường conic','Quy tắc đếm','Hoán vị, chỉnh hợp và tổ hợp','Nhị thức Newton','Biến cố và định nghĩa cổ điển của xác suất','Thực hành tính xác suất theo định nghĩa cổ điển','Hệ phương trình bậc nhất ba ẩn','Phương pháp quy nạp toán học. Nhị thức Newton','Ba đường conic và ứng dụng'],
  11: ['Giá trị lượng giác của góc lượng giác','Công thức lượng giác','Hàm số lượng giác','Phương trình lượng giác','Dãy số','Cấp số cộng','Cấp số nhân','Mẫu số liệu ghép nhóm','Các số đặc trưng đo xu thế trung tâm cho mẫu số liệu ghép nhóm','Đường thẳng và mặt phẳng trong không gian','Hai đường thẳng song song','Đường thẳng song song với mặt phẳng','Hai mặt phẳng song song','Phép chiếu song song','Giới hạn của dãy số','Giới hạn của hàm số','Hàm số liên tục','Lũy thừa với số mũ thực','Lôgarit','Hàm số mũ và hàm số lôgarit','Phương trình, bất phương trình mũ và lôgarit','Hai đường thẳng vuông góc','Đường thẳng vuông góc với mặt phẳng','Phép chiếu vuông góc. Góc giữa đường thẳng và mặt phẳng','Hai mặt phẳng vuông góc','Khoảng cách','Thể tích','Biến cố hợp, biến cố giao, biến cố độc lập','Công thức cộng xác suất','Công thức nhân xác suất cho hai biến cố độc lập','Định nghĩa và ý nghĩa của đạo hàm','Các quy tắc tính đạo hàm','Đạo hàm cấp hai','Phép biến hình trong mặt phẳng','Làm quen với một vài khái niệm của lí thuyết đồ thị','Một số yếu tố vẽ kĩ thuật'],
  12: ['Tính đơn điệu và cực trị của hàm số','Giá trị lớn nhất và giá trị nhỏ nhất của hàm số','Đường tiệm cận của đồ thị hàm số','Khảo sát sự biến thiên và vẽ đồ thị của hàm số','Ứng dụng đạo hàm để giải quyết một số vấn đề liên quan đến thực tiễn','Vectơ trong không gian','Hệ trục tọa độ trong không gian','Biểu thức toạ độ của các phép toán vectơ','Khoảng biến thiên và khoảng tứ phân vị','Phương sai và độ lệch chuẩn','Nguyên hàm','Tích phân','Ứng dụng hình học của tích phân','Phương trình mặt phẳng','Phương trình đường thẳng trong không gian','Phương trình mặt cầu','Công thức tính góc trong không gian','Xác suất có điều kiện','Công thức xác suất toàn phần và công thức Bayes'],
};

export const GAME_MODES = [
  { id: 'tug', name: 'Kéo Co Kiến Thức', icon: '🚣', desc: 'Trả lời đúng kéo thuyền về phía đội mình', seconds: 20 },
  { id: 'versus', name: 'Game Đối Kháng', icon: '⚔️', desc: 'Đúng đẩy đối thủ lùi lại, sai bị đẩy ngược', seconds: 15 },
  { id: 'paced', name: 'Trắc Nghiệm Theo Nhịp Độ', icon: '🎤', desc: 'Giáo viên điều khiển nhịp, hiện đáp án rồi mới sang câu', seconds: 0, manual: true },
  { id: 'mines', name: 'Dò Mìn', icon: '💣', desc: 'Chọn ô đúng để qua bãi mìn, 3 mạng', seconds: 20, lives: 3 },
  { id: 'zombie', name: 'Chặn Zombie', icon: '🧟', desc: 'Trả lời đúng bắn hạ zombie trước khi tràn qua rào', seconds: 12 },
  { id: 'puzzle', name: 'Lật Mảnh Ghép', icon: '🧩', desc: 'Đúng mở từng mảnh ghép của bức tranh', seconds: 25 },
  { id: 'train', name: 'Đoàn Tàu Tri Thức', icon: '🚂', desc: 'Đúng nối thêm một toa tàu', seconds: 20 },
  { id: 'turn', name: 'Game Theo Lượt', icon: '🎲', desc: 'Tung xúc xắc, đúng tiến trên bàn cờ', seconds: 20 },
  { id: 'fruit', name: 'Chém Hoa Quả', icon: '🍉', desc: 'Chém đúng hoa quả mang đáp án', seconds: 10 },
  { id: 'stars', name: 'Cuộc Đua Ngôi Sao', icon: '⭐', desc: 'Đúng giành ngôi sao về đích', seconds: 15 },
  { id: 'tilt', name: 'Quiz Nghiêng Đầu', icon: '🙆', desc: 'Nghiêng trái/phải chọn đáp án A/B/C/D', seconds: 15 },
  { id: 'flying', name: 'Từ Ngữ Biết Bay', icon: '🫧', desc: 'Bắt bong bóng mang đáp án đúng', seconds: 12 },
  { id: 'match', name: 'Kéo Thả Nối Ý', icon: '🧲', desc: 'Nối đúng ý với đáp án tương ứng', seconds: 20 },
  { id: 'crossword', name: 'Ô Chữ Khóa Bí Mật', icon: '🔐', desc: 'Đúng mở một chữ của từ khóa', seconds: 25 },
  { id: 'flashcards', name: 'Thẻ Lật Học Nhóm', icon: '🃏', desc: 'Lật thẻ, trả lời và tự đánh giá mức thuộc', seconds: 0, manual: true },
  { id: 'treasure', name: 'Săn Kho Báu', icon: '🗺️', desc: 'Đúng thu thập chữ cái giải từ khóa kho báu', seconds: 20 },
  { id: 'abc', name: 'Thể Dục ABC', icon: '🤸', desc: 'Làm động tác A/B/C/D tương ứng đáp án', seconds: 15 },
  { id: 'paper', name: 'Chế Độ Giấy', icon: '🃏', desc: 'Học sinh giơ thẻ giấy A/B/C/D, giáo viên chốt đáp án', seconds: 0, manual: true },
] as const;

function makeJoinCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function normText(s: unknown): string {
  return String(s ?? '')
    .replace(/\$/g, '')
    .replace(/\\,/g, '')
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .toLowerCase();
}

export function stripOptionPrefix(s: string): string {
  return s.replace(/^\s*[A-D][.)]\s*/i, '').trim();
}

export function stripSourcePrefix(s: string): string {
  return String(s ?? '').replace(/^\s*\[[^\]]{3,160}\]\s*/, '').trim();
}

function plainTextLen(s: string): number {
  return String(s ?? '').replace(/\\[a-zA-Z]+/g, 'x').replace(/[$\\{}^_]/g, '').trim().length;
}

function optionLayout(options: string[]): 4 | 2 | 1 {
  const lens = options.map((op) => plainTextLen(stripOptionPrefix(op)));
  const total = lens.reduce((a, b) => a + b, 0);
  if (options.length === 4 && Math.max(...lens) <= 14 && total <= 44) return 4;
  if (options.length >= 2 && Math.max(...lens) <= 30 && total <= 96) return 2;
  return 1;
}

function examDateTime(en = false): string {
  const d = new Date();
  const pad = (v: number) => String(v).padStart(2, '0');
  if (en) return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return `Ngày ${pad(d.getDate())} tháng ${pad(d.getMonth() + 1)} năm ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fmtPoints(n: number): string {
  const v = Math.round(Number(n || 0) * 1000) / 1000;
  return String(v).replace('.', ',');
}

function gradeQuestion(q: Question, answer: unknown): { score: number; pending: boolean; note: string } {
  const points = Number(q.points || 0);
  if (q.qtype === 'essay') return { score: 0, pending: true, note: 'Tự luận chờ giáo viên chấm' };
  if (q.qtype === 'single') {
    const idx = Number(answer);
    if (!Number.isInteger(idx) || idx < 0) return { score: 0, pending: false, note: 'Chưa chọn đáp án' };
    const correct = q.correct.trim();
    const letter = correct.match(/^([A-D])(?:[.)\s:]|$)/i)?.[1]?.toUpperCase();
    const selected = q.options?.[idx] ?? '';
    const ok = letter ? 'ABCD'[idx] === letter : normText(stripOptionPrefix(selected)) === normText(stripOptionPrefix(correct));
    return { score: ok ? points : 0, pending: false, note: ok ? 'Đúng' : 'Sai' };
  }
  if (q.qtype === 'tf') {
    const ans = (answer ?? {}) as Record<string, string>;
    const expected: Record<string, boolean> = {};
    for (const m of q.correct.matchAll(/([a-d])\)\s*(Đúng|Sai)/gi)) expected[m[1].toLowerCase()] = m[2].toLowerCase() === 'đúng';
    if (!Object.keys(expected).length) { const ds = q.correct.split(/[,;]/).map((x) => x.trim()); if (ds.length === 4 && ds.every((x) => x === 'Đ' || x === 'S')) ['a', 'b', 'c', 'd'].forEach((k, i) => { expected[k] = ds[i] === 'Đ'; }); }
    let right = 0;
    for (const k of ['a', 'b', 'c', 'd']) if (ans[k] && (ans[k] === 'Đúng') === expected[k]) right++;
    const scale = [0, 0.1, 0.25, 0.5, 1][right] ?? 0;
    return { score: points * scale, pending: false, note: `${right}/4 ý đúng` };
  }
  const got = normText(answer);
  const want = normText(q.correct);
  const parseNum = (v: string) => { const f = v.match(/^(-?\d+)\/(-?\d+)$/); return f && Number(f[2]) !== 0 ? Number(f[1]) / Number(f[2]) : Number(v.replace(/%$/, '')) / (v.endsWith('%') ? 100 : 1); };
  const gotNum = parseNum(got);
  const wantNum = parseNum(want);
  const ok = got !== '' && (got === want || (Number.isFinite(gotNum) && Number.isFinite(wantNum) && Math.abs(gotNum - wantNum) < 1e-9));
  return { score: ok ? points : 0, pending: false, note: ok ? 'Đúng' : 'Sai' };
}

function downloadText(filename: string, text: string, type = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  downloadText(filename, `\uFEFF${csv}`, 'text/csv;charset=utf-8');
}

function downloadBlob(filename: string, blob: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Thu hồi URL chậm một chút để trình duyệt điện thoại kịp bắt đầu tải file.
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

function latexToText(input: string): string {
  let s = String(input ?? '');
  s = s.replace(/\$\$([\s\S]*?)\$\$/g, '$1').replace(/\$([^$]*)\$/g, '$1').replace(/\\\(([\s\S]*?)\\\)/g, '$1').replace(/\\\[([\s\S]*?)\\\]/g, '$1');
  s = s.replace(/\\dfrac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)').replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)');
  s = s.replace(/\\sqrt\{([^{}]+)\}/g, '√($1)').replace(/\\sqrt\s*([0-9a-zA-Z])/g, '√$1');
  const symbols: Record<string, string> = { '\\pi': 'π', '\\infty': '∞', '\\alpha': 'α', '\\beta': 'β', '\\gamma': 'γ', '\\Delta': 'Δ', '\\delta': 'δ', '\\theta': 'θ', '\\lambda': 'λ', '\\mu': 'μ', '\\sigma': 'σ', '\\phi': 'φ', '\\omega': 'ω', '\\le': '≤', '\\ge': '≥', '\\ne': '≠', '\\neq': '≠', '\\approx': '≈', '\\times': '×', '\\cdot': '·', '\\pm': '±', '\\in': '∈', '\\notin': '∉', '\\subset': '⊂', '\\cup': '∪', '\\cap': '∩', '\\rightarrow': '→', '\\Rightarrow': '⇒', '\\Leftrightarrow': '⇔', '\\angle': '∠', '\\perp': '⊥', '\\parallel': '∥', '\\triangle': '△', '\\emptyset': '∅', '\\mathbb{R}': 'ℝ', '\\mathbb{Z}': 'ℤ', '\\mathbb{N}': 'ℕ', '\\mathbb{Q}': 'ℚ' };
  for (const [k, v] of Object.entries(symbols)) s = s.split(k).join(v);
  s = s.replace(/\\text\{([^{}]*)\}/g, '$1').replace(/\\mathrm\{([^{}]*)\}/g, '$1').replace(/\\left|\\right/g, '').replace(/\\,/g, ' ').replace(/\\;/g, ' ').replace(/\\ /g, ' ');
  s = s.replace(/\^\{([^{}]+)\}/g, '^$1').replace(/_\{([^{}]+)\}/g, '_$1').replace(/\\[a-zA-Z]+/g, '');
  return s.replace(/\s+/g, ' ').trim();
}

const MATH_SYMBOLS: Record<string, string> = {
  pi: 'π', infty: '∞', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', theta: 'θ', lambda: 'λ', mu: 'μ', sigma: 'σ', phi: 'φ', varphi: 'φ', omega: 'ω', Omega: 'Ω', epsilon: 'ε', varepsilon: 'ε', rho: 'ρ', tau: 'τ', xi: 'ξ', eta: 'η', kappa: 'κ', nu: 'ν', psi: 'ψ', chi: 'χ', zeta: 'ζ',
  le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', times: '×', cdot: '·', pm: '±', mp: '∓', div: '÷', in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆', supset: '⊃', cup: '∪', cap: '∩', setminus: '∖', emptyset: '∅', varnothing: '∅',
  rightarrow: '→', to: '→', leftarrow: '←', Rightarrow: '⇒', Leftarrow: '⇐', Leftrightarrow: '⇔', iff: '⇔', implies: '⇒', mapsto: '↦', angle: '∠', perp: '⊥', parallel: '∥', triangle: '△', sim: '∼', simeq: '≃', cong: '≅', equiv: '≡', propto: '∝', forall: '∀', exists: '∃', neg: '¬', land: '∧', lor: '∨', mid: '∣', nmid: '∤', prime: '′', circ: '∘', bullet: '•', cdots: '⋯', ldots: '…', dots: '…', vdots: '⋮', ddots: '⋱', degree: '°', circled: '°', ell: 'ℓ', ast: '∗', lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉', langle: '⟨', rangle: '⟩', nabla: '∇', partial: '∂', nexists: '∄', gtrsim: '≳', lesssim: '≲', nless: '≮', ngtr: '≯', nearrow: '↗', searrow: '↘', nwarrow: '↖', swarrow: '↙', frown: '⌢', longrightarrow: '⟶', longleftarrow: '⟵', longleftrightarrow: '⟷', hookrightarrow: '↪', uparrow: '↑', downarrow: '↓', hbar: 'ħ', leftrightarrow: '↔', updownarrow: '↕', Updownarrow: '⇕', supseteq: '⊇', nsubseteq: '⊈', nsubset: '⊄', nsupset: '⊅', varsubsetneq: '⊊', varsupsetneq: '⊋', subsetneq: '⊊', supsetneq: '⊋',
};
const MATH_FUNCS = new Set(['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'ln', 'log', 'exp', 'lim', 'min', 'max', 'sup', 'inf', 'det', 'gcd', 'lcm', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'mod', 'lg']);

function mRun(text: string, upright = false): string {
  if (!text) return '';
  return `<m:r>${upright ? '<m:rPr><m:sty m:val="p"/></m:rPr>' : ''}<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr><m:t xml:space="preserve">${xmlEscape(text)}</m:t></m:r>`;
}

function latexToOmml(input: string): string {
  const s = String(input ?? '');
  let i = 0;
  const peek = () => s[i] ?? '';
  function readGroup(): string {
    if (peek() !== '{') return parsePrimary();
    i++;
    let out = '';
    while (i < s.length && peek() !== '}') out += parseTerm();
    if (peek() === '}') i++;
    return out;
  }
  function readBracket(): string {
    if (peek() !== '[') return '';
    i++;
    let out = '';
    while (i < s.length && peek() !== ']') out += parseTerm();
    if (peek() === ']') i++;
    return out;
  }
  function readArg(): string {
    if (peek() === '{') return readGroup();
    const ch = peek();
    if (/[0-9a-zA-Z]/.test(ch)) { i++; return mRun(ch); }
    return parsePrimary();
  }
  function skipLimits(): void {
    if (s.startsWith('\\limits', i)) i += 7;
    else if (s.startsWith('\\nolimits', i)) i += 9;
  }
  function parsePrimary(): string {
    const ch = peek();
    if (!ch) return '';
    if (ch === '{') return readGroup();
    if (ch === '\\') {
      i++;
      const m = /^[a-zA-Z]+/.exec(s.slice(i));
      if (!m) { const c = s[i] ?? ''; i++; return mRun(c === ',' || c === ';' || c === ' ' ? ' ' : c); }
      const cmd = m[0];
      i += cmd.length;
      if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') { const num = readArg(); const den = readArg(); return `<m:f><m:fPr><m:type m:val="bar"/></m:fPr><m:num>${num}</m:num><m:den>${den}</m:den></m:f>`; }
      if (cmd === 'sqrt') { const deg = readBracket(); const e = readArg(); return `<m:rad><m:radPr>${deg ? '' : '<m:degHide m:val="1"/>'}</m:radPr><m:deg>${deg}</m:deg><m:e>${e}</m:e></m:rad>`; }
      if (cmd === 'sum' || cmd === 'prod' || cmd === 'int' || cmd === 'iint' || cmd === 'oint') {
        const chr = cmd === 'sum' ? '∑' : cmd === 'prod' ? '∏' : cmd === 'oint' ? '∮' : cmd === 'iint' ? '∬' : '∫';
        let sub = ''; let sup = '';
        skipLimits();
        for (let k = 0; k < 2; k++) { if (peek() === '_') { i++; sub = readGroup(); } else if (peek() === '^') { i++; sup = readGroup(); } }
        const e = i < s.length && peek() !== '}' ? parseTerm() : '';
        return `<m:nary><m:naryPr><m:chr m:val="${chr}"/><m:limLoc m:val="${cmd === 'sum' || cmd === 'prod' ? 'undOvr' : 'subSup'}"/><m:grow m:val="1"/></m:naryPr><m:sub>${sub}</m:sub><m:sup>${sup}</m:sup><m:e>${e}</m:e></m:nary>`;
      }
      if (cmd === 'left') {
        const readDelim = (): string => {
          if (peek() === '\\') {
            const rest = s.slice(i + 1);
            const mm = /^[a-zA-Z]+/.exec(rest);
            if (mm) { i += 1 + mm[0].length; return mm[0] === 'langle' ? '⟨' : mm[0] === 'rangle' ? '⟩' : mm[0] === 'lfloor' ? '⌊' : mm[0] === 'rfloor' ? '⌋' : mm[0] === 'lceil' ? '⌈' : mm[0] === 'rceil' ? '⌉' : ''; }
            const c = s[i + 1] ?? ''; i += 2; return c === '{' ? '{' : c === '}' ? '}' : c === '|' ? '‖' : c === '.' ? '' : c;
          }
          const c = peek(); i++;
          return c === '.' ? '' : c;
        };
        const beg = readDelim();
        let inner = '';
        while (i < s.length && !s.startsWith('\\right', i)) inner += parseTerm();
        if (s.startsWith('\\right', i)) i += 6;
        const end = readDelim();
        return `<m:d><m:dPr>${beg ? `<m:begChr m:val="${beg}"/>` : '<m:begChr m:val=""/>' }${end ? `<m:endChr m:val="${end}"/>` : '<m:endChr m:val=""/>'}</m:dPr><m:e>${inner}</m:e></m:d>`;
      }
      if (cmd === 'begin') {
        const env = readGroup().replace(/<[^>]+>/g, '');
        const endMark = `\\end{${env}}`;
        const start = i;
        const endIdx = s.indexOf(endMark, i);
        const raw = endIdx >= 0 ? s.slice(start, endIdx) : s.slice(start);
        i = endIdx >= 0 ? endIdx + endMark.length : s.length;
        let bodyRaw = raw;
        if (env === 'array') bodyRaw = bodyRaw.replace(/^\s*\{[^{}]*\}/, '');
        const rows = bodyRaw.split(/\\\\/).map((r) => r.replace(/\\hline/g, '').trim()).filter(Boolean);
        if (env === 'aligned' || env === 'align' || env === 'gathered' || env === 'eqnarray') {
          const eqRows = rows.map((r) => `<m:e>${latexToOmmlInner(r.replace(/&/g, ''))}</m:e>`).join('');
          return `<m:eqArr>${eqRows}</m:eqArr>`;
        }
        if (env === 'cases') {
          const eqRows = rows.map((r) => `<m:e>${latexToOmmlInner(r)}</m:e>`).join('');
          return `<m:d><m:dPr><m:begChr m:val="{"/><m:endChr m:val=""/></m:dPr><m:e><m:eqArr>${eqRows}</m:eqArr></m:e></m:d>`;
        }
        const mRows = rows.map((r) => `<m:mr>${r.split('&').map((c) => `<m:e>${latexToOmmlInner(c.trim())}</m:e>`).join('')}</m:mr>`).join('');
        const matrix = `<m:m>${mRows}</m:m>`;
        if (env === 'pmatrix') return `<m:d><m:dPr><m:begChr m:val="("/><m:endChr m:val=")"/></m:dPr><m:e>${matrix}</m:e></m:d>`;
        if (env === 'bmatrix') return `<m:d><m:dPr><m:begChr m:val="["/><m:endChr m:val="]"/></m:dPr><m:e>${matrix}</m:e></m:d>`;
        if (env === 'vmatrix') return `<m:d><m:dPr><m:begChr m:val="|"/><m:endChr m:val="|"/></m:dPr><m:e>${matrix}</m:e></m:d>`;
        return matrix;
      }
      if (cmd === 'text' || cmd === 'mathrm' || cmd === 'textbf' || cmd === 'textit' || cmd === 'operatorname') {
        const start = i;
        if (peek() === '{') { let depth = 0; let j = i; while (j < s.length) { if (s[j] === '{') depth++; if (s[j] === '}') { depth--; if (!depth) break; } j++; } const raw = s.slice(start + 1, j); i = j + 1; return mRun(raw, true); }
        return '';
      }
      if (cmd === 'mathbb') { const g = readGroup().replace(/<[^>]+>/g, ''); const map: Record<string, string> = { A: '𝔸', B: '𝔹', C: 'ℂ', D: '𝔻', E: '𝔼', F: '𝔽', G: '𝔾', H: 'ℍ', I: '𝕀', J: '𝕁', K: '𝕂', L: '𝕃', M: '𝕄', N: 'ℕ', O: '𝕆', P: 'ℙ', Q: 'ℚ', R: 'ℝ', S: '𝕊', T: '𝕋', U: '𝕌', V: '𝕍', W: '𝕎', X: '𝕏', Y: '𝕐', Z: 'ℤ' }; return mRun([...g].map((c) => map[c] ?? c).join(''), true); }
      if (cmd === 'mathcal' || cmd === 'mathscr') { const g = readGroup().replace(/<[^>]+>/g, ''); const map: Record<string, string> = { A: '𝒜', B: 'ℬ', C: '𝒞', D: '𝒟', E: 'ℰ', F: 'ℱ', G: '𝒢', H: 'ℋ', I: 'ℐ', J: '𝒥', K: '𝒦', L: 'ℒ', M: 'ℳ', N: '𝒩', O: '𝒪', P: '𝒫', Q: '𝒬', R: 'ℛ', S: '𝒮', T: '𝒯', U: '𝒰', V: '𝒱', W: '𝒲', X: '𝒳', Y: '𝒴', Z: '𝒵' }; return mRun([...g].map((c) => map[c] ?? c).join(''), true); }
      if (cmd === 'hline') return '';
      if (cmd === 'overline' || cmd === 'bar') return `<m:bar><m:barPr><m:pos m:val="top"/></m:barPr><m:e>${readGroup()}</m:e></m:bar>`;
      if (cmd === 'underline') return `<m:bar><m:barPr><m:pos m:val="bot"/></m:barPr><m:e>${readGroup()}</m:e></m:bar>`;
      if (cmd === 'hat' || cmd === 'widehat' || cmd === 'tilde' || cmd === 'widetilde' || cmd === 'dot' || cmd === 'vec' || cmd === 'overrightarrow' || cmd === 'overleftarrow' || cmd === 'overleftrightarrow') {
        const grp = readGroup();
        const plain = grp.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
        const arrow = (chr: string) => `<m:groupChr><m:groupChrPr><m:chr m:val="${chr}"/><m:pos m:val="top"/><m:vertJc m:val="bot"/></m:groupChrPr><m:e>${grp}</m:e></m:groupChr>`;
        if (cmd === 'overrightarrow') return arrow('→');
        if (cmd === 'overleftarrow') return arrow('←');
        if (cmd === 'overleftrightarrow') return arrow('↔');
        if (cmd === 'vec') return plain.length === 1 ? mRun(plain + '\u{20D7}') : arrow('→');
        const comb = cmd === 'dot' ? '\u{0307}' : (cmd === 'tilde' || cmd === 'widetilde') ? '\u{0303}' : '\u{0302}';
        if (plain && plain.length <= 4) return mRun([...plain].map((c) => c + comb).join(''));
        return `<m:acc><m:accPr><m:chr m:val="${comb}"/></m:accPr><m:e>${grp}</m:e></m:acc>`;
      }
      if (cmd === 'binom' || cmd === 'dbinom' || cmd === 'tbinom') { const num = readArg(); const den = readArg(); return `<m:d><m:dPr><m:begChr m:val="("/><m:endChr m:val=")"/></m:dPr><m:e><m:f><m:fPr><m:type m:val="noBar"/></m:fPr><m:num>${num}</m:num><m:den>${den}</m:den></m:f></m:e></m:d>`; }
      if (cmd === 'overset') { const lim = readArg(); const e = readArg(); return `<m:limUpp><m:e>${e}</m:e><m:lim>${lim}</m:lim></m:limUpp>`; }
      if (cmd === 'underset') { const lim = readArg(); const e = readArg(); return `<m:limLow><m:e>${e}</m:e><m:lim>${lim}</m:lim></m:limLow>`; }
      if (cmd === 'overbrace') return `<m:groupChr><m:groupChrPr><m:chr m:val="\u{23DE}"/><m:pos m:val="top"/></m:groupChrPr><m:e>${readGroup()}</m:e></m:groupChr>`;
      if (cmd === 'underbrace') return `<m:groupChr><m:groupChrPr><m:chr m:val="\u{23DF}"/><m:pos m:val="bot"/></m:groupChrPr><m:e>${readGroup()}</m:e></m:groupChr>`;
      if (cmd === 'pmod') return `${mRun(' (mod ', true)}${readArg()}${mRun(')', true)}`;
      if (cmd === 'not') {
        const nx = peek();
        if (nx === '=') { i++; return mRun('≠'); }
        if (nx === '<') { i++; return mRun('≮'); }
        if (nx === '>') { i++; return mRun('≯'); }
        if (s.startsWith('\\in', i) && !/[a-zA-Z]/.test(s[i + 3] ?? '')) { i += 3; return mRun('∉'); }
        if (s.startsWith('\\subset', i)) { i += 7; return mRun('⊄'); }
        if (s.startsWith('\\equiv', i)) { i += 6; return mRun('≢'); }
        if (/[0-9a-zA-Z]/.test(nx)) { i++; return mRun(nx + '\u{0338}'); }
        return parsePrimary();
      }
      if (cmd === 'big' || cmd === 'Big' || cmd === 'bigg' || cmd === 'Bigg' || cmd === 'bigl' || cmd === 'bigr' || cmd === 'Bigl' || cmd === 'Bigr' || cmd === 'biggl' || cmd === 'biggr' || cmd === 'Biggl' || cmd === 'Biggr' || cmd === 'middle') return parsePrimary();
      if (cmd === 'limits' || cmd === 'nolimits') return mRun('\u{200B}');
      if (cmd === 'displaystyle' || cmd === 'textstyle' || cmd === 'scriptstyle' || cmd === 'scriptscriptstyle') return parseTerm();
      if (cmd === 'lim') { let sub = ''; skipLimits(); if (peek() === '_') { i++; sub = readGroup(); } return sub ? `<m:limLow><m:e>${mRun('lim', true)}</m:e><m:lim>${sub}</m:lim></m:limLow>` : mRun('lim', true); }
      if (MATH_FUNCS.has(cmd)) return mRun(cmd, true);
      if (MATH_SYMBOLS[cmd]) return mRun(MATH_SYMBOLS[cmd]);
      if (cmd === 'quad' || cmd === 'qquad') return mRun('  ');
      if (peek() === '{') return readGroup();
      const known = [...Object.keys(MATH_SYMBOLS), ...MATH_FUNCS].filter((k) => cmd.length > k.length && cmd.startsWith(k)).sort((a, b) => b.length - a.length)[0];
      if (known) { const head = MATH_SYMBOLS[known] ? mRun(MATH_SYMBOLS[known]) : mRun(known, true); return head + [...cmd.slice(known.length)].map((c) => mRun(c)).join(''); }
      return mRun(cmd);
    }
    if (ch === '^' || ch === '_' || ch === '}') return '';
    i++;
    if (/[0-9]/.test(ch)) {
      let num = ch;
      while (/[0-9.,]/.test(peek())) { num += s[i]; i++; }
      return mRun(num);
    }
    return mRun(ch);
  }
  function parseTerm(): string {
    let base = parsePrimary();
    if (!base) { if (i < s.length && peek() !== '}') i++; return ''; }
    let sub = ''; let sup = '';
    for (let k = 0; k < 2; k++) {
      if (peek() === '^') { i++; sup = readGroup(); }
      else if (peek() === '_') { i++; sub = readGroup(); }
    }
    if (sub && sup) return `<m:sSubSup><m:e>${base}</m:e><m:sub>${sub}</m:sub><m:sup>${sup}</m:sup></m:sSubSup>`;
    if (sup) return `<m:sSup><m:e>${base}</m:e><m:sup>${sup}</m:sup></m:sSup>`;
    if (sub) return `<m:sSub><m:e>${base}</m:e><m:sub>${sub}</m:sub></m:sSub>`;
    return base;
  }
  let out = '';
  while (i < s.length) { if (peek() === '}') { i++; continue; } out += parseTerm(); }
  return out;
}

function latexToOmmlInner(s: string): string {
  return latexToOmml(s);
}

function xmlEscape(s: string): string {
  // Bỏ ký tự điều khiển không hợp lệ trong XML 1.0 (Word sẽ báo file lỗi nếu còn sót).
  return String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const b of bytes) crc = CRC_TABLE[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function zipStore(files: { name: string; data: Uint8Array }[], mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'): Blob {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const u16 = (v: number) => new Uint8Array([v & 255, (v >>> 8) & 255]);
  const u32 = (v: number) => new Uint8Array([v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]);
  const join = (parts: Uint8Array[]) => { const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
  for (const f of files) {
    const name = enc.encode(f.name);
    const crc = crc32(f.data);
    const local = join([u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0), u32(crc), u32(f.data.length), u32(f.data.length), u16(name.length), u16(0), name, f.data]);
    chunks.push(local);
    central.push(join([u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0), u32(crc), u32(f.data.length), u32(f.data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), name]));
    offset += local.length;
  }
  const centralBytes = join(central);
  const end = join([u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(centralBytes.length), u32(offset), u16(0)]);
  return new Blob([join([...chunks, centralBytes, end]) as BlobPart], { type: mime });
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

class Dinic {
  graph: { to: number; rev: number; cap: number }[][];
  level: number[] = [];
  it: number[] = [];
  constructor(n: number) {
    this.graph = Array.from({ length: n }, () => []);
  }
  addEdge(fr: number, to: number, cap: number) {
    const fwd = { to, rev: this.graph[to].length, cap };
    const rev = { to: fr, rev: this.graph[fr].length, cap: 0 };
    this.graph[fr].push(fwd);
    this.graph[to].push(rev);
  }
  bfs(s: number, t: number): boolean {
    this.level = Array(this.graph.length).fill(-1);
    const q = [s];
    this.level[s] = 0;
    while (q.length) {
      const v = q.shift()!;
      for (const e of this.graph[v]) {
        if (e.cap > 0 && this.level[e.to] < 0) {
          this.level[e.to] = this.level[v] + 1;
          q.push(e.to);
        }
      }
    }
    return this.level[t] >= 0;
  }
  dfs(v: number, t: number, f: number): number {
    if (v === t) return f;
    for (let i = this.it[v]; i < this.graph[v].length; i++) {
      this.it[v] = i;
      const e = this.graph[v][i];
      if (e.cap > 0 && this.level[v] < this.level[e.to]) {
        const d = this.dfs(e.to, t, Math.min(f, e.cap));
        if (d > 0) {
          e.cap -= d;
          this.graph[e.to][e.rev].cap += d;
          return d;
        }
      }
    }
    return 0;
  }
  maxflow(s: number, t: number): number {
    let flow = 0;
    while (this.bfs(s, t)) {
      this.it = Array(this.graph.length).fill(0);
      let f: number;
      while ((f = this.dfs(s, t, Number.MAX_SAFE_INTEGER)) > 0) flow += f;
    }
    return flow;
  }
}

function distributeByWeights(total: number, weights: number[]): number[] {
  const n = weights.length;
  if (n === 0 || total <= 0) return weights.map(() => 0);
  const sum = weights.reduce((a, b) => a + Math.max(0, b), 0);
  const w = sum > 0 ? weights.map((x) => Math.max(0, x)) : weights.map(() => 1);
  const s = w.reduce((a, b) => a + b, 0);
  const raw = w.map((x) => (total * x) / s);
  const out = raw.map((x) => Math.floor(x));
  let left = total - out.reduce((a, b) => a + b, 0);
  const order = raw.map((x, i) => ({ i, frac: x - Math.floor(x) })).sort((a, b) => b.frac - a.frac);
  for (const o of order) { if (left <= 0) break; out[o.i] += 1; left -= 1; }
  return out;
}

function gcdNum(a: number, b: number): number { return b === 0 ? a : gcdNum(b, a % b); }
function lcmNum(a: number, b: number): number { return (a / gcdNum(a, b)) * b; }

function solveTargetCells(partNeed: Record<QType, number>, partPoints: Record<QType, number>, capacity?: Record<Level, Record<QType, number>>): Record<Level, Record<QType, number>> | null {
  const qs = QTYPES.filter((q) => partNeed[q] > 0);
  const out = {} as Record<Level, Record<QType, number>>;
  for (const l of LEVELS) { out[l] = {} as Record<QType, number>; for (const q of QTYPES) out[l][q] = 0; }
  if (!qs.length) return out;
  const capOf = (l: Level, q: QType) => (capacity ? capacity[l][q] : 999);
  for (const q of qs) { if (LEVELS.reduce((s, l) => s + capOf(l, q), 0) < partNeed[q]) return null; }
  const L = qs.reduce((a, q) => lcmNum(a, partNeed[q]), 1);
  const perQ = {} as Record<QType, number>;
  for (const q of QTYPES) perQ[q] = partNeed[q] > 0 ? Math.round(partPoints[q] * 100) * (L / partNeed[q]) : 0;
  const totalU = qs.reduce((s, q) => s + perQ[q] * partNeed[q], 0);
  const targetNB = totalU * 0.4;
  const targetTH = totalU * 0.3;
  const targetVD = totalU * 0.175;
  const targetVDC = totalU * 0.125;
  const idealGroup: Record<QType, [number, number, number]> = {
    single: [0.75, 0.25, 0],
    tf: [0, 0.5, 0.5],
    short: [0.5, 0.25, 0.25],
    essay: [0.25, 0.25, 0.5],
  };
  type Assign = { pref: number; picks: Record<string, [number, number, number]> };
  let dp = new Map<string, Assign>();
  dp.set('0|0', { pref: 0, picks: {} });
  for (const q of qs) {
    const n = partNeed[q];
    const next = new Map<string, Assign>();
    for (const [key, cur] of dp) {
      const [nbU, thU] = key.split('|').map(Number);
      for (let a = 0; a <= Math.min(n, capOf('NB', q)); a++) {
        for (let b = 0; b <= Math.min(n - a, capOf('TH', q)); b++) {
          const c = n - a - b;
          if (c > capOf('VD', q) + capOf('VDC', q)) continue;
          const ideal = idealGroup[q];
          const pref = cur.pref + Math.abs(a - ideal[0] * n) + Math.abs(b - ideal[1] * n) + Math.abs(c - ideal[2] * n);
          const nk = `${nbU + a * perQ[q]}|${thU + b * perQ[q]}`;
          const exist = next.get(nk);
          if (!exist || pref < exist.pref) next.set(nk, { pref, picks: { ...cur.picks, [q]: [a, b, c] } });
        }
      }
    }
    dp = next;
    if (!dp.size) return null;
  }
  let best: { err: number; pref: number; picks: Record<string, [number, number, number]> } | null = null;
  for (const [key, cur] of dp) {
    const [nbU, thU] = key.split('|').map(Number);
    const err = (nbU - targetNB) ** 2 + (thU - targetTH) ** 2 + (totalU - nbU - thU - totalU * 0.3) ** 2;
    if (!best || err < best.err || (err === best.err && cur.pref < best.pref)) best = { err, pref: cur.pref, picks: cur.picks };
  }
  if (!best) return null;
  const idealVDShare: Record<QType, number> = { single: 1, tf: 0.5, short: 1, essay: 0.5 };
  type Split = { pref: number; picks: Record<string, number> };
  let dp2 = new Map<number, Split>();
  dp2.set(0, { pref: 0, picks: {} });
  for (const q of qs) {
    const c = best.picks[q][2];
    const next = new Map<number, Split>();
    for (const [vdU, cur] of dp2) {
      for (let d = 0; d <= c; d++) {
        if (d > capOf('VD', q) || c - d > capOf('VDC', q)) continue;
        const pref = cur.pref + Math.abs(d - idealVDShare[q] * c);
        const nk = vdU + d * perQ[q];
        const exist = next.get(nk);
        if (!exist || pref < exist.pref) next.set(nk, { pref, picks: { ...cur.picks, [q]: d } });
      }
    }
    dp2 = next;
    if (!dp2.size) return null;
  }
  const groupU = qs.reduce((s, q) => s + best!.picks[q][2] * perQ[q], 0);
  let bestSplit: { err: number; pref: number; picks: Record<string, number> } | null = null;
  for (const [vdU, cur] of dp2) {
    const err = (vdU - targetVD) ** 2 + (groupU - vdU - targetVDC) ** 2;
    if (!bestSplit || err < bestSplit.err || (err === bestSplit.err && cur.pref < bestSplit.pref)) bestSplit = { err, pref: cur.pref, picks: cur.picks };
  }
  if (!bestSplit) return null;
  for (const q of qs) {
    const [a, b, c] = best.picks[q];
    const d = bestSplit.picks[q];
    out.NB[q] = a; out.TH[q] = b; out.VD[q] = d; out.VDC[q] = c - d;
  }
  return out;
}

function solveCellsForLevels(levelNeed: Record<Level, number>, partNeed: Record<QType, number>, partPoints: Record<QType, number>, capacity: Record<Level, Record<QType, number>>): Record<Level, Record<QType, number>> | null {
  const start = buildCellCounts(levelNeed, partNeed, capacity);
  if (!start) return null;
  const cells = {} as Record<Level, Record<QType, number>>;
  for (const l of LEVELS) { cells[l] = {} as Record<QType, number>; for (const q of QTYPES) cells[l][q] = start[l][q]; }
  const perQ = {} as Record<QType, number>;
  for (const q of QTYPES) perQ[q] = partNeed[q] > 0 ? partPoints[q] / partNeed[q] : 0;
  const totalPts = QTYPES.reduce((s, q) => s + (partNeed[q] > 0 ? partPoints[q] : 0), 0);
  const ideal: Record<Level, Record<QType, number>> = {
    NB: { single: 0.75, tf: 0, short: 0.5, essay: 0.25 },
    TH: { single: 0.25, tf: 0.5, short: 0.25, essay: 0.25 },
    VD: { single: 0, tf: 0.25, short: 0.25, essay: 0.25 },
    VDC: { single: 0, tf: 0.25, short: 0, essay: 0.25 },
  };
  const score = () => {
    const pts = (ls: Level[]) => QTYPES.reduce((s, q) => s + ls.reduce((a, l) => a + cells[l][q], 0) * perQ[q], 0);
    const err = (pts(['NB']) - totalPts * 0.4) ** 2 + (pts(['TH']) - totalPts * 0.3) ** 2 + (pts(['VD', 'VDC']) - totalPts * 0.3) ** 2 + 0.25 * ((pts(['VD']) - totalPts * 0.175) ** 2 + (pts(['VDC']) - totalPts * 0.125) ** 2);
    let pref = 0;
    for (const l of LEVELS) for (const q of QTYPES) pref += Math.abs(cells[l][q] - ideal[l][q] * partNeed[q]);
    return err * 1000 + pref;
  };
  let cur = score();
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let iter = 0; iter < 40000; iter++) {
    const a = LEVELS[Math.floor(rnd() * 4)];
    const b = LEVELS[Math.floor(rnd() * 4)];
    const q = QTYPES[Math.floor(rnd() * 4)];
    const r = QTYPES[Math.floor(rnd() * 4)];
    if (a === b || q === r) continue;
    if (cells[a][q] <= 0 || cells[b][r] <= 0) continue;
    if (cells[a][r] >= capacity[a][r] || cells[b][q] >= capacity[b][q]) continue;
    cells[a][q]--; cells[b][r]--; cells[a][r]++; cells[b][q]++;
    const ns = score();
    const temp = iter < 20000 ? 0.02 : 0;
    if (ns <= cur || rnd() < temp) { cur = ns; } else { cells[a][q]++; cells[b][r]++; cells[a][r]--; cells[b][q]--; }
  }
  return cells;
}

function autoLevelNeed(partNeed: Record<QType, number>, partPoints: Record<QType, number>): Record<Level, number> {
  const cells = solveTargetCells(partNeed, partPoints);
  if (cells) {
    const out = {} as Record<Level, number>;
    for (const l of LEVELS) out[l] = QTYPES.reduce((s, q) => s + cells[l][q], 0);
    return out;
  }
  const total = QTYPES.reduce((s, q) => s + Math.max(0, partNeed[q]), 0);
  const [nb, th, vd, vdc] = distributeByWeights(total, [40, 30, 18, 12]);
  return { NB: nb, TH: th, VD: vd, VDC: vdc };
}

function standardCells(levelNeed: Record<Level, number>, partNeed: Record<QType, number>, partPoints: Record<QType, number>): Record<Level, Record<QType, number>> | null {
  if (partNeed.single !== 12 || partNeed.tf !== 4 || partNeed.short !== 4 || partNeed.essay !== 4) return null;
  if (partPoints.single !== 3 || partPoints.tf !== 2 || partPoints.short !== 2 || partPoints.essay !== 3) return null;
  if (levelNeed.NB !== 12 || levelNeed.TH !== 7 || levelNeed.VD !== 3 || levelNeed.VDC !== 2) return null;
  return {
    NB: { single: 9, tf: 0, short: 2, essay: 1 },
    TH: { single: 3, tf: 2, short: 1, essay: 1 },
    VD: { single: 0, tf: 1, short: 1, essay: 1 },
    VDC: { single: 0, tf: 1, short: 0, essay: 1 },
  };
}

function buildCellCounts(
  levelNeed: Record<Level, number>,
  partNeed: Record<QType, number>,
  capacity: Record<Level, Record<QType, number>>,
): Record<Level, Record<QType, number>> | null {
  const totalLevel = LEVELS.reduce((s, l) => s + levelNeed[l], 0);
  const totalPart = QTYPES.reduce((s, q) => s + partNeed[q], 0);
  if (totalLevel !== totalPart) return null;
  const SRC = 0;
  const levelNode = (i: number) => 1 + i;
  const partNode = (j: number) => 5 + j;
  const SNK = 9;
  const dinic = new Dinic(10);
  LEVELS.forEach((l, i) => dinic.addEdge(SRC, levelNode(i), levelNeed[l]));
  QTYPES.forEach((q, j) => dinic.addEdge(partNode(j), SNK, partNeed[q]));
  const edgeIndex: Record<string, number> = {};
  LEVELS.forEach((l, i) => {
    QTYPES.forEach((q, j) => {
      edgeIndex[`${l}|${q}`] = dinic.graph[levelNode(i)].length;
      dinic.addEdge(levelNode(i), partNode(j), capacity[l][q]);
    });
  });
  const flow = dinic.maxflow(SRC, SNK);
  if (flow !== totalLevel) return null;
  const out = {} as Record<Level, Record<QType, number>>;
  LEVELS.forEach((l, i) => {
    out[l] = {} as Record<QType, number>;
    QTYPES.forEach((q) => {
      const e = dinic.graph[levelNode(i)][edgeIndex[`${l}|${q}`]];
      out[l][q] = capacity[l][q] - e.cap;
    });
  });
  return out;
}

function AppClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const pad = (v: number) => String(v).padStart(2, '0');
  const weekdays = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  return <p className="app-clock">🕒 {weekdays[now.getDay()]}, ngày {pad(now.getDate())} tháng {pad(now.getMonth() + 1)} năm {now.getFullYear()} · {pad(now.getHours())}:{pad(now.getMinutes())}:{pad(now.getSeconds())}</p>;
}

export default function App() {
  const [tab, setTab] = useState<Tab>(() => (localStorage.getItem('toan-thpt-tab') as Tab) || 'overview');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [overview, setOverview] = useState<{ total: number; theory: number; byGrade: Record<string, number>; byLevel: Record<string, number>; byType: Record<string, number> } | null>(null);

  const [schoolLevel, setSchoolLevel] = useState<string>(() => localStorage.getItem('toan-thpt-level') || 'high');
  useEffect(() => { localStorage.setItem('toan-thpt-tab', tab); }, [tab]);
  useEffect(() => { localStorage.setItem('toan-thpt-level', schoolLevel); }, [schoolLevel]);
  const levelGrades = (SCHOOL_LEVELS.find((l) => l.key === schoolLevel) ?? SCHOOL_LEVELS[2]).grades as unknown as number[];
  const [grade, setGrade] = useState(12);
  const [chapter, setChapter] = useState('');
  const [dang, setDang] = useState('');
  const [bankLesson, setBankLesson] = useState('');
  const [level, setLevel] = useState('');
  const [qtype, setQtype] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [bankTotal, setBankTotal] = useState(0);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [showAnswers, setShowAnswers] = useState(false);
  const pageSize = 20;

  const [theoryGrade, setTheoryGrade] = useState(12);
  const [theory, setTheory] = useState<TheoryNote[]>([]);

  const [englishGrade, setEnglishGrade] = useState<'all' | number>('all');
  const [englishLevel, setEnglishLevel] = useState('');
  const [englishLesson, setEnglishLesson] = useState('');
  const [englishDang, setEnglishDang] = useState('');
  const [englishSearch, setEnglishSearch] = useState('');
  const [englishOnlyInteresting, setEnglishOnlyInteresting] = useState(false);
  const [englishShowAllSolutions, setEnglishShowAllSolutions] = useState(false);
  const [englishOpenId, setEnglishOpenId] = useState<number | null>(null);
  const [englishQuestions, setEnglishQuestions] = useState<EnglishQuestion[]>([]);
  const [englishTotal, setEnglishTotal] = useState(0);
  const [englishTotalAll, setEnglishTotalAll] = useState(0);
  const [englishPage, setEnglishPage] = useState(0);
  const [englishDangOptions, setEnglishDangOptions] = useState<string[]>([]);
  const [englishMode, setEnglishMode] = useState<'problems' | 'vocab'>('problems');
  const [vocabRows, setVocabRows] = useState<EnglishVocabulary[]>([]);
  const [vocabTotal, setVocabTotal] = useState(0);
  const [vocabPage, setVocabPage] = useState(0);
  const [mastered, setMastered] = useState<Set<string>>(() => { try { return new Set(JSON.parse(localStorage.getItem('english-vocab-mastered') ?? '[]') as string[]); } catch { return new Set(); } });

  const [mGrade, setMGrade] = useState(12);
  const [examLang, setExamLang] = useState<'vi' | 'en'>('vi');
  const en = examLang === 'en';
  const partLabelOf = (qt: QType) => (en ? QTYPE_LABEL_EN[qt] : QTYPE_LABEL[qt]);
  const [scopeMode, setScopeMode] = useState<'all' | 'chapter' | 'lesson'>('lesson');
  const [lessonSearch, setLessonSearch] = useState('');
  const [mChapter, setMChapter] = useState('');
  const [mLesson, setMLesson] = useState('');
  const [selectedChapters, setSelectedChapters] = useState<string[]>([]);
  const [selectedLessons, setSelectedLessons] = useState<string[]>([]);
  const [excludedLessons, setExcludedLessons] = useState<string[]>([]);
  const [dangByLesson, setDangByLesson] = useState<Record<string, { name: string; count: number }[]>>({});
  const [selectedDangs, setSelectedDangs] = useState<Record<string, string[]>>({});
  const [dangOpen, setDangOpen] = useState<string>('');
  const [scopePercents, setScopePercents] = useState<Record<string, number>>({});
  const [importMsg, setImportMsg] = useState('');
  const [importGrade, setImportGrade] = useState(10);
  const [scopeChapters, setScopeChapters] = useState<{ name: string; count: number }[]>([]);
  const [scopeLessons, setScopeLessons] = useState<{ name: string; base: string; count: number }[]>([]);
  const [numCodes, setNumCodes] = useState(4);
  const [levelNeed, setLevelNeed] = useState<Record<Level, number>>({ NB: 12, TH: 7, VD: 3, VDC: 2 });
  const [manualLevels, setManualLevels] = useState(false);
  const [semester, setSemester] = useState<'all' | 'hk1' | 'hk2'>('all');
  const [partNeed, setPartNeed] = useState<Record<QType, number>>({ single: 12, tf: 4, short: 4, essay: 4 });
  const [partPoints, setPartPoints] = useState<Record<QType, number>>({ single: 3, tf: 2, short: 2, essay: 3 });
  const [lessonPeriods, setLessonPeriods] = useState<Record<string, number>>({});
  const [generated, setGenerated] = useState<GeneratedCode[]>([]);
  const [matrixMsg, setMatrixMsg] = useState('');
  const [session, setSession] = useState<AuthSession | null>(() => getSession());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authRole, setAuthRole] = useState<'student' | 'teacher'>('student');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [referralInput, setReferralInput] = useState('');
  const [referralFromLink, setReferralFromLink] = useState(false);
  const [referralMsg, setReferralMsg] = useState('');
  const [accountMsg, setAccountMsg] = useState('');
  const [examSearch, setExamSearch] = useState('');
  const [referralStats, setReferralStats] = useState<{ total: number; rewarded: number; days_earned: number; items: { email_masked: string; role: string; created_at: string; rewarded: boolean }[] } | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [recoveryToken, setRecoveryToken] = useState('');
  const [forcedPassword, setForcedPassword] = useState('');
  const [forcedPasswordMsg, setForcedPasswordMsg] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [userSearch, setUserSearch] = useState(''); const [grantDays, setGrantDays] = useState<Record<string, string>>({}); const [museLimits, setMuseLimits] = useState<Record<string, string>>({}); const [museTokenAdds, setMuseTokenAdds] = useState<Record<string, string>>({}); const [adminUserMsg, setAdminUserMsg] = useState('');
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([]);
  const [paymentPackage, setPaymentPackage] = useState(30);
  const [museTokenPackage, setMuseTokenPackage] = useState(100000);
  const [paymentMsg, setPaymentMsg] = useState('');
  const [paymentTransactions, setPaymentTransactions] = useState<PaymentTransaction[]>([]);
  const [paymentLastCheck, setPaymentLastCheck] = useState('');
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(null);
  const [paymentBankId, setPaymentBankId] = useState('TPB');
  const [paymentAccountNumber, setPaymentAccountNumber] = useState('');
  const [paymentAccountName, setPaymentAccountName] = useState('');
  const [paymentSettingsMsg, setPaymentSettingsMsg] = useState('');
  const [practiceMode, setPracticeMode] = useState<'vi' | 'en'>('vi');
  const [practiceGrade, setPracticeGrade] = useState('12');
  const [practiceLevel, setPracticeLevel] = useState('');
  const [practiceQs, setPracticeQs] = useState<{ content: string; options: string[]; correctIndex: number; explanation: string; meta?: string }[]>([]);
  const [practiceCount, setPracticeCount] = useState(10);
  const [practiceLesson, setPracticeLesson] = useState('');
  const [practiceSeconds, setPracticeSeconds] = useState(0);
  const [practiceWrongOnly, setPracticeWrongOnly] = useState(false);
  const [newsQuery, setNewsQuery] = useState('');
  const [practiceHistory, setPracticeHistory] = useState<{ date: string; mode: string; grade: string; correct: number; total: number; seconds: number }[]>(() => { try { return JSON.parse(localStorage.getItem('practice-history') || '[]'); } catch { return []; } });
  const [gameModeId, setGameModeId] = useState<string>('tug');
  const [nameList, setNameList] = useState('');
  const [pickedName, setPickedName] = useState('');
  const [classTimer, setClassTimer] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [tugA, setTugA] = useState(0); const [tugB, setTugB] = useState(0); const [tugPull, setTugPull] = useState(0); const [freezeA, setFreezeA] = useState(0); const [freezeB, setFreezeB] = useState(0);
  const [vsPush, setVsPush] = useState(0); const [vsLock, setVsLock] = useState<[boolean, boolean]>([false, false]); const [vsScore, setVsScore] = useState<[number, number]>([0, 0]);
  const [mineRow, setMineRow] = useState(0); const [mineHit, setMineHit] = useState<number[]>([]);
  const [zombiePos, setZombiePos] = useState(0);
  const [turnPos, setTurnPos] = useState<number[]>([0, 0, 0, 0]); const [turnPlayer, setTurnPlayer] = useState(0); const [dice, setDice] = useState(0);
  const [matchSel, setMatchSel] = useState(-1); const [matchDone, setMatchDone] = useState<number[]>([]); const [matchOrder, setMatchOrder] = useState<number[]>([]);
  const [flashFlipped, setFlashFlipped] = useState(false); const [flashKnown, setFlashKnown] = useState(0);
  const [tiltSel, setTiltSel] = useState(0); const [pacedReveal, setPacedReveal] = useState(false);
  const [gameLang, setGameLang] = useState<'vi' | 'en'>('vi');
  const [gameGrade, setGameGrade] = useState(10);
  const [gameLevel, setGameLevel] = useState('');
  const [gameLesson, setGameLesson] = useState('');
  const [gameQs, setGameQs] = useState<{ content: string; options: string[]; correctIndex: number; explanation: string; meta: string }[]>([]);
  const [gameIdx, setGameIdx] = useState(0);
  const [gameScore, setGameScore] = useState(0);
  const [gameStreak, setGameStreak] = useState(0);
  const [gameLives, setGameLives] = useState(3);
  const [gameTimeLeft, setGameTimeLeft] = useState(20);
  const [gamePicked, setGamePicked] = useState<number | null>(null);
  const [gameDone, setGameDone] = useState(false);
  const [gameCorrect, setGameCorrect] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [gameBest, setGameBest] = useState<Record<string, number>>(() => { try { return JSON.parse(localStorage.getItem('game-best') || '{}'); } catch { return {}; } });
  const [practiceAnswers, setPracticeAnswers] = useState<Record<number, number>>({});
  const [practiceChecked, setPracticeChecked] = useState(false);
  const [userFilter, setUserFilter] = useState<'all' | 'student' | 'teacher' | 'trial' | 'full' | 'english' | 'requested' | 'limited' | 'muse'>('all');
  const [examTitle, setExamTitle] = useState('Đề Toán');
  const [duration, setDuration] = useState(45);
  const [classes, setClasses] = useState<ClassRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [createdExam, setCreatedExam] = useState<ExamRecord | null>(null);
  const [createdCodes, setCreatedCodes] = useState<GeneratedCode[]>([]);
  const [createdCodeIdx, setCreatedCodeIdx] = useState(0);
  const [className, setClassName] = useState('');
  const [classGrade, setClassGrade] = useState(12);
  const [studentNames, setStudentNames] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [studentName, setStudentName] = useState('');
  const [takeClassName, setTakeClassName] = useState('');
  const [takeAssignment, setTakeAssignment] = useState<Assignment | null>(null);
  const [takeExam, setTakeExam] = useState<ExamRecord | null>(null);
  const [takeQuestions, setTakeQuestions] = useState<Question[]>([]);
  const [takeCodeIndex, setTakeCodeIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [takeResult, setTakeResult] = useState('');
  const [takeSecondsLeft, setTakeSecondsLeft] = useState<number | null>(null);
  const [takeSubmitted, setTakeSubmitted] = useState(false);
  const [resultAssignmentId, setResultAssignmentId] = useState('');
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [essayScores, setEssayScores] = useState<Record<string, string>>({});
  const [adminForm, setAdminForm] = useState({ id: '', grade: 12, chapter: '', dang: '', level: 'NB', qtype: 'single', content: '', options: '', correct: '', explanation: '', points: 0.25 });
  const [aiOpen, setAiOpen] = useState(false);
  const [aiExpanded, setAiExpanded] = useState(false);
  const [aiGeneratePending, setAiGeneratePending] = useState(false);
  const [aiPendingLessons, setAiPendingLessons] = useState<{ grade: number; titles: string[] } | null>(null);
  const [aiInput, setAiInput] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiStatus, setAiStatus] = useState('Đang kiểm tra AI…');
  const [aiModels, setAiModels] = useState<{ id: string; label: string; provider: string }[]>([]);
  const [aiMuseUsage, setAiMuseUsage] = useState<{ allowed?: boolean; admin?: boolean; used?: number; limit?: number | null; remaining?: number | null; token_balance?: number | null; tokens_charged?: number } | null>(null);
  const [aiModel, setAiModel] = useState(() => { try { return localStorage.getItem('toan-thpt-ai-model') || 'auto'; } catch { return 'auto'; } });
  const [aiMessages, setAiMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([{ role: 'assistant', content: 'Thầy hỏi em về bài toán, gửi ảnh bài tập, hoặc bảo em “xây ma trận Toán 11 Hàm số liên tục” / “tạo đề 4 mã” để em vào mục Tạo đề làm luôn nhé.' }]);
  const [aiImage, setAiImage] = useState<{ mimeType: string; data: string; preview: string } | null>(null);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);

  // Tách từ khóa tìm kiếm thành từng token chữ/số để gõ "A'B' = 3", "AN = 2NC" hay
  // "MN // AB" đều tìm được nội dung lưu dạng LaTeX ($A'B'=3$, $AN=2NC$, $MN\parallel AB$).
  const searchTokens = (raw: string) => raw.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').split(/\s+/).filter(Boolean).slice(0, 5);
  const searchAndParam = (raw: string, fields: string[]) => {
    const tokens = searchTokens(raw);
    if (!tokens.length) return '';
    const groups = tokens.map((t) => `or(${fields.map((f) => `${f}.ilike.*${t}*`).join(',')})`);
    return `(${groups.join(',')})`;
  };

  const bankParams = useMemo(() => {
    const p = eqParams({ grade, lesson: bankLesson || undefined, level: level || undefined, qtype: qtype || undefined });
    if (chapter.trim()) p.set('chapter', ilike(chapter.trim()));
    if (dang.trim()) p.set('dang', ilike(dang.trim()));
    if (search.trim()) {
      const and = searchAndParam(search, ['content', 'correct', 'explanation', 'dang', 'chapter']);
      if (and) p.set('and', and);
    }
    return p;
  }, [grade, bankLesson, chapter, dang, level, qtype, search]);

  const bankGroups = useMemo(() => {
    const lessonOf = (q: Question) => (q.lesson ?? '').trim() || lessonTitle(q.chapter) || baseChapter(q.chapter) || 'Chưa phân bài';
    const lessonRank = (q: Question) => { const idx = (ENGLISH_LESSONS[q.grade] ?? []).indexOf(lessonOf(q)); return idx >= 0 ? idx : 999; };
    const levelRank = (l: string) => { const idx = LEVELS.indexOf(l as Level); return idx >= 0 ? idx : 99; };
    const sorted = [...questions].sort((a, b) => lessonRank(a) - lessonRank(b) || lessonOf(a).localeCompare(lessonOf(b), 'vi') || levelRank(a.level) - levelRank(b.level) || String(a.dang ?? '').localeCompare(String(b.dang ?? ''), 'vi') || b.id - a.id);
    const groups: { lesson: string; level: string; dang: string; items: Question[] }[] = [];
    const groupIndex = new Map<string, number>();
    for (const q of sorted) {
      const lesson = lessonOf(q);
      const key = `${lesson}|${q.level}|${q.dang}`;
      const idx = groupIndex.get(key);
      if (idx === undefined) { groupIndex.set(key, groups.length); groups.push({ lesson, level: q.level, dang: q.dang, items: [q] }); }
      else groups[idx].items.push(q);
    }
    return groups;
  }, [questions]);

  const englishLessons = englishGrade === 'all' ? levelGrades.flatMap((g) => ENGLISH_LESSONS[g] ?? []) : (ENGLISH_LESSONS[englishGrade] ?? []);
  const englishParams = useMemo(() => {
    const p = eqParams({ grade: englishGrade === 'all' ? undefined : englishGrade, level: englishLevel || undefined, lesson_vi: englishLesson || undefined, dang_vi: englishDang || undefined, interesting: englishOnlyInteresting ? 'true' : undefined });
    if (englishSearch.trim()) {
      const and = searchAndParam(englishSearch, ['title', 'problem', 'answer', 'solution_en', 'solution_vi', 'dang', 'dang_vi', 'lesson', 'lesson_vi']);
      if (and) p.set('and', and);
    }
    return p;
  }, [englishGrade, englishLevel, englishLesson, englishDang, englishOnlyInteresting, englishSearch]);

  const inTrial = Boolean(profile && new Date(profile.trial_ends_at).getTime() > Date.now());
  const isAdmin = profile?.role === 'admin';
  const isTeacher = profile?.role === 'teacher' || isAdmin;
  const hasTimedFull = inTrial;
  const hasFull = Boolean(isAdmin || profile?.full_access || hasTimedFull);
  const hasEnglish = Boolean(profile?.english_access || hasFull);
  const museTokenBalance = profile?.muse_token_balance ?? 0;
  const canUseMuseAi = Boolean(isAdmin || profile?.muse_ai_access || museTokenBalance > 0);
  const museDailyLimit = profile?.muse_daily_limit ?? 20;
  const filteredExams = exams.filter((ex) => {
    if (!levelGrades.includes(ex.grade)) return false;
    const q = examSearch.trim().toLowerCase();
    if (!q) return true;
    return `${ex.title} ${ex.scope_lesson || ''} ${ex.scope_chapter || ''} ${ex.grade}`.toLowerCase().includes(q);
  });
  const canTeach = Boolean(isTeacher && hasFull);
  const isFreeLimited = Boolean(session && profile && !hasFull);
  const isPermanentFull = Boolean(isAdmin || profile?.full_access);
  const fullDaysLeft = profile ? Math.max(0, Math.ceil((new Date(profile.trial_ends_at).getTime() - Date.now()) / 86400000)) : 0;
  const promoDaysLeft = Math.max(0, Math.ceil((OFFICIAL_PRICE_START - Date.now()) / 86400000));
  const showRenewalBanner = Boolean(session && profile && !isPermanentFull && (isFreeLimited || fullDaysLeft <= 3));
  const FREE_LOCKED_TABS: Tab[] = ['bank', 'matrix', 'created', 'print', 'admin', 'assign', 'results', 'games'];
  const isTabLockedForFree = (next: Tab) => isFreeLimited && (FREE_LOCKED_TABS.includes(next) || (next === 'practice' && !hasEnglish));
  const currentTabLockedForFree = isTabLockedForFree(tab);

  async function loadProfile() {
    if (!isSupabaseConfigured || !session?.user?.id) { setProfile(null); return; }
    try {
      const p = eqParams({ user_id: session.user.id });
      p.set('select', '*');
      const rows = await supabaseGet<Profile[]>('profiles', p, true);
      setProfile(rows[0] ?? null);
    } catch { setProfile(null); }
  }

  async function loadProfiles() {
    if (!isSupabaseConfigured || !isAdmin) return;
    try {
      const p = new URLSearchParams({ select: '*', order: 'created_at.asc', limit: '500' });
      setProfiles(await supabaseGet<Profile[]>('profiles', p, true));
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }

  async function updateProfile(userId: string, patch: Partial<Profile>) {
    try {
      await supabaseUpdate('profiles', eqParams({ user_id: userId }), patch, true);
      await loadProfiles();
      if (userId === session?.user?.id) await loadProfile();
      return true;
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); return false; }
  }

  async function extendFullDays(pr: Profile, days: number) {
    const cleanDays = Math.floor(days);
    if (!Number.isFinite(cleanDays) || cleanDays < 1 || cleanDays > 365) { setAdminUserMsg('Số ngày cấp full phải từ 1 đến 365 ngày.'); return; }
    const currentEnd = new Date(pr.trial_ends_at).getTime();
    const base = Math.max(Date.now(), Number.isFinite(currentEnd) ? currentEnd : 0);
    const newEnd = new Date(base + cleanDays * 86400000);
    const ok = await updateProfile(pr.user_id, { trial_ends_at: newEnd.toISOString() });
    if (ok) setAdminUserMsg(`Đã cấp/gia hạn full tính năng ${cleanDays} ngày cho ${pr.email}. Hạn mới: ${newEnd.toLocaleString('vi-VN')}.`);
  }

  function referralErrorText(err?: string) {
    if (err === 'invalid_code') return 'Mã giới thiệu không đúng, bạn kiểm tra lại nhé.';
    if (err === 'already_used') return 'Tài khoản này đã dùng mã giới thiệu rồi.';
    if (err === 'self_referral') return 'Bạn không dùng mã giới thiệu của chính mình được.';
    if (err === 'too_late') return 'Mã giới thiệu chỉ áp dụng trong 7 ngày đầu sau khi đăng ký.';
    if (err === 'empty_code') return 'Bạn nhập mã giới thiệu nhé.';
    return 'Chưa áp dụng được mã giới thiệu, bạn thử lại nhé.';
  }

  async function applyReferralCode(codeRaw: string) {
    const code = codeRaw.trim().toUpperCase();
    if (!code) { setReferralMsg('Bạn nhập mã giới thiệu nhé.'); return; }
    try {
      const res = await supabaseRpc<{ ok: boolean; error?: string; new_trial_ends_at?: string }>('apply_referral_code', { p_code: code }, true);
      localStorage.removeItem('toan-thpt-referral-code');
      if (res?.ok) {
        setReferralInput('');
        setReferralMsg('Áp dụng mã giới thiệu thành công: bạn được thêm 3 ngày full tính năng, người giới thiệu bạn cũng được thêm 3 ngày.');
        await loadProfile();
        void loadReferralStats();
      } else setReferralMsg(referralErrorText(res?.error));
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }

  async function copyReferralText(text: string, label: string) {
    try { await navigator.clipboard?.writeText(text); setReferralMsg(`Đã sao chép ${label}.`); }
    catch { setReferralMsg(`Bạn sao chép ${label} này nhé: ${text}`); }
  }

  async function loadReferralStats() {
    try {
      const res = await supabaseRpc<{ ok: boolean; total: number; rewarded: number; days_earned: number; items: { email_masked: string; role: string; created_at: string; rewarded: boolean }[] }>('my_referrals', {}, true);
      if (res?.ok) setReferralStats(res);
    } catch { /* giữ số liệu cũ nếu mạng chập chờn */ }
  }

  async function shareReferral() {
    if (!profile?.referral_code) return;
    const link = `${window.location.origin}${window.location.pathname}?ref=${profile.referral_code}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Toán Thầy Đôi - Love Math', text: `Đăng ký Toán Thầy Đôi - Love Math bằng mã giới thiệu ${profile.referral_code} để được thêm 3 ngày full tính năng nhé!`, url: link }); return; }
      catch { /* người dùng hủy chia sẻ */ return; }
    }
    await copyReferralText(link, 'link giới thiệu');
  }

  async function requestEnglish() {
    if (!session?.user?.id) return;
    await updateProfile(session.user.id, { english_requested: true });
    setMatrixMsg('Đã gửi yêu cầu cấp quyền Toán tiếng Anh tới quản trị.');
  }

  async function loadPaymentSettings() {
    if (!session?.user?.id) { setPaymentSettings(null); return; }
    try {
      const p = new URLSearchParams({ select: '*', order: 'id.asc', limit: '1' });
      const rows = await supabaseGet<PaymentSettings[]>('payment_settings', p, true);
      const row = rows[0] ?? null;
      setPaymentSettings(row);
      setPaymentBankId(row?.bank_id || 'TPB');
      setPaymentAccountNumber(row?.account_number || '');
      setPaymentAccountName(row?.account_name || '');
    } catch (e) { setPaymentSettingsMsg(e instanceof Error ? e.message : String(e)); }
  }

  async function savePaymentSettings() {
    if (!isAdmin) return;
    const bankId = paymentBankId.trim().toUpperCase() || 'TPB';
    const accountNumber = paymentAccountNumber.replace(/\s+/g, '');
    const accountName = paymentAccountName.trim();
    if (!accountNumber) { setPaymentSettingsMsg('Thầy nhập số tài khoản nhận tiền trước nhé.'); return; }
    try {
      const rows = await supabaseUpdate<PaymentSettings[]>('payment_settings', eqParams({ id: 1 }), { bank_id: bankId, account_number: accountNumber, account_name: accountName, updated_at: new Date().toISOString() }, true);
      const row = rows[0] ?? { id: 1, bank_id: bankId, account_number: accountNumber, account_name: accountName };
      setPaymentSettings(row);
      setPaymentBankId(row.bank_id);
      setPaymentAccountNumber(row.account_number);
      setPaymentAccountName(row.account_name);
      setPaymentSettingsMsg('Đã lưu cấu hình QR nhận tiền.');
    } catch (e) { setPaymentSettingsMsg(e instanceof Error ? e.message : String(e)); }
  }

  async function loadPaymentRequests() {
    if (!session?.user?.id) { setPaymentRequests([]); setPaymentTransactions([]); return; }
    try {
      const p = new URLSearchParams({ select: '*', order: 'created_at.desc', limit: '100' });
      if (!isAdmin) p.set('user_id', `eq.${session.user.id}`);
      const rows = await supabaseGet<PaymentRequest[]>('payment_requests', p, true);
      setPaymentRequests(rows);
      const paidNow = rows.filter((r) => r.user_id === session.user?.id && (r.status === 'paid' || r.status === 'approved'));
      if (paidNow.length) {
        await loadProfile();
        // Chỉ báo thành công một lần cho mỗi giao dịch, tránh hiện lại mãi mỗi lần tải trang/kiểm tra.
        const seenKey = 'toan-thpt-paid-seen';
        const seen = new Set<string>(JSON.parse(localStorage.getItem(seenKey) || '[]') as string[]);
        const fresh = paidNow.filter((r) => !seen.has(String(r.id)));
        if (fresh.length) {
          fresh.forEach((r) => seen.add(String(r.id)));
          try { localStorage.setItem(seenKey, JSON.stringify([...seen].slice(-50))); } catch { /* ignore */ }
          setPaymentMsg('Thanh toán thành công — full tính năng đã tự động mở cho tài khoản của bạn.');
        }
      }
      const tp = new URLSearchParams({ select: '*', order: 'created_at.desc', limit: '100' });
      if (!isAdmin) tp.set('user_id', `eq.${session.user.id}`);
      setPaymentTransactions(await supabaseGet<PaymentTransaction[]>('payment_transactions', tp, true).catch(() => []));
      setPaymentLastCheck(new Date().toLocaleTimeString('vi-VN'));
      const completed = rows.find((r) => r.user_id === session.user?.id && (r.status === 'paid' || r.status === 'approved'));
      if (completed) await loadProfile();
    } catch (e) { setPaymentMsg(e instanceof Error ? e.message : String(e)); }
  }

  async function checkPaymentNow() {
    await loadPaymentRequests();
    await loadProfile();
    setPaymentMsg('Đã kiểm tra thanh toán. Nếu giao dịch đã hoàn thành, thời hạn tài khoản sẽ tự cập nhật ngay tại đây.');
  }

  async function createPaymentRequest(product: 'full_days' | 'muse_tokens' = 'full_days') {
    if (!session?.user?.id) { setPaymentMsg('Bạn đăng nhập trước rồi chọn gói nhé.'); return; }
    const pack = PAYMENT_PACKAGES.find((x) => x.days === paymentPackage) ?? PAYMENT_PACKAGES[1];
    const tokenPack = MUSE_TOKEN_PACKAGES.find((x) => x.tokens === museTokenPackage) ?? MUSE_TOKEN_PACKAGES[0];
    const amount = product === 'muse_tokens' ? tokenPack.amount : paymentPackagePrice(pack);
    const transferCode = `TTH${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const note = transferCode;
    try {
      await supabaseInsert<PaymentRequest[]>('payment_requests', { user_id: session.user.id, email: session.user.email ?? '', package_days: product === 'muse_tokens' ? 0 : pack.days, amount, product_type: product, token_amount: product === 'muse_tokens' ? tokenPack.tokens : 0, status: 'pending', note, transfer_code: transferCode }, true);
      setPaymentMsg(product === 'muse_tokens'
        ? `Đã tạo giao dịch ${tokenPack.label} — ${amount.toLocaleString('vi-VN')}đ. Quét QR bên dưới hoặc chuyển khoản với nội dung: ${transferCode}. Khi thanh toán hoàn thành, hệ thống tự cộng ${tokenPack.tokens.toLocaleString('vi-VN')} token Muse.`
        : `Đã tạo giao dịch ${pack.label} — ${amount.toLocaleString('vi-VN')}đ. Quét QR bên dưới hoặc chuyển khoản với nội dung: ${transferCode}. App tự kiểm tra mỗi 10 giây; khi thanh toán hoàn thành, hệ thống tự cộng ${pack.days} ngày.`);
      await loadPaymentRequests();
    } catch (e) { setPaymentMsg(e instanceof Error ? e.message : String(e)); }
  }

  async function approvePaymentRequest(req: PaymentRequest) {
    if (!isAdmin) return;
    if (req.status !== 'pending') { setPaymentMsg('Giao dịch này đã được xử lý rồi, không cộng lại lần nữa.'); return; }
    try {
      const p = eqParams({ user_id: req.user_id }); p.set('select', '*');
      const rows = await supabaseGet<Profile[]>('profiles', p, true);
      const target = rows[0];
      const currentEnd = target ? new Date(target.trial_ends_at).getTime() : 0;
      const base = Math.max(Date.now(), Number.isFinite(currentEnd) ? currentEnd : 0);
      const balanceAfter = paymentRequests.filter((r) => r.user_id === req.user_id && (r.status === 'paid' || r.status === 'approved')).reduce((sum, r) => sum + Number(r.amount || 0), 0) + Number(req.amount || 0);
      const credited = req.product_type === 'muse_tokens'
        ? await updateProfile(req.user_id, { muse_ai_access: true, muse_token_balance: (target?.muse_token_balance ?? 0) + (req.token_amount ?? 0) })
        : await updateProfile(req.user_id, { trial_ends_at: new Date(base + req.package_days * 86400000).toISOString() });
      if (!credited) { setPaymentMsg('Chưa cộng được quyền cho tài khoản, giao dịch vẫn ở trạng thái chờ để thầy xử lý lại.'); return; }
      await supabaseUpdate('payment_requests', eqParams({ id: req.id }), { status: 'paid', paid_at: new Date().toISOString(), approved_at: new Date().toISOString(), transaction_ref: `MANUAL-${req.id}`, balance_after: balanceAfter }, true);
      await supabaseInsert('payment_transactions', { payment_request_id: req.id, user_id: req.user_id, email: req.email, amount: req.amount, package_days: req.package_days, product_type: req.product_type ?? 'full_days', token_amount: req.token_amount ?? 0, status: 'paid', provider: 'manual', provider_ref: `MANUAL-${req.id}`, transfer_code: req.transfer_code ?? req.note ?? '', balance_after: balanceAfter }, true).catch(() => null);
      setPaymentMsg(req.product_type === 'muse_tokens'
        ? `Thanh toán đã hoàn thành: đã cộng ${(req.token_amount ?? 0).toLocaleString('vi-VN')} token Muse cho ${req.email}. Số dư giao dịch sau thanh toán: ${balanceAfter.toLocaleString('vi-VN')}đ.`
        : `Thanh toán đã hoàn thành: đã gia hạn ${req.package_days} ngày cho ${req.email}. Số dư giao dịch sau thanh toán: ${balanceAfter.toLocaleString('vi-VN')}đ.`);
      await loadPaymentRequests();
    } catch (e) { setPaymentMsg(e instanceof Error ? e.message : String(e)); }
  }

  async function rejectPaymentRequest(req: PaymentRequest) {
    if (!isAdmin) return;
    if (req.status !== 'pending') { setPaymentMsg('Giao dịch này đã được xử lý rồi.'); return; }
    try {
      await supabaseUpdate('payment_requests', eqParams({ id: req.id }), { status: 'rejected' }, true);
      setPaymentMsg(`Đã từ chối yêu cầu gia hạn của ${req.email}.`);
      await loadPaymentRequests();
    } catch (e) { setPaymentMsg(e instanceof Error ? e.message : String(e)); }
  }

  function scrollToListStart(id: string) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
  }

  async function loadVocab(nextPage = vocabPage) {
    if (!isSupabaseConfigured || !hasEnglish) return;
    setLoading(true); setError('');
    try {
      const p = eqParams({ grade: englishGrade === 'all' ? undefined : englishGrade, lesson_vi: englishLesson || undefined });
      if (englishSearch.trim()) { const q = englishSearch.trim().replace(/[%*,()]/g, ' '); p.set('or', `(term.ilike.*${q}*,meaning.ilike.*${q}*,lesson_vi.ilike.*${q}*)`); }
      setVocabTotal(await supabaseCount('english_vocabulary', p, true));
      p.set('select', '*'); p.set('order', 'freq.desc,term.asc'); p.set('limit', String(pageSize)); p.set('offset', String(nextPage * pageSize));
      setVocabRows(await supabaseGet<EnglishVocabulary[]>('english_vocabulary', p, true));
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  function speakTerm(term: string, rate = 0.9) {
    try {
      const u = new SpeechSynthesisUtterance(term);
      u.lang = 'en-US'; u.rate = rate;
      window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
    } catch { /* trình duyệt không hỗ trợ phát âm */ }
  }

  function toggleMastered(id: string) {
    setMastered((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); localStorage.setItem('english-vocab-mastered', JSON.stringify(Array.from(next))); return next; });
  }

  function correctIndexOf(correct: string, options: string[]): number {
    const c = String(correct || '').trim();
    // Chỉ coi là chữ cái đáp án khi đứng riêng hoặc kèm dấu câu ("A", "A.", "A) ..."),
    // tránh hiểu nhầm đáp án dạng chữ như "Diện tích..." thành phương án D.
    const m = c.match(/^([A-D])(?:[.)\s:]|$)/i);
    if (m && 'ABCD'.indexOf(m[1].toUpperCase()) < options.length) return 'ABCD'.indexOf(m[1].toUpperCase());
    const norm = (x: string) => x.replace(/^[A-D][.)]\s*/i, '').replace(/\$/g, '').replace(/\s+/g, '').trim().toLowerCase();
    const nc = norm(c);
    let idx = options.findIndex((o) => norm(o) === nc);
    if (idx < 0 && nc.length >= 3) idx = options.findIndex((o) => norm(o).length >= 3 && (norm(o).includes(nc) || nc.includes(norm(o))));
    return idx >= 0 ? idx : 0;
  }

  useEffect(() => {
    if (!practiceQs.length || practiceChecked) return;
    const t = setInterval(() => setPracticeSeconds((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, [practiceQs.length, practiceChecked]);

  function submitPractice() {
    const correct = practiceQs.filter((q, i) => practiceAnswers[i] === q.correctIndex).length;
    const entry = { date: new Date().toLocaleString('vi-VN'), mode: practiceMode === 'en' ? 'Tiếng Anh' : 'Tiếng Việt', grade: practiceGrade, correct, total: practiceQs.length, seconds: practiceSeconds };
    const next = [entry, ...practiceHistory].slice(0, 20);
    setPracticeHistory(next);
    try { localStorage.setItem('practice-history', JSON.stringify(next)); } catch { /* ignore */ }
    setPracticeChecked(true);
  }

  function retryWrong() {
    const wrong = practiceQs.filter((q, i) => practiceAnswers[i] !== q.correctIndex);
    if (!wrong.length) return;
    setPracticeQs(wrong); setPracticeAnswers({}); setPracticeChecked(false); setPracticeSeconds(0); setPracticeWrongOnly(false);
  }

  function playSound(kind: 'correct' | 'wrong' | 'win' | 'click') {
    if (!soundOn) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const notes: Record<string, number[]> = { correct: [880, 1320], wrong: [220, 160], win: [523, 659, 784, 1047], click: [600] };
      notes[kind].forEach((f, i) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.value = f; o.type = kind === 'wrong' ? 'sawtooth' : 'sine'; g.gain.value = 0.12; o.connect(g); g.connect(ctx.destination); o.start(ctx.currentTime + i * 0.09); o.stop(ctx.currentTime + i * 0.09 + 0.16); });
    } catch { /* sound optional */ }
  }

  async function startGame(modeId: string) {
    const mode = GAME_MODES.find((m) => m.id === modeId) ?? GAME_MODES[0];
    setGameModeId(modeId); setLoading(true); setError(''); setGameDone(false); setGamePicked(null); setGameIdx(0); setGameScore(0); setGameStreak(0); setGameCorrect(0); setGameLives('lives' in mode ? mode.lives : 99); setGameTimeLeft(mode.seconds); setTugA(0); setTugB(0); setTugPull(0); setFreezeA(0); setFreezeB(0); setVsPush(0); setVsLock([false, false]); setVsScore([0, 0]); setMineRow(0); setMineHit([]); setZombiePos(0); setTurnPos([0, 0, 0, 0]); setTurnPlayer(0); setDice(0); setMatchSel(-1); setMatchDone([]); setMatchOrder([0, 1, 2, 3].sort(() => Math.random() - 0.5)); setFlashFlipped(false); setFlashKnown(0); setTiltSel(0); setPacedReveal(false);
    try {
      if (gameLang === 'en' && !hasEnglish) { setError('Toán tiếng Anh cần full tính năng còn hạn hoặc được quản trị cấp quyền.'); return; }
      const table = gameLang === 'en' ? 'english_questions' : 'questions';
      const p = eqParams({ grade: gameGrade, qtype: 'single', level: gameLevel || undefined, ...(gameLang === 'en' ? { lesson_vi: gameLesson || undefined } : { lesson: gameLesson || undefined }) });
      const total = await supabaseCount(table, p, gameLang === 'en');
      if (!total) { setError('Chưa có câu trắc nghiệm khớp lựa chọn.'); return; }
      p.set('select', '*'); p.set('limit', '60'); p.set('offset', String(Math.floor(Math.random() * Math.max(1, total - 60))));
      if (gameLang === 'en') {
        const rows = await supabaseGet<EnglishQuestion[]>(table, p, true);
        setGameQs([...rows].sort(() => Math.random() - 0.5).filter((r) => r.options?.length >= 2).slice(0, 15).map((r) => ({ content: r.problem, options: r.options, correctIndex: correctIndexOf(r.answer, r.options), explanation: r.solution_en, meta: `${r.lesson_vi} • ${r.level}` })));
      } else {
        const rows = await supabaseGet<Question[]>(table, p);
        setGameQs([...rows].sort(() => Math.random() - 0.5).filter((r) => r.options?.length >= 2).slice(0, 15).map((r) => ({ content: stripSourcePrefix(r.content), options: r.options.map(stripOptionPrefix), correctIndex: correctIndexOf(r.correct, r.options), explanation: r.explanation || `Đáp án: ${r.correct}`, meta: `${r.lesson || ''} • ${r.level}` })));
      }
      playSound('click');
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  function finishGame(score: number, correct: number) {
    setGameScore(score); setGameCorrect(correct); setGameDone(true); playSound('win');
    setGameBest((prev) => { const next = { ...prev, [gameModeId]: Math.max(prev[gameModeId] ?? 0, score) }; localStorage.setItem('game-best', JSON.stringify(next)); return next; });
  }
  function answerTug(team: 0 | 1, i: number) {
    if (gameDone) return;
    const half = Math.ceil(gameQs.length / 2);
    const q = team === 0 ? gameQs[tugA] : gameQs[half + tugB];
    if (!q) return;
    if (team === 0 && freezeA > 0) return;
    if (team === 1 && freezeB > 0) return;
    const ok = i === q.correctIndex;
    if (ok) {
      playSound('correct');
      const pull = tugPull + (team === 0 ? -1 : 1);
      setTugPull(pull);
      if (team === 0) setTugA(tugA + 1); else setTugB(tugB + 1);
      if (Math.abs(pull) >= 8) { finishGame(Math.abs(pull) * 100, tugA + tugB + 1); return; }
    } else {
      playSound('wrong');
      if (team === 0) setFreezeA(3); else setFreezeB(3);
      if (team === 0) setTugA(tugA + 1); else setTugB(tugB + 1);
    }
    if (tugA + tugB + 1 >= gameQs.length) finishGame(Math.abs(tugPull) * 100, tugA + tugB + 1);
  }
  function answerVersus(player: 0 | 1, i: number) {
    if (gameDone || vsLock[player] || !gameQs[gameIdx]) return;
    const ok = i === gameQs[gameIdx].correctIndex;
    if (ok) {
      playSound('correct');
      const sc: [number, number] = [vsScore[0] + (player === 0 ? 1 : 0), vsScore[1] + (player === 1 ? 1 : 0)];
      setVsScore(sc);
      const push = vsPush + (player === 0 ? -1 : 1);
      setVsPush(push); setVsLock([false, false]);
      if (Math.abs(push) >= 5 || gameIdx + 1 >= gameQs.length) { finishGame(Math.max(sc[0], sc[1]) * 100, sc[0] + sc[1]); return; }
      setGameIdx(gameIdx + 1);
    } else {
      playSound('wrong');
      const lock: [boolean, boolean] = [vsLock[0] || player === 0, vsLock[1] || player === 1];
      setVsLock(lock);
      if (lock[0] && lock[1]) { setVsLock([false, false]); if (gameIdx + 1 >= gameQs.length) finishGame(Math.max(vsScore[0], vsScore[1]) * 100, vsScore[0] + vsScore[1]); else setGameIdx(gameIdx + 1); }
    }
  }
  function answerMine(i: number) {
    if (gameDone || !gameQs[gameIdx]) return;
    if (i === gameQs[gameIdx].correctIndex) {
      playSound('correct');
      const row = mineRow + 1; setMineRow(row); setGameCorrect(gameCorrect + 1); setGameScore(gameScore + 100);
      if (row >= 5 || gameIdx + 1 >= gameQs.length) { finishGame(gameScore + 100, gameCorrect + 1); return; }
      setGameIdx(gameIdx + 1);
    } else {
      playSound('wrong'); setMineHit([...mineHit, mineRow * 4 + i]);
      const lives = gameLives - 1; setGameLives(lives);
      if (lives <= 0) finishGame(gameScore, gameCorrect);
    }
  }
  function answerZombie(i: number) {
    if (gameDone || gamePicked !== null || !gameQs[gameIdx]) return;
    const ok = i === gameQs[gameIdx].correctIndex;
    setGamePicked(i);
    if (ok) { playSound('correct'); setZombiePos(Math.max(0, zombiePos - 35)); setGameScore(gameScore + 100); setGameCorrect(gameCorrect + 1); } else { playSound('wrong'); setZombiePos(Math.min(100, zombiePos + 20)); }
    setTimeout(() => { if (gameIdx + 1 >= gameQs.length) finishGame(gameScore + (ok ? 100 : 0), gameCorrect + (ok ? 1 : 0)); else { setGameIdx(gameIdx + 1); setGamePicked(null); } }, 700);
  }
  function answerTurn(i: number) {
    if (gameDone || gamePicked !== null || !gameQs[gameIdx]) return;
    const ok = i === gameQs[gameIdx].correctIndex;
    setGamePicked(i);
    let pos = [...turnPos];
    if (ok) { const d = 1 + Math.floor(Math.random() * 6); setDice(d); pos[turnPlayer] = Math.min(19, pos[turnPlayer] + d); playSound('correct'); setGameCorrect(gameCorrect + 1); } else playSound('wrong');
    setTurnPos(pos);
    setTimeout(() => {
      if (pos[turnPlayer] >= 19 || gameIdx + 1 >= gameQs.length) { finishGame(pos[turnPlayer] * 50, gameCorrect + (ok ? 1 : 0)); return; }
      setTurnPlayer((turnPlayer + 1) % 4); setGameIdx(gameIdx + 1); setGamePicked(null);
    }, 900);
  }
  function answerMatch(rightQ: number) {
    if (matchSel < 0 || matchDone.includes(rightQ)) return;
    if (rightQ === matchSel) { playSound('correct'); const done = [...matchDone, rightQ]; setMatchDone(done); setMatchSel(-1); setGameScore(gameScore + 100); if (done.length >= 4) finishGame(gameScore + 100, 4); }
    else playSound('wrong');
  }
  function answerFlash(known: boolean) {
    const k = flashKnown + (known ? 1 : 0); setFlashKnown(k); setFlashFlipped(false);
    if (gameIdx + 1 >= Math.min(10, gameQs.length)) finishGame(k * 100, k); else setGameIdx(gameIdx + 1);
  }

  function answerGame(i: number) {
    if (gamePicked !== null || gameDone || !gameQs[gameIdx]) return;
    const mode = GAME_MODES.find((m) => m.id === gameModeId) ?? GAME_MODES[0];
    const ok = i === gameQs[gameIdx].correctIndex;
    setGamePicked(i);
    let score = gameScore; let lives = gameLives; let streak = gameStreak; let correct = gameCorrect;
    if (ok) {
      correct += 1; streak += 1;
      let pts = 100;
      if (mode.id === 'fruit' || mode.id === 'zombie' || mode.id === 'flying') pts += gameTimeLeft * 10;
      if (mode.id === 'versus' || mode.id === 'tug') pts += streak * 20;
      if (mode.id === 'turn') pts *= 1 + Math.floor(Math.random() * 3);
      if (mode.id === 'treasure' || mode.id === 'crossword') pts += Math.floor(Math.random() * 101);
      score += pts; playSound('correct');
    } else {
      streak = 0; lives -= 1; playSound('wrong');
    }
    setGameScore(score); setGameStreak(streak); setGameLives(lives); setGameCorrect(correct);
    if ('manual' in mode && mode.manual) return;
    setTimeout(() => {
      if (lives <= 0 || gameIdx + 1 >= gameQs.length) {
        setGameDone(true); playSound('win');
        setGameBest((prev) => { const next = { ...prev, [mode.id]: Math.max(prev[mode.id] ?? 0, score) }; localStorage.setItem('game-best', JSON.stringify(next)); return next; });
      } else {
        setGameIdx(gameIdx + 1); setGamePicked(null);
        if (!('total' in mode && mode.total)) setGameTimeLeft(mode.seconds);
      }
    }, 1000);
  }

  function nextGameQuestion() {
    if (gameLives <= 0 || gameIdx + 1 >= gameQs.length) {
      setGameDone(true); playSound('win');
      setGameBest((prev) => { const next = { ...prev, [gameModeId]: Math.max(prev[gameModeId] ?? 0, gameScore) }; localStorage.setItem('game-best', JSON.stringify(next)); return next; });
    } else { setGameIdx(gameIdx + 1); setGamePicked(null); }
  }

  useEffect(() => {
    if (gameModeId !== 'tug' || gameDone) return;
    const t = setInterval(() => { setFreezeA((v) => Math.max(0, v - 1)); setFreezeB((v) => Math.max(0, v - 1)); }, 1000);
    return () => clearInterval(t);
  }, [gameModeId, gameDone]);

  useEffect(() => {
    if (gameModeId !== 'zombie' || gameDone || !gameQs.length) return;
    const t = setInterval(() => setZombiePos((v) => {
      const next = v + 4;
      if (next >= 100) { setGameLives((lv) => { const nl = lv - 1; if (nl <= 0) setTimeout(() => finishGame(gameScore, gameCorrect), 0); return nl; }); return 0; }
      return next;
    }), 700);
    return () => clearInterval(t);
  }, [gameModeId, gameDone, gameQs.length, gameScore, gameCorrect]);

  useEffect(() => {
    if (!gameQs.length || gameDone) return;
    const handler = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (gameModeId === 'tug') {
        const aMap: Record<string, number> = { q: 0, w: 1, a: 2, s: 3 };
        const bMap: Record<string, number> = { o: 0, p: 1, k: 2, l: 3 };
        if (key in aMap) answerTug(0, aMap[key]);
        if (key in bMap) answerTug(1, bMap[key]);
      }
      if (gameModeId === 'tilt') {
        if (e.key === 'ArrowLeft') setTiltSel((v) => (v + 3) % 4);
        if (e.key === 'ArrowRight') setTiltSel((v) => (v + 1) % 4);
        if (e.key === 'Enter') answerGame(tiltSel);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  useEffect(() => {
    if (!timerRunning || classTimer <= 0) return;
    const t = setInterval(() => setClassTimer((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(t);
  }, [timerRunning, classTimer]);

  useEffect(() => {
    if (!gameQs.length || gameDone || gamePicked !== null) return;
    const mode = GAME_MODES.find((m) => m.id === gameModeId) ?? GAME_MODES[0];
    if ('manual' in mode && mode.manual) return;
    const t = setInterval(() => setGameTimeLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(t);
  }, [gameQs, gameDone, gamePicked, gameIdx]);

  useEffect(() => {
    const mode = GAME_MODES.find((m) => m.id === gameModeId) ?? GAME_MODES[0];
    if (gameQs.length && !gameDone && gamePicked === null && gameTimeLeft === 0 && !('manual' in mode && mode.manual)) answerGame(-1);
  }, [gameTimeLeft]);

  async function startPractice() {
    setLoading(true); setError(''); setPracticeChecked(false); setPracticeAnswers({}); setPracticeSeconds(0); setPracticeWrongOnly(false);
    try {
      if (isFreeLimited && practiceMode === 'vi') { setError('Bản miễn phí đã hết thời gian dùng thử nên không xem được phần Tự luyện tiếng Việt. Bạn gia hạn để mở full tính năng nhé.'); return; }
      if (practiceMode === 'en' && !hasEnglish) { setError('Toán tiếng Anh cần full tính năng còn hạn hoặc được quản trị cấp quyền.'); return; }
      const table = practiceMode === 'en' ? 'english_questions' : 'questions';
      const p = eqParams({ grade: practiceGrade, qtype: 'single', level: practiceLevel || undefined, ...(practiceMode === 'en' ? { lesson_vi: practiceLesson || undefined } : { lesson: practiceLesson || undefined }) });
      const total = await supabaseCount(table, p, practiceMode === 'en');
      if (!total) { setPracticeQs([]); setError('Chưa có câu trắc nghiệm khớp lựa chọn.'); return; }
      const offset = Math.floor(Math.random() * Math.max(1, total - practiceCount));
      p.set('select', '*'); p.set('limit', String(practiceCount * 3)); p.set('offset', String(offset));
      if (practiceMode === 'en') {
        const rows = await supabaseGet<EnglishQuestion[]>(table, p, true);
        const qs = [...rows].sort(() => Math.random() - 0.5).filter((r) => r.options?.length >= 2).slice(0, practiceCount).map((r) => ({ content: r.problem, options: r.options, correctIndex: correctIndexOf(r.answer, r.options), explanation: `${r.solution_en} ${r.solution_vi}`, meta: `${r.lesson_vi} • ${r.dang_vi} • ${r.level}` }));
        setPracticeQs(qs);
      } else {
        const rows = await supabaseGet<Question[]>(table, p);
        const qs = [...rows].sort(() => Math.random() - 0.5).filter((r) => r.options?.length >= 2).slice(0, practiceCount).map((r) => ({ content: stripSourcePrefix(r.content), options: r.options.map(stripOptionPrefix), correctIndex: correctIndexOf(r.correct, r.options), explanation: r.explanation || `Đáp án: ${r.correct}`, meta: `${r.lesson || ''} • ${r.dang} • ${r.level}` }));
        setPracticeQs(qs);
      }
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  async function loadEnglish(nextPage = englishPage) {
    if (!isSupabaseConfigured) return;
    setLoading(true); setError('');
    try {
      const total = await supabaseCount('english_questions', englishParams, true);
      setEnglishTotal(total);
      const p = new URLSearchParams(englishParams);
      p.set('select', '*');
      p.set('order', 'id.desc');
      p.set('limit', String(pageSize));
      p.set('offset', String(nextPage * pageSize));
      setEnglishQuestions(await supabaseGet<EnglishQuestion[]>('english_questions', p, true));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally { setLoading(false); }
  }

  async function loadEnglishDangs() {
    if (!isSupabaseConfigured || !englishLesson) { setEnglishDangOptions([]); return; }
    try {
      const p = eqParams({ grade: englishGrade === 'all' ? undefined : englishGrade, lesson_vi: englishLesson });
      p.set('select', 'dang_vi');
      p.set('order', 'dang_vi.asc');
      p.set('limit', '5000');
      const rows = await supabaseGet<{ dang_vi: string }[]>('english_questions', p, true);
      setEnglishDangOptions(Array.from(new Set(rows.map((r) => r.dang_vi))).sort());
    } catch { setEnglishDangOptions([]); }
  }

  async function pickRandomEnglishProblem() {
    if (!isSupabaseConfigured) return;
    try {
      const total = await supabaseCount('english_questions', englishParams, true);
      if (!total) return;
      const offset = Math.floor(Math.random() * total);
      const p = new URLSearchParams(englishParams);
      p.set('select', '*');
      p.set('order', 'id.asc');
      p.set('limit', '1');
      p.set('offset', String(offset));
      const rows = await supabaseGet<EnglishQuestion[]>('english_questions', p, true);
      if (rows[0]) { setEnglishQuestions(rows); setEnglishTotal(total); setEnglishPage(0); setEnglishOpenId(rows[0].id); }
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }

  async function loadOverview() {
    if (!isSupabaseConfigured) return;
    setLoading(true); setError('');
    try {
      const [total, theoryTotal, englishTotalCount] = await Promise.all([
        supabaseCount('questions', new URLSearchParams()),
        supabaseCount('theory_notes', new URLSearchParams()),
        supabaseCount('english_questions', new URLSearchParams(), Boolean(getSession())).catch(() => 0),
      ]);
      setEnglishTotalAll(englishTotalCount);
      const byGrade: Record<string, number> = {};
      const byLevel: Record<string, number> = {};
      const byType: Record<string, number> = {};
      await Promise.all([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(async (g) => { byGrade[g] = await supabaseCount('questions', eqParams({ grade: g })); }));
      await Promise.all(LEVELS.map(async (l) => { byLevel[l] = await supabaseCount('questions', eqParams({ level: l })); }));
      await Promise.all(QTYPES.map(async (q) => { byType[q] = await supabaseCount('questions', eqParams({ qtype: q })); }));
      setOverview({ total, theory: theoryTotal, byGrade, byLevel, byType });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally { setLoading(false); }
  }

  async function loadBank(nextPage = page) {
    if (!isSupabaseConfigured) return;
    setLoading(true); setError('');
    try {
      const total = await supabaseCount('questions', bankParams);
      setBankTotal(total);
      const p = new URLSearchParams(bankParams);
      p.set('select', '*');
      p.set('order', 'id.desc');
      p.set('limit', String(pageSize));
      p.set('offset', String(nextPage * pageSize));
      setQuestions(await supabaseGet<Question[]>('questions', p));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally { setLoading(false); }
  }

  async function loadTheory() {
    if (!isSupabaseConfigured) return;
    setLoading(true); setError('');
    try {
      const p = eqParams({ grade: theoryGrade });
      p.set('select', '*');
      p.set('order', 'order_index.asc,id.asc');
      setTheory(await supabaseGet<TheoryNote[]>('theory_notes', p));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally { setLoading(false); }
  }

  const LESSON_EN: Record<string, string> = {
  "Các số đến 10": "Numbers to 10",
  "Phép cộng, phép trừ trong phạm vi 10": "Addition and subtraction within 10",
  "Các số đến 20": "Numbers to 20",
  "Phép cộng, phép trừ trong phạm vi 20": "Addition and subtraction within 20",
  "Các số đến 100": "Numbers to 100",
  "Phép cộng, phép trừ trong phạm vi 100": "Addition and subtraction within 100",
  "Độ dài và đo độ dài": "Length and measuring length",
  "Thời gian": "Time",
  "Hình học phẳng cơ bản": "Basic plane shapes",
  "Phép nhân, phép chia": "Multiplication and division",
  "Các số đến 1000": "Numbers to 1000",
  "Phép cộng, phép trừ trong phạm vi 1000": "Addition and subtraction within 1000",
  "Đo lường": "Measurement",
  "Hình học và đo lường": "Geometry and measurement",
  "Thống kê cơ bản": "Basic statistics",
  "Các số đến 100000": "Numbers to 100000",
  "Phép nhân, phép chia trong phạm vi 100000": "Multiplication and division within 100000",
  "Phân số": "Fractions",
  "Hình học phẳng": "Plane geometry",
  "Thống kê và xác suất": "Statistics and probability",
  "Số tự nhiên": "Natural numbers",
  "Phép tính với phân số": "Operations with fractions",
  "Góc và đo góc": "Angles and measuring angles",
  "Số thập phân": "Decimals",
  "Phép tính với số thập phân": "Operations with decimals",
  "Tỉ số và tỉ lệ": "Ratio and proportion",
  "Diện tích và thể tích": "Area and volume",
  "Chuyển động đều": "Uniform motion",
  "Tập hợp số tự nhiên": "Sets of natural numbers",
  "Tính chia hết": "Divisibility",
  "Số nguyên": "Integers",
  "Số hữu tỉ": "Rational numbers",
  "Số thực": "Real numbers",
  "Tỉ lệ thức": "Proportions",
  "Biểu thức đại số": "Algebraic expressions",
  "Đường thẳng song song": "Parallel lines",
  "Tam giác": "Triangles",
  "Đa thức": "Polynomials",
  "Phân thức đại số": "Algebraic fractions",
  "Phương trình bậc nhất": "Linear equations",
  "Hàm số bậc nhất": "Linear functions",
  "Định lí Pythagore": "Pythagorean theorem",
  "Tứ giác": "Quadrilaterals",
  "Xác suất": "Probability",
  "Căn bậc hai": "Square roots",
  "Hàm số bậc hai": "Quadratic functions",
  "Phương trình bậc hai": "Quadratic equations",
  "Hệ phương trình": "Systems of equations",
  "Đường tròn": "Circles",
  "Hình học không gian": "Solid geometry",
  "Hàm số và đồ thị": "Functions and graphs",
  "Đạo hàm và ứng dụng": "Derivatives and applications",
  "Nguyên hàm, tích phân": "Antiderivatives and integrals",
  "Mũ và lôgarit": "Exponents and logarithms",
  "Hình học không gian Oxyz": "Coordinate geometry in space",
  "Xác suất và tổ hợp": "Probability and combinatorics",
  "Dãy số, cấp số": "Sequences and progressions",
  "Hình học không gian cổ điển": "Classical solid geometry",
  "Ba đường conic": "Conic sections",
  "Ba đường conic và ứng dụng": "Conic sections and applications",
  "Bất phương trình bậc nhất hai ẩn": "Linear inequalities",
  "Biến cố hợp, biến cố giao, biến cố độc lập": "Independent events",
  "Biến cố và định nghĩa cổ điển của xác suất": "Classical probability",
  "Biểu thức toạ độ của các phép toán vectơ": "Coordinate expressions of vector operations",
  "Các khái niệm mở đầu": "Introduction to vectors",
  "Các phép toán trên tập hợp": "Set operations",
  "Các quy tắc tính đạo hàm": "Differentiation rules",
  "Các số đặc trưng đo độ phân tán": "Measures of dispersion",
  "Các số đặc trưng đo xu thế trung tâm": "Measures of central tendency",
  "Các số đặc trưng đo xu thế trung tâm cho mẫu số liệu ghép nhóm": "Central tendency for grouped data",
  "Cấp số cộng": "Arithmetic progressions",
  "Cấp số nhân": "Geometric progressions",
  "Công thức cộng xác suất": "Addition rule for probability",
  "Công thức lượng giác": "Trigonometric formulas",
  "Công thức nhân xác suất cho hai biến cố độc lập": "Multiplication rule for independent events",
  "Công thức tính góc trong không gian": "Angle formulas in space",
  "Công thức xác suất toàn phần và công thức Bayes": "Law of total probability and Bayes' theorem",
  "Đạo hàm cấp hai": "Second derivatives",
  "Dấu của tam thức bậc hai": "Sign of a quadratic trinomial",
  "Dãy số": "Sequences",
  "Định nghĩa và ý nghĩa của đạo hàm": "Definition and meaning of derivatives",
  "Đường thẳng song song với mặt phẳng": "A line parallel to a plane",
  "Đường thẳng và mặt phẳng trong không gian": "Lines and planes in space",
  "Đường thẳng vuông góc với mặt phẳng": "A line perpendicular to a plane",
  "Đường tiệm cận của đồ thị hàm số": "Asymptotes",
  "Đường tròn trong mặt phẳng tọa độ": "Circles in the coordinate plane",
  "Giá trị lớn nhất và giá trị nhỏ nhất của hàm số": "Maximum and minimum values",
  "Giá trị lượng giác của góc lượng giác": "Trigonometric values of a trigonometric angle",
  "Giá trị lượng giác của một góc từ 0° đến 180°": "Trigonometric values",
  "Giới hạn của dãy số": "Limits of sequences",
  "Giới hạn của hàm số": "Limits of functions",
  "Hai đường thẳng song song": "Parallel lines",
  "Hai đường thẳng vuông góc": "Perpendicular lines",
  "Hai mặt phẳng song song": "Parallel planes",
  "Hai mặt phẳng vuông góc": "Perpendicular planes",
  "Hàm số": "Functions",
  "Hàm số liên tục": "Continuous functions",
  "Hàm số lượng giác": "Trigonometric functions",
  "Hàm số mũ và hàm số lôgarit": "Exponential and logarithmic functions",
  "Hệ bất phương trình bậc nhất hai ẩn": "Systems of linear inequalities",
  "Hệ phương trình bậc nhất ba ẩn": "Linear systems in three variables",
  "Hệ thức lượng trong tam giác": "Metric relations in triangles",
  "Hệ trục tọa độ trong không gian": "Coordinate system in space",
  "Hoán vị, chỉnh hợp và tổ hợp": "Permutations, arrangements and combinations",
  "Khảo sát sự biến thiên và vẽ đồ thị của hàm số": "Investigating and graphing functions",
  "Khoảng biến thiên và khoảng tứ phân vị": "Range and interquartile range",
  "Khoảng cách": "Distance",
  "Làm quen với một vài khái niệm của lí thuyết đồ thị": "Introduction to graph theory",
  "Lôgarit": "Logarithms",
  "Lũy thừa với số mũ thực": "Powers with real exponents",
  "Mẫu số liệu ghép nhóm": "Grouped data",
  "Mệnh đề": "Propositions",
  "Một số yếu tố vẽ kĩ thuật": "Elements of technical drawing",
  "Nguyên hàm": "Antiderivatives",
  "Nhị thức Newton": "Binomial theorem",
  "Phép biến hình trong mặt phẳng": "Transformations in the plane",
  "Phép chiếu song song": "Parallel projection",
  "Phép chiếu vuông góc. Góc giữa đường thẳng và mặt phẳng": "Orthogonal projection and angle between line and plane",
  "Phương pháp quy nạp toán học. Nhị thức Newton": "Mathematical induction and binomial theorem",
  "Phương sai và độ lệch chuẩn": "Variance and standard deviation",
  "Phương trình đường thẳng": "Equations of lines",
  "Phương trình đường thẳng trong không gian": "Equations of lines in space",
  "Phương trình lượng giác": "Trigonometric equations",
  "Phương trình mặt cầu": "Equations of spheres",
  "Phương trình mặt phẳng": "Equations of planes",
  "Phương trình quy về phương trình bậc hai": "Equations reducible to quadratic equations",
  "Phương trình, bất phương trình mũ và lôgarit": "Exponential and logarithmic equations",
  "Quy tắc đếm": "Counting rules",
  "Số gần đúng và sai số": "Approximate numbers and errors",
  "Tập hợp": "Sets",
  "Thể tích": "Volume",
  "Thực hành tính xác suất theo định nghĩa cổ điển": "Practice with classical probability",
  "Tích của một vectơ với một số": "Scalar multiplication of a vector",
  "Tích phân": "Definite integrals",
  "Tích vô hướng của hai vectơ": "Dot product of two vectors",
  "Tính đơn điệu và cực trị của hàm số": "Monotonicity and extrema",
  "Tổng và hiệu của hai vectơ": "Sum and difference of vectors",
  "Ứng dụng đạo hàm để giải quyết một số vấn đề liên quan đến thực tiễn": "Applications of derivatives",
  "Ứng dụng hình học của tích phân": "Geometric applications of integrals",
  "Vectơ trong không gian": "Vectors in space",
  "Vectơ trong mặt phẳng tọa độ": "Vectors in the coordinate plane",
  "Vị trí tương đối giữa hai đường thẳng. Góc và khoảng cách": "Relative position, angle and distance",
  "Xác suất có điều kiện": "Conditional probability",
};

const QTYPE_LABEL_EN: Record<QType, string> = {
  single: 'Part I. Multiple choice',
  tf: 'Part II. True/False',
  short: 'Part III. Short answer',
  essay: 'Part IV. Free response',
};

function lessonEnName(name: string): string {
  const title = lessonTitle(name) || name;
  return LESSON_EN[title] ?? title;
}

function fmtPts(n: number, en: boolean): string {
  const v = Math.round(Number(n || 0) * 1000) / 1000;
  return en ? String(v) : String(v).replace('.', ',');
}

const LESSON_SEMESTER: Record<string, 'hk1' | 'hk2'> = {
  '1|Phép cộng, phép trừ trong phạm vi 20': 'hk1', '1|Hình học phẳng cơ bản': 'hk1',
  '1|Các số đến 100': 'hk2', '1|Phép cộng, phép trừ trong phạm vi 100': 'hk2', '1|Thời gian': 'hk2',
  '2|Phép cộng, phép trừ trong phạm vi 100': 'hk1', '2|Hình học và đo lường': 'hk1',
  '2|Phép nhân, phép chia': 'hk2', '2|Phép cộng, phép trừ trong phạm vi 1000': 'hk2', '2|Đo lường': 'hk2', '2|Thống kê cơ bản': 'hk2',
  '3|Các số đến 100000': 'hk1', '3|Phép nhân, phép chia trong phạm vi 100000': 'hk1', '3|Đo lường': 'hk1',
  '3|Phân số': 'hk2', '3|Hình học phẳng': 'hk2',
  '4|Số tự nhiên': 'hk1', '4|Góc và đo góc': 'hk1',
  '4|Phân số': 'hk2', '4|Phép tính với phân số': 'hk2', '4|Hình học phẳng': 'hk2', '4|Thống kê và xác suất': 'hk2',
  '5|Phép tính với số thập phân': 'hk1', '5|Diện tích và thể tích': 'hk1',
  '5|Tỉ số và tỉ lệ': 'hk2', '5|Chuyển động đều': 'hk2',
  '6|Tập hợp số tự nhiên': 'hk1', '6|Tính chia hết': 'hk1', '6|Số nguyên': 'hk1',
  '6|Phân số': 'hk2', '6|Số thập phân': 'hk2', '6|Hình học phẳng': 'hk2', '6|Thống kê và xác suất': 'hk2',
  '7|Số hữu tỉ': 'hk1', '7|Số thực': 'hk1', '7|Đường thẳng song song': 'hk1',
  '7|Tỉ lệ thức': 'hk2', '7|Biểu thức đại số': 'hk2', '7|Tam giác': 'hk2', '7|Hình khối trong thực tiễn': 'hk2', '7|Thống kê và xác suất': 'hk2',
  '8|Đa thức': 'hk1', '8|Hằng đẳng thức': 'hk1', '8|Tứ giác': 'hk1', '8|Định lí Pythagore': 'hk1', '8|Dữ liệu và biểu đồ': 'hk1',
  '8|Phân thức đại số': 'hk2', '8|Phương trình bậc nhất': 'hk2', '8|Hàm số bậc nhất': 'hk2', '8|Định lí Thales': 'hk2', '8|Tam giác đồng dạng': 'hk2', '8|Hình chóp': 'hk2', '8|Xác suất': 'hk2',
  '9|Phương trình quy về phương trình bậc nhất một ẩn': 'hk1', '9|Hệ phương trình': 'hk1', '9|Bất đẳng thức và tính chất': 'hk1', '9|Bất phương trình bậc nhất một ẩn': 'hk1', '9|Căn bậc hai': 'hk1', '9|Tỉ số lượng giác của góc nhọn': 'hk1', '9|Một số hệ thức giữa cạnh, góc trong tam giác vuông và ứng dụng': 'hk1', '9|Đường tròn': 'hk1',
  '9|Hàm số bậc hai': 'hk2', '9|Phương trình bậc hai': 'hk2', '9|Thống kê và xác suất': 'hk2', '9|Hình học không gian': 'hk2',
};

function semesterOfLesson(name: string, grade: number): 'hk1' | 'hk2' | 'all' {
  const mapped = LESSON_SEMESTER[`${grade}|${lessonTitle(name)}`];
  if (mapped) return mapped;
  const ch = baseChapter(name) || name;
  if (/Chuyên đề/.test(ch)) return 'hk2';
  const m = ch.match(/Chương\s+([IVX]+)/);
  if (!m) return 'all';
  const roman: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };
  const v = roman[m[1]] ?? 0;
  const hk1Max = grade === 12 ? 3 : 4;
  return v <= hk1Max ? 'hk1' : 'hk2';
}

function baseChapter(chapter: string): string {
    return chapter.split(' — ')[0].trim();
  }

  function normalizeText(s: string): string {
    return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function lessonTitle(chapter: string): string {
    const part = chapter.split(' — ')[1] ?? '';
    return part.replace(/^§\d+\.\s*/, '').trim();
  }

  function lessonKey(chapter: string): string {
    return `${baseChapter(chapter)}|${normalizeText(lessonTitle(chapter))}`;
  }

  function lessonScore(q: { chapter: string; dang?: string; content?: string }, selectedLesson: string): number {
    if (lessonKey(q.chapter) === lessonKey(selectedLesson)) return 100;
    if (baseChapter(q.chapter) !== baseChapter(selectedLesson)) return 0;
    const title = normalizeText(lessonTitle(selectedLesson));
    const dang = normalizeText(q.dang ?? '');
    const text = normalizeText(`${q.dang ?? ''} ${q.content ?? ''}`);
    if (!title || !text) return 0;
    let score = 0;
    if (dang.includes(title)) score += 12;
    else if (text.includes(title)) score += 8;
    const tokens = title.split(' ').filter((t) => t.length >= 3 && !['cua', 'trong', 'va', 'hai', 'mot', 'cac', 'bai', 'tap', 'cuoi', 'chuong', 'on'].includes(t));
    const bigrams = tokens.slice(0, -1).map((t, i) => `${t} ${tokens[i + 1]}`);
    for (const b of bigrams) { if (dang.includes(b)) score += 4; else if (text.includes(b)) score += 2; }
    for (const t of tokens) { if (t.length >= 5 && dang.includes(t)) score += 1; }
    const has = (s: string) => dang.includes(s) || text.includes(s);
    if (title.includes('toa do') && has('toa do')) score += 6;
    if (title.includes('tich vo huong') && has('tich vo huong')) score += 8;
    if (title.includes('tich vo huong') && has('goc giua hai vecto')) score += 5;
    if (title.includes('tong va hieu') && (has('tong') || has('hieu') || has('quy tac ba diem') || has('quy tac hinh binh hanh') || has('vecto doi'))) score += 6;
    if (title.includes('tich cua mot vecto') && (has('cung phuong') || has('trung diem') || has('trong tam') || has('phan tich vecto') || has('bieu dien vecto') || has('diem thoa man dang thuc'))) score += 6;
    if (title.includes('khai niem mo dau') && (has('phuong huong') || has('do dai') || has('bang nhau') || has('khai niem'))) score += 6;
    if (title.includes('cap so cong') && has('cap so cong')) score += 8;
    if (title.includes('cap so nhan') && has('cap so nhan')) score += 8;
    if (title.includes('gioi han') && has('gioi han')) score += 6;
    if (title.includes('lien tuc') && has('lien tuc')) score += 6;
    if (title.includes('dao ham') && has('dao ham')) score += 6;
    if (title.includes('nguyen ham') && has('nguyen ham')) score += 8;
    if (title.includes('tich phan') && has('tich phan')) score += 8;
    if (title.includes('xac suat') && has('xac suat')) score += 6;
    if (title.includes('song song') && has('song song')) score += 6;
    if (title.includes('vuong goc') && has('vuong goc')) score += 6;
    if (title.includes('mat phang') && has('mat phang')) score += 4;
    if (title.includes('duong thang') && has('duong thang')) score += 4;
    if (title.includes('mat cau') && has('mat cau')) score += 8;
    if (title.includes('logarit') && (has('logarit') || has('log '))) score += 6;
    if (title.includes('ham so mu') && has('mu')) score += 4;
    if (title.includes('luong giac') && has('luong giac')) score += 6;
    if (title.includes('tap hop') && has('tap hop')) score += 6;
    if (title.includes('menh de') && has('menh de')) score += 6;
    return score;
  }

  function classifyLesson(q: { chapter: string; dang?: string; content?: string }, candidates: string[]): string {
    let best = '';
    let bestScore = 0;
    for (const c of candidates) {
      const s = lessonScore(q, c);
      if (s > bestScore) { bestScore = s; best = c; }
    }
    return bestScore >= 4 ? best : '';
  }

  function lessonMatches(q: { chapter: string; dang?: string; content?: string }, selectedLesson: string, candidates?: string[]): boolean {
    if (!selectedLesson) return false;
    if (candidates && candidates.length) return classifyLesson(q, candidates) === selectedLesson;
    return lessonScore(q, selectedLesson) >= 4;
  }

  async function loadScopes(gradeValue = mGrade) {
    if (!isSupabaseConfigured) return;
    try {
      const chapterMap = new Map<string, number>();
      const lessonMap = new Map<string, { name: string; base: string; count: number }>();
      const addScope = (chapter: string, lesson: string, n: number) => {
        const base = baseChapter(chapter);
        chapterMap.set(base, (chapterMap.get(base) ?? 0) + n);
        const lessonName = (lesson ?? '').trim() || lessonTitle(chapter);
        if (!lessonName) return;
        const display = `${base} — ${lessonName}`;
        const key = lessonKey(display);
        if (!lessonMap.has(key)) lessonMap.set(key, { name: display, base, count: 0 });
        lessonMap.get(key)!.count += n;
      };
      try {
        const grouped = await supabaseRpc<{ chapter: string; lesson: string; n: number }[]>('scope_counts', { p_grade: gradeValue });
        for (const r of grouped) addScope(r.chapter, r.lesson, Number(r.n) || 0);
      } catch {
        const limit = 1000;
        for (let offset = 0; ; offset += limit) {
          const p = eqParams({ grade: gradeValue });
          p.set('select', 'chapter,lesson');
          p.set('order', 'id.asc');
          p.set('limit', String(limit));
          p.set('offset', String(offset));
          const rows = await supabaseGet<{ chapter: string; lesson?: string }[]>('questions', p);
          for (const r of rows) addScope(r.chapter, r.lesson ?? '', 1);
          if (rows.length < limit) break;
        }
      }
      const lessons = [...lessonMap.values()];
      const chapters = [...chapterMap.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
      lessons.sort((a, b) => { const ia = (ENGLISH_LESSONS[gradeValue] ?? []).indexOf(lessonTitle(a.name)); const ib = (ENGLISH_LESSONS[gradeValue] ?? []).indexOf(lessonTitle(b.name)); if (ia >= 0 && ib >= 0) return ia - ib; if (ia >= 0) return -1; if (ib >= 0) return 1; return a.name.localeCompare(b.name, 'vi'); });
      setScopeChapters(chapters);
      setScopeLessons(lessons);
      if ((!mChapter || !chapters.some((c) => c.name === mChapter)) && chapters[0]) setMChapter(chapters[0].name);
      if ((!mLesson || !lessons.some((l) => l.name === mLesson)) && lessons[0]) setMLesson(lessons[0].name);
      // Đổi khối: lựa chọn của khối cũ lọc ra rỗng thì chọn lại tất cả của khối mới,
      // tránh kẹt ở trạng thái không bài/chương nào được chọn.
      setSelectedChapters((prev) => { const kept = prev.filter((c) => chapters.some((x) => x.name === c)); return kept.length ? kept : chapters.map((c) => c.name); });
      setSelectedLessons((prev) => { const kept = prev.filter((l) => lessons.some((x) => x.name === l)); return kept.length ? kept : lessons.map((l) => l.name); });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function loadDangsForLesson(lessonName: string) {
    const title = lessonTitle(lessonName) || lessonName;
    const key = `${mGrade}|${examLang}|${title}`;
    if (dangByLesson[key]) return;
    try {
      const counts = new Map<string, number>();
      if (examLang === 'en') {
        const p = eqParams({ grade: mGrade, lesson_vi: title });
        p.set('select', 'dang_vi'); p.set('limit', '10000');
        const rows = await supabaseGet<{ dang_vi: string }[]>('english_questions', p, true);
        rows.forEach((r) => { if (r.dang_vi) counts.set(r.dang_vi, (counts.get(r.dang_vi) ?? 0) + 1); });
      } else {
        const p = eqParams({ grade: mGrade, lesson: title });
        p.set('select', 'dang'); p.set('limit', '10000');
        const rows = await supabaseGet<{ dang: string }[]>('questions', p);
        rows.forEach((r) => { if (r.dang) counts.set(r.dang, (counts.get(r.dang) ?? 0) + 1); });
      }
      const list = [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
      setDangByLesson((prev) => ({ ...prev, [key]: list }));
    } catch { /* dạng list is optional */ }
  }

  async function loadScopedPool(): Promise<Question[]> {
    const lessonTitles = scopeMode === 'lesson'
      ? [...new Set(selectedLessons.map((l) => lessonTitle(l)).filter(Boolean))]
      : scopeMode === 'chapter'
        ? [...new Set(scopeLessons.filter((l) => selectedChapters.includes(baseChapter(l.name)) && !excludedLessons.includes(l.name)).map((l) => lessonTitle(l.name)).filter(Boolean))]
        : semester === 'all' ? [] : [...new Set(scopeLessons.filter((l) => semesterOfLesson(l.name, mGrade) === semester || semesterOfLesson(l.name, mGrade) === 'all').map((l) => lessonTitle(l.name)).filter(Boolean))];
    const cellNeed = (l: Level) => Math.max(300, levelNeed[l] * numCodes * 2);
    const dangPairs = scopeMode === 'lesson' ? Object.entries(selectedDangs).filter(([title, ds]) => ds.length && lessonTitles.includes(title)) : [];
    const dangUnion = [...new Set(dangPairs.flatMap(([, ds]) => ds))];
    const dangOk = (lesson: string, dang: string) => {
      if (!dangPairs.length) return true;
      const entry = dangPairs.find(([title]) => title === lesson);
      return !entry || entry[1].includes(dang);
    };
    if (examLang === 'en') {
      const cells = await Promise.all(LEVELS.flatMap((l) => QTYPES.map(async (qt) => {
        const p = eqParams({ grade: mGrade, level: l, qtype: qt });
        if (lessonTitles.length) p.set('lesson_vi', `in.(${lessonTitles.map((t) => `"${t.replace(/"/g, '')}"`).join(',')})`);
        if (dangUnion.length) p.set('dang_vi', `in.(${dangUnion.map((t) => `"${t.replace(/"/g, '')}"`).join(',')})`);
        const total = await supabaseCount('english_questions', p, true);
        const need = Math.min(total, cellNeed(l));
        if (!need) return [] as EnglishQuestion[];
        p.set('select', '*'); p.set('order', 'id.asc'); p.set('limit', String(need));
        p.set('offset', String(total > need ? Math.floor(Math.random() * (total - need)) : 0));
        return supabaseGet<EnglishQuestion[]>('english_questions', p, true);
      })));
      return cells.flat().filter((q) => dangOk(q.lesson_vi, q.dang_vi)).map((q) => ({ id: 900000000 + q.id, grade: q.grade, chapter: q.lesson_vi, lesson: q.lesson_vi, dang: q.dang, level: q.level as Level, qtype: q.qtype, content: q.problem, options: q.options ?? [], correct: q.answer, explanation: q.solution_en, points: 0 }));
    }
    const cells = await Promise.all(LEVELS.flatMap((l) => QTYPES.map(async (qt) => {
      const p = eqParams({ grade: mGrade, level: l, qtype: qt });
      if (lessonTitles.length) p.set('lesson', `in.(${lessonTitles.map((t) => `"${t.replace(/"/g, '')}"`).join(',')})`);
      if (dangUnion.length) p.set('dang', `in.(${dangUnion.map((t) => `"${t.replace(/"/g, '')}"`).join(',')})`);
      const total = await supabaseCount('questions', p);
      const need = Math.min(total, cellNeed(l));
      if (!need) return [] as Question[];
      p.set('select', '*'); p.set('order', 'id.asc'); p.set('limit', String(need));
      p.set('offset', String(total > need ? Math.floor(Math.random() * (total - need)) : 0));
      return supabaseGet<Question[]>('questions', p);
    })));
    return cells.flat().filter((q) => dangOk(q.lesson ?? '', q.dang ?? ''));
  }

  async function saveExamCodes(codes: GeneratedCode[], assignNow = false, auto = false): Promise<ExamRecord | null> {
    if (!codes.length) { if (!auto) setError('Hãy sinh mã đề trước.'); return null; }
    if (!session) { if (!auto) { setError('Hãy đăng nhập giáo viên trước khi lưu đề.'); setTab('assign'); } return null; }
    if (!canTeach) { if (!auto) setError('Tài khoản giáo viên cần full tính năng để lưu đề.'); return null; }
    const examRows = await supabaseInsert<ExamRecord[]>('exams', {
      title: examTitle.trim() || (en ? (mGrade === 13 ? 'University Entrance Math Exam' : `Grade ${mGrade} Math Exam`) : (mGrade === 13 ? 'Đề Ôn thi đại học' : `Đề Toán lớp ${mGrade}`)),
      grade: mGrade,
      scope_chapter: scopeMode === 'chapter' ? selectedChapters.join('; ') : scopeMode === 'lesson' ? [...new Set(selectedLessons.map((l) => baseChapter(l)))].join('; ') : '',
      scope_lesson: scopeMode === 'lesson' ? selectedLessons.join('; ') : scopeMode === 'chapter' ? scopeLessons.filter((l) => selectedChapters.includes(baseChapter(l.name)) && !excludedLessons.includes(l.name)).map((l) => l.name).join('; ') : '',
      matrix: { levelNeed, partNeed, partPoints, examLang },
      codes: codes.map((c) => ({ code: c.code, questionIds: c.questions.map((q) => q.id), questionPoints: c.questions.map((q) => Number(q.points || 0)), rawPoints: c.rawPoints })),
      duration_minutes: duration,
    }, true);
    const exam = examRows[0];
    if (!exam) return null;
    if (!assignNow) {
      await loadTeacherData();
      return exam;
    }
    const code = makeJoinCode();
    await supabaseInsert('assignments', {
      exam_id: exam.id,
      class_id: selectedClassId ? Number(selectedClassId) : null,
      join_code: code,
      title: exam.title,
      duration_minutes: duration,
      show_result: true,
      is_open: true,
    }, true);
    await loadTeacherData();
    setJoinCode(code);
    setMatrixMsg(`Đã giao bài. Mã vào làm bài: ${code}`);
    setTab('assign');
    return exam;
  }

  async function generateExam() {
    if (!isSupabaseConfigured) return;
    setLoading(true); setError(''); setMatrixMsg(''); setGenerated([]);
    try {
      const totalLevel = LEVELS.reduce((s, l) => s + levelNeed[l], 0);
      const totalPart = QTYPES.reduce((s, q) => s + partNeed[q], 0);
      if (totalLevel !== totalPart) {
        setMatrixMsg(`Tổng theo mức (${totalLevel}) phải bằng tổng theo phần (${totalPart}).`);
        return;
      }
      const badPart = QTYPES.find((q) => partNeed[q] > 0 && !(partPoints[q] > 0));
      if (badPart) {
        setMatrixMsg(`Thầy đặt điểm cho ${QTYPE_LABEL[badPart]} lớn hơn 0 nhé.`);
        return;
      }
      if (scopeMode === 'chapter' && !selectedChapters.length) { setMatrixMsg('Thầy tích ít nhất một chương nhé.'); return; }
      if (scopeMode === 'chapter' && !scopeLessons.some((l) => selectedChapters.includes(baseChapter(l.name)) && !excludedLessons.includes(l.name))) { setMatrixMsg('Thầy tích ít nhất một bài trong chương nhé.'); return; }
      if (scopeMode === 'lesson' && !selectedLessons.length) { setMatrixMsg('Thầy tích ít nhất một bài nhé.'); return; }
      const pool = await loadScopedPool();
      const buckets = {} as Record<Level, Record<QType, Question[]>>;
      for (const l of LEVELS) {
        buckets[l] = {} as Record<QType, Question[]>;
        for (const q of QTYPES) buckets[l][q] = shuffle(pool.filter((x) => x.level === l && x.qtype === q && x.content?.trim() && x.correct?.trim() && (q !== 'single' || (x.options?.length ?? 0) >= 2))).sort((a, b) => Number(Boolean(b.image_url)) - Number(Boolean(a.image_url)));
      }
      const codes: GeneratedCode[] = [];
      for (let c = 1; c <= numCodes; c++) {
        const capacity = {} as Record<Level, Record<QType, number>>;
        for (const l of LEVELS) {
          capacity[l] = {} as Record<QType, number>;
          for (const q of QTYPES) capacity[l][q] = buckets[l][q].length;
        }
        const cells = manualLevels ? solveCellsForLevels(levelNeed, partNeed, partPoints, capacity) : (solveTargetCells(partNeed, partPoints, capacity) ?? buildCellCounts(levelNeed, partNeed, capacity));
        if (!cells) {
          const shortages: string[] = [];
          for (const l of LEVELS) {
            const have = QTYPES.reduce((s, q) => s + buckets[l][q].length, 0);
            if (have < levelNeed[l]) shortages.push(`${l}: cần ${levelNeed[l]}, còn ${have}`);
          }
          for (const q of QTYPES) {
            const have = LEVELS.reduce((s, l) => s + buckets[l][q].length, 0);
            if (have < partNeed[q]) shortages.push(`${QTYPE_LABEL[q]}: cần ${partNeed[q]}, còn ${have}`);
          }
          setMatrixMsg(`Không đủ câu cho mã ${c}. ${shortages.length ? shortages.join('; ') : 'Ma trận mức × phần không khả thi với phạm vi đã chọn.'}`);
          return;
        }
        const qs: Question[] = [];
        const usedLessons = new Set<string>(); const usedDangs = new Set<string>();
        const lessonCounts = new Map<string, number>();
        const percentTargets = new Map<string, number>();
        { const entries = Object.entries(scopePercents).filter(([, v]) => v > 0); const sum = entries.reduce((a, [, v]) => a + v, 0);
          if (sum > 0) for (const [k, v] of entries) percentTargets.set(k, (v / sum) * totalPart); }
        const practical = /(thực tế|thực tiễn|một người|một học sinh|một cửa hàng|một công ty|một xưởng|một mảnh|một khu|một chiếc|một chiếc xe|một ô tô|một máy|một bể|một hồ|một tòa|một cây|một quả|một hộp|một túi|một lớp học|một trường|một gia đình|một nông|một vận động|một tàu|một máy bay|một vệ tinh|một quả bóng|một sân|một vườn|một ruộng|một ao|một giếng|một cầu|một tháp|một ngọn|một chiếc thang|mua|bán hàng|bán được|bán ra|mở bán|giá bán|giá tiền|giá vé|đơn giá|tiền|lãi|gửi ngân hàng|vay|dân số|tăng trưởng|nhiệt độ|vận tốc|quãng đường|thời gian đi|năng suất|sản lượng|doanh thu|chi phí|lợi nhuận)/i;
        for (const l of LEVELS) {
          for (const q of QTYPES) {
            for (let i = 0; i < cells[l][q]; i++) {
              const bucket = buckets[l][q];
              let best = bucket.length - 1; let bestScore = -Infinity;
              for (let j = 0; j < bucket.length; j++) {
                const x = bucket[j];
                let score = Math.random();
                if (x.image_url) score += 3;
                if (practical.test(x.content)) score += 3;
                if (/Có thể bỏ qua điều kiện của bài toán|Kết quả đúng là/.test(x.content)) score -= 100;
                if (!usedLessons.has(x.lesson ?? '')) score += 2;
                if (!usedDangs.has(`${x.lesson}|${x.dang}`)) score += 2;
                { const pKey = percentTargets.has(x.lesson ?? '') ? (x.lesson ?? '') : baseChapter(x.chapter ?? '');
                  const t = percentTargets.get(pKey);
                  if (t !== undefined) { const have = lessonCounts.get(pKey) ?? 0; score += Math.max(-6, Math.min(8, (t - have) * 2)); } }
                if (score > bestScore) { bestScore = score; best = j; }
              }
              const picked = bucket.splice(best, 1)[0];
              usedLessons.add(picked.lesson ?? ''); usedDangs.add(`${picked.lesson}|${picked.dang}`);
              { const pKey = percentTargets.has(picked.lesson ?? '') ? (picked.lesson ?? '') : baseChapter(picked.chapter ?? ''); lessonCounts.set(pKey, (lessonCounts.get(pKey) ?? 0) + 1); }
              qs.push({ ...picked, points: partNeed[q] > 0 ? partPoints[q] / partNeed[q] : 0 });
            }
          }
        }
        codes.push({ code: c, questions: qs, rawPoints: QTYPES.reduce((s, q) => s + (partNeed[q] > 0 ? partPoints[q] : 0), 0) });
      }
      setGenerated(codes);
      try { localStorage.setItem('toan-thpt-last-generated-exam', JSON.stringify({ savedAt: new Date().toISOString(), title: examTitle, grade: mGrade, duration, codes })); } catch { /* bỏ qua nếu bộ nhớ trình duyệt đầy */ }
      let saved: ExamRecord | null = null;
      try { saved = await saveExamCodes(codes, false, true); } catch (e) { saved = null; setError(e instanceof Error ? e.message : String(e)); }
      setMatrixMsg(saved ? `Đã sinh ${codes.length} mã, mỗi mã ${totalLevel} câu, không trùng câu giữa các mã. Đã tự động lưu đề “${saved.title}” vào mục Đề đã lưu.` : `Đã sinh ${codes.length} mã, mỗi mã ${totalLevel} câu, không trùng câu giữa các mã. Đề đã giữ tạm trên máy này; đăng nhập giáo viên full tính năng để tự động lưu vào Đề đã lưu.`);
      setTab('print');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally { setLoading(false); }
  }

  async function loadTeacherData() {
    if (!isSupabaseConfigured || !session) return;
    try {
      const p = new URLSearchParams({ select: '*', order: 'id.desc', limit: '100' });
      const [cs, ss, as, es] = await Promise.all([
        supabaseGet<ClassRecord[]>('classes', p, true),
        supabaseGet<StudentRecord[]>('students', p, true),
        supabaseGet<Assignment[]>('assignments', p, true),
        supabaseGet<ExamRecord[]>('exams', p, true),
      ]);
      setClasses(cs); setStudents(ss); setAssignments(as); setExams(es);
      if (!resultAssignmentId && as[0]) setResultAssignmentId(String(as[0].id));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function handleSignIn() {
    setLoading(true); setError('');
    try {
      const s = await signIn(email.trim(), password);
      localStorage.setItem('toan-thpt-last-active', String(Date.now()));
      setSession(s);
      setMatrixMsg('Đã đăng nhập.');
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  async function handleRecover() {
    if (!email.trim()) { setError('Nhập email rồi bấm Quên mật khẩu nhé.'); return; }
    try {
      const res = await fetch('/api/forgot-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim() }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (data.mode === 'temp_password') setMatrixMsg('Đã gửi mật khẩu tạm thời vào email. Đăng nhập bằng mật khẩu đó rồi đổi mật khẩu mới ngay nhé.');
      else if (data.mode === 'recovery_link') setMatrixMsg('Đã gửi email đặt lại mật khẩu. Kiểm tra hộp thư nhé.');
      else setMatrixMsg('Nếu email có tài khoản, hướng dẫn lấy lại mật khẩu đã được gửi vào hộp thư nhé.');
    } catch {
      try { await recoverPassword(email.trim()); setMatrixMsg('Đã gửi email đặt lại mật khẩu. Kiểm tra hộp thư nhé.'); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    }
  }

  async function handleForcedChangePassword() {
    if (!session?.access_token) { setError('Bạn đăng nhập trước rồi đổi mật khẩu nhé.'); return; }
    if (forcedPassword.length < 6) { setForcedPasswordMsg('Mật khẩu mới cần ít nhất 6 ký tự.'); return; }
    try {
      await updatePassword(session.access_token, forcedPassword);
      await supabaseRpc('clear_must_change_password', {}, true);
      setForcedPassword('');
      setPassword('');
      setProfile((prev) => (prev ? { ...prev, must_change_password: false } : prev));
      setMatrixMsg('Đã đổi mật khẩu mới. Lần đăng nhập sau dùng mật khẩu mới nhé.');
    } catch (e) { setForcedPasswordMsg(e instanceof Error ? e.message : String(e)); }
  }

  async function handleResend() {
    if (!email.trim()) { setError('Nhập email rồi bấm Gửi lại email xác nhận nhé.'); return; }
    try { await resendConfirmation(email.trim()); setMatrixMsg('Đã gửi lại email xác nhận tài khoản.'); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }

  async function handleNewPassword() {
    if (!recoveryToken || password.length < 6) { setError('Mật khẩu mới cần ít nhất 6 ký tự.'); return; }
    try { await updatePassword(recoveryToken, password); setRecoveryToken(''); signOut(); setSession(null); setProfile(null); setPassword(''); window.history.replaceState(null, '', window.location.pathname); setMatrixMsg('Đã đổi mật khẩu. Đăng nhập bằng mật khẩu mới nhé.'); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }

  async function handleChangePassword() {
    if (!session?.access_token) { setError('Bạn đăng nhập trước rồi đổi mật khẩu nhé.'); return; }
    if (password.length < 6) { setError('Mật khẩu mới cần ít nhất 6 ký tự.'); return; }
    try { await updatePassword(session.access_token, password); setPassword(''); setAccountMsg('Đã đổi mật khẩu. Lần đăng nhập sau dùng mật khẩu mới nhé.'); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }

  function exportUsersCsv() {
    downloadCsv('nguoi-dung-toan-thay-doi.csv', [
      ['Email', 'Vai trò', 'Ngày đăng ký', 'Full vĩnh viễn', 'Hạn full', 'Tiếng Anh', 'Muse AI', 'Giới hạn Muse/ngày', 'Token Muse còn', 'Token Muse đã dùng', 'Mã giới thiệu', 'Đã giới thiệu', 'IP gần nhất'],
      ...profiles.map((pr) => [pr.email, pr.role, pr.created_at, pr.full_access ? 'Có' : 'Không', pr.trial_ends_at, pr.english_access ? 'Có' : 'Không', pr.muse_ai_access ? 'Có' : 'Không', pr.muse_daily_limit ?? 20, pr.muse_token_balance ?? 0, pr.muse_tokens_used ?? 0, pr.referral_code ?? '', pr.referral_count ?? 0, pr.last_ip ?? '']),
    ]);
  }

  function exportPaymentsCsv() {
    downloadCsv('giao-dich-toan-thay-doi.csv', [
      ['Email', 'Số tiền', 'Sản phẩm', 'Token', 'Ngày gói', 'Trạng thái', 'Nhà cung cấp', 'Mã giao dịch', 'Thời gian', 'Số dư sau giao dịch'],
      ...paymentTransactions.map((tx) => [tx.email, tx.amount, paymentProductLabel(tx), tx.token_amount ?? 0, tx.package_days, tx.status, tx.provider, tx.transfer_code, tx.created_at, tx.balance_after ?? '']),
    ]);
  }

  async function handleSignUp() {
    setLoading(true); setError('');
    try {
      if (referralInput.trim()) localStorage.setItem('toan-thpt-referral-code', referralInput.trim().toUpperCase());
      const s = await signUp(email.trim(), password, authRole);
      if (s) { localStorage.setItem('toan-thpt-last-active', String(Date.now())); setSession(s); setMatrixMsg('Đã tạo tài khoản và đăng nhập.'); }
      else setMatrixMsg('Đã tạo tài khoản. Nếu Supabase yêu cầu xác nhận email, hãy xác nhận rồi đăng nhập.');
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  async function createClassAndStudents() {
    if (!session) { setError('Hãy đăng nhập giáo viên trước.'); return; }
    setLoading(true); setError('');
    try {
      const created = await supabaseInsert<ClassRecord[]>('classes', { name: className.trim(), grade: classGrade }, true);
      const cls = created[0];
      const names = studentNames.split('\n').map((x) => x.trim()).filter(Boolean);
      if (cls && names.length) await supabaseInsert('students', names.map((full_name) => ({ class_id: cls.id, full_name })), true);
      setClassName(''); setStudentNames('');
      await loadTeacherData();
      setMatrixMsg('Đã tạo lớp/học sinh.');
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  async function saveGeneratedAsAssignment(assignNow = true) {
    setLoading(true); setError('');
    try {
      const exam = await saveExamCodes(generated, assignNow, false);
      if (exam && !assignNow) setMatrixMsg(`Đã lưu đề “${exam.title}” vào mục Đề đã lưu.`);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }


  function restoreMatrixFromExam(exam: ExamRecord) {
    const m = exam.matrix as { levelNeed?: Record<Level, number>; partNeed?: Record<QType, number>; partPoints?: Record<QType, number> } | null;
    if (m?.levelNeed) setLevelNeed(m.levelNeed);
    if (m?.partNeed) setPartNeed(m.partNeed);
    if (m?.partPoints) setPartPoints(m.partPoints);
    if (exam.codes?.length) setNumCodes(exam.codes.length);
  }

  async function openSavedExam(exam: ExamRecord) {
    setLoading(true); setError('');
    try {
      const loaded: GeneratedCode[] = [];
      for (const c of exam.codes ?? []) {
        const qs = await loadQuestionsByIds(c.questionIds ?? [], c.questionPoints);
        loaded.push({ code: c.code, questions: qs, rawPoints: Number(c.rawPoints ?? 10) });
      }
      setGenerated(loaded);
      restoreMatrixFromExam(exam);
      setMGrade(exam.grade);
      setExamLang((exam.matrix as { examLang?: string } | null)?.examLang === 'en' ? 'en' : 'vi');
      setExamTitle(exam.title);
      setDuration(exam.duration_minutes ?? 45);
      setMatrixMsg(`Đã mở đề đã lưu “${exam.title}”.`);
      setTab('print');
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  async function assignSavedExam(exam: ExamRecord) {
    if (!session) { setError('Hãy đăng nhập giáo viên trước khi giao bài.'); return; }
    setLoading(true); setError('');
    try {
      const code = makeJoinCode();
      await supabaseInsert('assignments', { exam_id: exam.id, class_id: selectedClassId ? Number(selectedClassId) : null, join_code: code, title: exam.title, duration_minutes: exam.duration_minutes ?? duration, show_result: true, is_open: true }, true);
      await loadTeacherData();
      setJoinCode(code);
      setMatrixMsg(`Đã giao đề “${exam.title}”. Mã vào làm bài: ${code}`);
      setTab('assign');
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  async function deleteSavedExam(exam: ExamRecord) {
    if (!window.confirm(`Xóa đề đã lưu “${exam.title}”? Bài giao và kết quả của đề này cũng sẽ bị xóa.`)) return;
    setLoading(true); setError('');
    try {
      const p = eqParams({ exam_id: exam.id });
      await supabaseDelete('assignments', p, true);
      const ep = eqParams({ id: exam.id });
      await supabaseDelete('exams', ep, true);
      await loadTeacherData();
      setMatrixMsg(`Đã xóa đề “${exam.title}”.`);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  async function duplicateSavedExam(exam: ExamRecord) {
    if (!session) { setError('Hãy đăng nhập giáo viên trước khi nhân bản đề.'); return; }
    setLoading(true); setError('');
    try {
      await supabaseInsert('exams', {
        title: `${exam.title} (bản sao)`,
        grade: exam.grade,
        scope_chapter: exam.scope_chapter ?? '',
        scope_lesson: exam.scope_lesson ?? '',
        matrix: exam.matrix ?? {},
        codes: exam.codes ?? [],
        duration_minutes: exam.duration_minutes ?? 45,
      }, true);
      await loadTeacherData();
      setMatrixMsg(`Đã nhân bản đề “${exam.title}”.`);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  async function loadQuestionsByIds(ids: number[], savedPoints?: number[]): Promise<Question[]> {
    if (!ids.length) return [];
    const viIds = ids.filter((id) => id < 900000000);
    const enIds = ids.filter((id) => id >= 900000000).map((id) => id - 900000000);
    const byId = new Map<number, Question>();
    if (viIds.length) {
      const p = new URLSearchParams();
      p.set('select', '*');
      p.set('id', `in.(${viIds.join(',')})`);
      const rows = await supabaseGet<Question[]>('questions', p);
      for (const q of rows) byId.set(q.id, q);
    }
    if (enIds.length) {
      const p = new URLSearchParams();
      p.set('select', '*');
      p.set('id', `in.(${enIds.join(',')})`);
      const rows = await supabaseGet<EnglishQuestion[]>('english_questions', p, true).catch(() => [] as EnglishQuestion[]);
      for (const q of rows) byId.set(q.id + 900000000, { id: q.id + 900000000, grade: q.grade, chapter: q.lesson_vi, lesson: q.lesson_vi, dang: q.dang, level: q.level as Level, qtype: q.qtype, content: q.problem, options: q.options ?? [], correct: q.answer, explanation: q.solution_en, points: 0 });
    }
    // Gắn điểm theo đúng vị trí gốc: câu đã bị xóa khỏi kho không làm lệch điểm các câu còn lại.
    return ids.map((id, i) => { const q = byId.get(id); return q ? { ...q, points: Number(savedPoints?.[i] ?? q.points ?? 0) } : null; }).filter(Boolean) as Question[];
  }

  async function openCreatedExam(exam: ExamRecord) {
    setLoading(true); setError('');
    try {
      const loaded: GeneratedCode[] = [];
      for (const c of exam.codes ?? []) {
        const qs = await loadQuestionsByIds(c.questionIds ?? [], c.questionPoints);
        loaded.push({ code: c.code, questions: qs, rawPoints: Number(c.rawPoints ?? 10) });
      }
      setCreatedExam(exam);
      restoreMatrixFromExam(exam);
      setCreatedCodes(loaded);
      setCreatedCodeIdx(0);
      setGenerated(loaded);
      setExamLang((exam.matrix as { examLang?: string } | null)?.examLang === 'en' ? 'en' : 'vi');
      setMGrade(exam.grade);
      setExamTitle(exam.title);
      setDuration(exam.duration_minutes ?? 45);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  async function startTake() {
    setLoading(true); setError(''); setTakeResult(''); setAnswers({}); setTakeSubmitted(false); setTakeSecondsLeft(null);
    try {
      const p = eqParams({ join_code: joinCode.trim().toUpperCase() });
      p.set('select', '*');
      const as = await supabaseGet<Assignment[]>('assignments', p);
      const assignment = as[0];
      if (!assignment || !assignment.is_open) throw new Error('Mã giao bài không đúng hoặc bài đã đóng.');
      const ep = eqParams({ id: assignment.exam_id });
      ep.set('select', '*');
      const es = await supabaseGet<ExamRecord[]>('exams', ep);
      const exam = es[0];
      if (!exam) throw new Error('Không tìm thấy đề của bài giao này.');
      const nameKey = studentName.trim() || 'hoc-sinh';
      const hash = [...nameKey].reduce((s, ch) => s + ch.charCodeAt(0), 0);
      const idx = exam.codes.length ? hash % exam.codes.length : 0;
      setTakeAssignment(assignment); setTakeExam(exam); setTakeCodeIndex(idx);
      setTakeSecondsLeft(Math.max(1, Number(assignment.duration_minutes ?? exam.duration_minutes ?? 45)) * 60);
      const loaded = await loadQuestionsByIds(exam.codes[idx]?.questionIds ?? [], exam.codes[idx]?.questionPoints);
      setTakeQuestions(loaded);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  async function submitTake() {
    if (!takeAssignment || !takeExam || takeSubmitted) return;
    if (!studentName.trim()) { setError('Học sinh nhập họ tên trước khi nộp.'); return; }
    setLoading(true); setError('');
    try {
      let auto = 0;
      let pendingEssay = false;
      const detail: Record<string, unknown> = {};
      for (const q of takeQuestions) {
        const g = gradeQuestion(q, answers[String(q.id)]);
        auto += g.score;
        pendingEssay = pendingEssay || g.pending;
        detail[String(q.id)] = g;
      }
      const raw = takeQuestions.reduce((s, q) => s + Number(q.points || 0), 0);
      const scaled = raw > 0 ? (auto / raw) * 10 : 0;
      await supabaseInsert('submissions', {
        assignment_id: takeAssignment.id,
        student_name: studentName.trim(),
        class_name: takeClassName.trim(),
        code_index: takeCodeIndex,
        answers,
        score: auto,
        auto_score: auto,
        essay_score: pendingEssay ? null : 0,
        detail,
        status: pendingEssay ? 'waiting_essay' : 'graded',
      });
      setTakeSubmitted(true);
      setTakeResult(pendingEssay
        ? `Đã nộp. Điểm tự động tạm tính: ${auto.toFixed(2)}/${raw.toFixed(2)} (quy đổi ${scaled.toFixed(2)}/10). Phần tự luận chờ giáo viên chấm.`
        : `Đã nộp. Điểm: ${auto.toFixed(2)}/${raw.toFixed(2)} (quy đổi ${scaled.toFixed(2)}/10).`);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  useEffect(() => {
    if (takeSecondsLeft === null || takeSubmitted || !takeQuestions.length) return;
    if (takeSecondsLeft <= 0) {
      if (studentName.trim()) void submitTake();
      else setError('Đã hết thời gian làm bài. Học sinh nhập họ tên rồi bấm Nộp bài ngay nhé.');
      return;
    }
    const t = window.setTimeout(() => setTakeSecondsLeft((v) => (v === null ? v : v - 1)), 1000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [takeSecondsLeft, takeSubmitted, takeQuestions.length]);

  async function loadSubmissions(assignmentId = resultAssignmentId) {
    if (!session || !assignmentId) return;
    setLoading(true); setError('');
    try {
      const p = eqParams({ assignment_id: Number(assignmentId) });
      p.set('select', '*');
      p.set('order', 'submitted_at.desc');
      p.set('limit', '300');
      setSubmissions(await supabaseGet<Submission[]>('submissions', p, true));
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  async function gradeEssay(sub: Submission) {
    const essay = Number(essayScores[String(sub.id)] ?? sub.essay_score ?? 0);
    if (!Number.isFinite(essay) || essay < 0) { setError('Điểm tự luận phải là số không âm.'); return; }
    const auto = Number(sub.auto_score ?? sub.score ?? 0);
    setLoading(true); setError('');
    try {
      await supabaseUpdate('submissions', eqParams({ id: sub.id }), {
        essay_score: essay,
        score: auto + essay,
        status: 'graded',
        graded_at: new Date().toISOString(),
      }, true);
      await loadSubmissions();
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  function exportResultsCsv() {
    const rows = [['Họ tên', 'Lớp', 'Mã đề', 'Điểm', 'Điểm tự động', 'Điểm tự luận', 'Trạng thái', 'Thời gian nộp']];
    for (const s of submissions) rows.push([s.student_name, s.class_name ?? '', String(s.code_index + 1), String(s.score ?? ''), String(s.auto_score ?? ''), String(s.essay_score ?? ''), s.status ?? '', s.submitted_at ?? '']);
    downloadCsv('ket-qua.csv', rows);
  }

  function partPointsOf(qs: Question[]): number {
    return qs.reduce((s, q) => s + Number(q.points || 0), 0);
  }

  async function imageToPng(dataUri: string): Promise<{ data: Uint8Array; w: number; h: number } | null> {
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error('img')); img.src = dataUri; });
      const scale = Math.min(3, Math.max(1, 900 / Math.max(1, img.naturalWidth)));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) return null;
      return { data: new Uint8Array(await blob.arrayBuffer()), w: img.naturalWidth, h: img.naturalHeight };
    } catch { return null; }
  }

  async function examDocxBlob(kind: 'de' | 'dapan' = 'de'): Promise<Blob> {
    const enc = new TextEncoder();
    const run = (text: string, bold = false, size = 24) => `<w:r><w:rPr>${bold ? '<w:b/>' : ''}<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="${size}"/></w:rPr><w:t xml:space="preserve">${xmlEscape(text)}</w:t></w:r>`;
    const richRuns = (text: string, bold = false, size = 24): string => {
      const parts = String(text ?? '').split(/(\$\$[\s\S]*?\$\$|\$[^$]*\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])/g);
      return parts.map((p) => {
        if (/^\$\$[\s\S]*\$\$$/.test(p)) return `<m:oMath>${latexToOmml(p.slice(2, -2))}</m:oMath>`;
        if (/^\$[^$]*\$$/.test(p)) return `<m:oMath>${latexToOmml(p.slice(1, -1))}</m:oMath>`;
        if (/^\\\([\s\S]*\\\)$/.test(p)) return `<m:oMath>${latexToOmml(p.slice(2, -2))}</m:oMath>`;
        if (/^\\\[[\s\S]*\\\]$/.test(p)) return `<m:oMath>${latexToOmml(p.slice(2, -2))}</m:oMath>`;
        return p ? run(p, bold, size) : '';
      }).join('');
    };
    const para = (text: string, opts: { bold?: boolean; size?: number; align?: string; indent?: number; before?: number; after?: number; rich?: boolean } = {}) => `<w:p><w:pPr>${opts.align ? `<w:jc w:val="${opts.align}"/>` : ''}${opts.indent ? `<w:ind w:left="${opts.indent}"/>` : ''}<w:spacing w:before="${opts.before ?? 0}" w:after="${opts.after ?? 60}" w:line="312" w:lineRule="auto"/></w:pPr>${opts.rich ? richRuns(text, opts.bold, opts.size ?? 24) : run(text, opts.bold, opts.size ?? 24)}</w:p>`;
    const body: string[] = [];
    const media: { name: string; data: Uint8Array }[] = [];
    const imgRel = new Map<string, { rid: string; cx: number; cy: number }>();
    for (const code of generated) for (const q of code.questions) {
      if (!q.image_url || imgRel.has(q.image_url)) continue;
      const png = await imageToPng(q.image_url);
      if (!png) continue;
      const idx = media.length + 1;
      media.push({ name: `word/media/image${idx}.png`, data: png.data });
      const maxCx = 3657600; // 4 inch
      const cx = Math.min(maxCx, Math.max(914400, png.w * 9525));
      imgRel.set(q.image_url, { rid: `rIdImg${idx}`, cx: Math.round(cx), cy: Math.round(cx * (png.h / Math.max(1, png.w))) });
    }
    const imgPara = (q: Question) => {
      const rel = q.image_url ? imgRel.get(q.image_url) : undefined;
      if (!rel) return '';
      return `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="40" w:after="80"/></w:pPr><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${rel.cx}" cy="${rel.cy}"/><wp:docPr id="${rel.rid.replace('rIdImg', '')}" name="Figure"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="figure.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rel.rid}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${rel.cx}" cy="${rel.cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
    };
    generated.forEach((code, ci) => {
      if (ci > 0) body.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
      body.push(para(en ? `${kind === 'dapan' ? 'ANSWER KEY — ' : ''}GRADE ${mGrade} MATH EXAM — CODE ${String(code.code).padStart(2, '0')}` : `${kind === 'dapan' ? 'ĐÁP ÁN ĐỀ' : 'ĐỀ'} TOÁN LỚP ${mGrade} — MÃ ĐỀ ${String(code.code).padStart(2, '0')}`, { bold: true, size: 28, align: 'center', after: 40 }));
      body.push(para(en ? `Time: ${duration} minutes · Total score: ${fmtPts(code.rawPoints, true)} points · ${examDateTime(true)}` : `Thời gian: ${duration} phút · Tổng điểm: ${fmtPoints(code.rawPoints)} điểm · ${examDateTime()}`, { align: 'center', after: 120 }));
      for (const qt of QTYPES) {
        const qs = code.questions.filter((q) => q.qtype === qt);
        if (!qs.length) continue;
        body.push(para(en ? `${QTYPE_LABEL_EN[qt]} (${fmtPts(partPointsOf(qs), true)} points)` : `${QTYPE_LABEL[qt]} (${fmtPoints(partPointsOf(qs))} điểm)`, { bold: true, before: 120, after: 80 }));
        qs.forEach((q, i) => {
          body.push(para(`${en ? 'Question' : 'Câu'} ${i + 1}. ${stripSourcePrefix(q.content)}`, { after: 40, rich: true }));
          const fig = imgPara(q); if (fig) body.push(fig);
          const docxOpts = (q.options ?? []).map((op, oi) => q.qtype === 'tf' ? `${'abcd'[oi] ?? oi + 1}) ${stripOptionPrefix(op)}` : `${'ABCD'[oi] ?? oi + 1}. ${stripOptionPrefix(op)}`);
          const docxLayout = q.qtype === 'tf' ? 1 : optionLayout(q.options ?? []);
          if (docxLayout === 4) body.push(para(docxOpts.join('        '), { indent: 360, after: 20, rich: true }));
          else if (docxLayout === 2) { body.push(para(docxOpts.slice(0, 2).join('        '), { indent: 360, after: 20, rich: true })); body.push(para(docxOpts.slice(2).join('        '), { indent: 360, after: 20, rich: true })); }
          else docxOpts.forEach((op) => body.push(para(op, { indent: 360, after: 20, rich: true })));
          if (kind === 'dapan') {
            body.push(para(`${en ? 'Answer' : 'Đáp án'}: ${q.correct}`, { bold: true, indent: 360, after: 20, rich: true }));
            if (q.explanation) body.push(para(`${en ? 'Solution' : 'Lời giải'}: ${q.explanation}`, { indent: 360, after: 80, rich: true }));
          }
        });
      }
    });
    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><w:body>${body.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>`;
    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="24"/></w:rPr></w:style></w:styles>`;
    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;
    const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
    const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${media.map((m, i) => `<Relationship Id="rIdImg${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image${i + 1}.png"/>`).join('')}</Relationships>`;
    return zipStore([
      { name: '[Content_Types].xml', data: enc.encode(contentTypes) },
      { name: '_rels/.rels', data: enc.encode(rels) },
      { name: 'word/document.xml', data: enc.encode(documentXml) },
      { name: 'word/styles.xml', data: enc.encode(stylesXml) },
      { name: 'word/_rels/document.xml.rels', data: enc.encode(docRels) },
      ...media,
    ]);
  }

  async function exportDocx(kind: 'de' | 'dapan' = 'de') {
    downloadBlob(en ? (kind === 'dapan' ? 'answer-key.docx' : 'math-exam.docx') : (kind === 'dapan' ? 'dap-an.docx' : 'de-toan.docx'), await examDocxBlob(kind));
  }

  function matrixExportData() {
    const cap = {} as Record<Level, Record<QType, number>>;
    for (const l of LEVELS) { cap[l] = {} as Record<QType, number>; for (const q of QTYPES) cap[l][q] = 999; }
    // Đã sinh đề thì ma trận/đặc tả xuất file phải khớp đề thật (mã 1), không tính lại
    // theo kế hoạch vì kho câu có thể đã ép phân bổ mức × phần khác kế hoạch.
    const actual = generated[0]?.questions ?? [];
    let cells = manualLevels ? solveCellsForLevels(levelNeed, partNeed, partPoints, cap) : (solveTargetCells(partNeed, partPoints, cap) ?? buildCellCounts(levelNeed, partNeed, cap));
    if (actual.length) {
      cells = {} as Record<Level, Record<QType, number>>;
      for (const l of LEVELS) { cells[l] = {} as Record<QType, number>; for (const q of QTYPES) cells[l][q] = actual.filter((x) => x.level === l && x.qtype === q).length; }
    }
    const groups: { key: string; label: string; levels: Level[] }[] = [{ key: 'B', label: en ? 'Knowing' : 'Biết', levels: ['NB'] }, { key: 'H', label: en ? 'Understanding' : 'Hiểu', levels: ['TH'] }, { key: 'VD', label: en ? 'Applying' : 'VD', levels: ['VD', 'VDC'] }];
    const lessonsAll = scopeLessons.filter((l) => scopeMode === 'all' ? (semester === 'all' || semesterOfLesson(l.name, mGrade) === semester || semesterOfLesson(l.name, mGrade) === 'all') : (scopeMode === 'chapter' ? (selectedChapters.includes(baseChapter(l.name)) && !excludedLessons.includes(l.name)) : selectedLessons.includes(l.name)));
    const lessons = lessonsAll.length ? lessonsAll : [{ name: lessonTitle(mLesson) || `Toàn khối ${mGrade}`, count: 0 }];
    const dist: Record<string, number>[] = lessons.map(() => ({}));
    if (actual.length) {
      for (const x of actual) {
        const g = groups.find((gr) => gr.levels.includes(x.level));
        const idx = lessons.findIndex((l) => (lessonTitle(l.name) || l.name) === (lessonTitle(x.lesson || x.chapter) || x.lesson || x.chapter));
        if (g && idx >= 0) dist[idx][`${x.qtype}|${g.key}`] = (dist[idx][`${x.qtype}|${g.key}`] ?? 0) + 1;
      }
    } else if (cells) { const weights = lessons.map((l) => lessonPeriods[lessonTitle(l.name) || l.name] ?? 1); for (const q of QTYPES) { for (const g of groups) { const total = g.levels.reduce((a, l) => a + cells[l][q], 0); const alloc = distributeByWeights(total, weights); alloc.forEach((v, idx) => { if (v > 0) dist[idx][`${q}|${g.key}`] = v; }); } } }
    const totalPts = QTYPES.reduce((a, q) => a + (partNeed[q] > 0 ? partPoints[q] : 0), 0);
    const ptsOf = (i: number, q: QType, gk: string) => (partNeed[q] > 0 ? (dist[i][`${q}|${gk}`] ?? 0) * (partPoints[q] / partNeed[q]) : 0);
    const pct = (v: number) => `${(totalPts > 0 ? (v / totalPts) * 100 : 0).toFixed(1).replace('.', en ? '.' : ',')}%`;
    return { cells, groups, lessons, dist, totalPts, ptsOf, pct };
  }

  type DocxCell = string | { t: string; bold?: boolean; italic?: boolean; shade?: string; color?: string; align?: string };
  function tableDocxBlob(title: string, rows: DocxCell[][], extra: { title: string; rows: DocxCell[][] }[] = []): Blob {
    const enc = new TextEncoder();
    const run = (text: string, o: { bold?: boolean; italic?: boolean; color?: string } = {}) => `<w:r><w:rPr>${o.bold ? '<w:b/>' : ''}${o.italic ? '<w:i/>' : ''}${o.color ? `<w:color w:val="${o.color}"/>` : ''}<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${xmlEscape(text)}</w:t></w:r>`;
    const para = (text: string, bold = false, align = '') => `<w:p><w:pPr>${align ? `<w:jc w:val="${align}"/>` : ''}<w:spacing w:after="40"/></w:pPr>${run(text, { bold })}</w:p>`;
    const cell = (c: DocxCell, header = false) => {
      const o = typeof c === 'string' ? { t: c } : c;
      const lines = String(o.t ?? '').split('\n');
      const paras = lines.map((ln) => `<w:p><w:pPr><w:jc w:val="${o.align ?? 'center'}"/><w:spacing w:after="20"/></w:pPr>${run(ln, { bold: header || o.bold, italic: o.italic, color: o.color })}</w:p>`).join('');
      return `<w:tc><w:tcPr>${o.shade ? `<w:shd w:val="clear" w:fill="${o.shade}"/>` : ''}<w:tcBorders><w:top w:val="single" w:sz="4"/><w:left w:val="single" w:sz="4"/><w:bottom w:val="single" w:sz="4"/><w:right w:val="single" w:sz="4"/></w:tcBorders><w:vAlign w:val="center"/></w:tcPr>${paras}</w:tc>`;
    };
    const makeTable = (rs: DocxCell[][]) => rs.length ? `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/></w:tblPr>${rs.map((r, i) => `<w:tr>${r.map((c) => cell(c, i < 2)).join('')}</w:tr>`).join('')}</w:tbl>` : '';
    const table = makeTable(rows) + extra.map((e) => para(e.title, true, 'center') + makeTable(e.rows)).join('');
    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${para(title, true, 'center')}${table}<w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720"/></w:sectPr></w:body></w:document>`;
    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="22"/></w:rPr></w:style></w:styles>`;
    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;
    const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
    const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
    return zipStore([{ name: '[Content_Types].xml', data: enc.encode(contentTypes) }, { name: '_rels/.rels', data: enc.encode(rels) }, { name: 'word/document.xml', data: enc.encode(documentXml) }, { name: 'word/styles.xml', data: enc.encode(stylesXml) }, { name: 'word/_rels/document.xml.rels', data: enc.encode(docRels) }]);
  }

  function questionLevelDetailRows(): string[][] {
    const levelName: Record<string, string> = en ? { NB: 'NB (Knowing)', TH: 'TH (Understanding)', VD: 'VD (Applying)', VDC: 'VDC (Advanced applying)' } : { NB: 'NB (Nhận biết)', TH: 'TH (Thông hiểu)', VD: 'VD (Vận dụng)', VDC: 'VDC (Vận dụng cao)' };
    const partName: Record<QType, string> = en ? { single: 'Part I. Multiple choice', tf: 'Part II. True/False', short: 'Part III. Short answer', essay: 'Part IV. Free response' } : { single: 'Phần I. Trắc nghiệm nhiều lựa chọn', tf: 'Phần II. Đúng/Sai', short: 'Phần III. Trả lời ngắn', essay: 'Phần IV. Tự luận' };
    const rows: string[][] = [en ? ['Exam code', 'Part', 'Question', 'Level', 'Lesson', 'Type'] : ['Mã đề', 'Phần', 'Câu', 'Mức độ', 'Bài', 'Dạng']];
    for (const code of generated) {
      for (const qt of QTYPES) {
        code.questions.filter((q) => q.qtype === qt).forEach((q, i) => {
          rows.push([String(code.code).padStart(2, '0'), partName[qt], `${en ? 'Question' : 'Câu'} ${i + 1}`, levelName[q.level] ?? q.level, en ? lessonEnName(q.lesson || q.chapter) : (lessonTitle(q.lesson || q.chapter) || q.lesson || q.chapter), q.dang || '']);
        });
      }
    }
    if (rows.length === 1) rows.push([en ? 'Generate exam codes first to list each question level.' : 'Hãy sinh mã đề trước để liệt kê mức độ từng câu.', '', '', '', '', '']);
    return rows;
  }

  // Y nguyên mẫu thầy gửi: DT1 Biết/Hiểu; DT2 Biết/Hiểu/VD; DT3 Hiểu/VD; Tự luận Hiểu/VD.
  const DT_COLS: { q: QType; label: string; shade: string; groups: string[] }[] = [
    { q: 'single', label: 'DT1', shade: 'E2EFDA', groups: ['B', 'H'] },
    { q: 'tf', label: 'DT2', shade: 'DDEBF7', groups: ['B', 'H', 'VD'] },
    { q: 'short', label: 'DT3', shade: 'FFF2CC', groups: ['H', 'VD'] },
    { q: 'essay', label: en ? 'Free response' : 'Tự luận', shade: 'F2F2F2', groups: ['H', 'VD'] },
  ];
  const groupLabel = (g: string) => en ? (g === 'B' ? 'Knowing' : g === 'H' ? 'Understanding' : 'Applying') : (g === 'B' ? 'Biết' : g === 'H' ? 'Hiểu' : 'VD');
  const groupLevels = (g: string): Level[] => g === 'B' ? ['NB'] : g === 'H' ? ['TH'] : ['VD', 'VDC'];

  function codesInCell(lessonName: string, qt: QType, groupKey: string): string {
    const code = generated[0];
    if (!code) return '';
    const levels = groupLevels(groupKey);
    const out: string[] = [];
    code.questions.filter((q) => q.qtype === qt).forEach((q, i) => {
      const qLesson = lessonTitle(q.lesson || q.chapter) || q.lesson || q.chapter;
      const lName = lessonTitle(lessonName) || lessonName;
      if (qLesson === lName && levels.includes(q.level)) out.push(qt === 'tf' ? `C${i + 1}a\nC${i + 1}b\nC${i + 1}c\nC${i + 1}d` : `C${i + 1}`);
    });
    return out.join('\n');
  }

  function dtFooterRows(withTotal: boolean): DocxCell[][] {
    const { cells, groups, pct } = matrixExportData();
    const lenh = DT_COLS.flatMap((d) => d.groups.map((g) => ({ t: String((cells ? groupLevels(g).reduce((a, l) => a + cells[l][d.q], 0) : 0) * (d.q === 'tf' ? 4 : 1) || ''), bold: true, shade: d.shade })));
    const diem = DT_COLS.flatMap((d) => d.groups.map((g) => ({ t: fmtPts(partNeed[d.q] > 0 && cells ? groupLevels(g).reduce((b, l) => b + cells[l][d.q], 0) * (partPoints[d.q] / partNeed[d.q]) : 0, en), bold: true, shade: d.shade })));
    const groupPts = groups.map((g) => QTYPES.reduce((a, q) => a + (partNeed[q] > 0 && cells ? g.levels.reduce((b, l) => b + cells[l][q], 0) * (partPoints[q] / partNeed[q]) : 0), 0));
    const totalLenh = groups.map((g) => String(QTYPES.reduce((a, q) => a + (cells ? g.levels.reduce((b, l) => b + cells[l][q], 0) : 0) * (q === 'tf' ? 4 : 1), 0)));
    const tiLe: DocxCell[] = DT_COLS.flatMap((d) => d.groups.map((g, gi) => ({ t: gi === 0 ? pct(partPoints[d.q]).replace('%', '') : '', bold: true, shade: 'FFFF00' })));
    if (withTotal) {
      return [
        [{ t: '', }, { t: en ? 'Total prompts' : 'Tổng số lệnh hỏi', bold: true }, '', ...lenh, ...totalLenh.map((t) => ({ t, bold: true })), ''],
        ['', { t: en ? 'Total score' : 'Tổng điểm', bold: true }, '', ...diem, ...groupPts.map((v) => ({ t: fmtPts(v, en), bold: true })), { t: fmtPts(groupPts.reduce((a, b) => a + b, 0), en), bold: true }],
        ['', { t: en ? 'Percentage' : 'Tỉ lệ %', bold: true, shade: 'FFFF00' }, { t: '', shade: 'FFFF00' }, ...tiLe, { t: pct(groupPts[0] + groupPts[1]).replace('%', ''), bold: true, shade: 'FFFF00' }, { t: '', shade: 'FFFF00' }, { t: pct(groupPts[2]).replace('%', ''), bold: true, shade: 'FFFF00' }, { t: '100', bold: true, shade: 'FFFF00' }],
      ];
    }
    return [
      ['', '', '', { t: en ? 'Total prompts' : 'Tổng số lệnh hỏi', bold: true }, ...lenh],
      ['', '', '', { t: en ? 'Total score' : 'Tổng điểm', bold: true }, ...diem],
      ['', '', '', { t: en ? 'Percentage' : 'Tỉ lệ %', bold: true, shade: 'FFFF00' }, ...tiLe],
    ];
  }

  function matrixDocxBlob(): Blob {
    const { groups, lessons, dist, ptsOf, pct } = matrixExportData();
    const rows: DocxCell[][] = [
      [{ t: en ? 'No.' : 'TT', bold: true }, { t: en ? 'Chapter/Topic' : 'Chương/\nChủ đề', bold: true }, { t: en ? 'Content' : 'Nội dung', bold: true }, ...DT_COLS.flatMap((d) => d.groups.map((g, gi) => ({ t: gi === 0 ? (en ? 'Assessment level' : 'Mức độ đánh giá') : '', bold: true }))), { t: en ? 'Total' : 'Tổng', bold: true }, '', '', { t: en ? 'Ratio' : 'Tỉ lệ', bold: true }],
      ['', '', '', ...DT_COLS.flatMap((d) => d.groups.map((g, gi) => ({ t: gi === 0 ? d.label : '', bold: true, shade: d.shade }))), '', '', '', ''],
      ['', '', '', ...DT_COLS.flatMap((d) => d.groups.map((g) => ({ t: groupLabel(g), bold: true, shade: d.shade }))), ...groups.map((g) => ({ t: groupLabel(g.key), bold: true })), ''],
    ];
    const chapters: { name: string; idx: number[] }[] = [];
    lessons.forEach((l, i) => { const ch = baseChapter(l.name) || l.name; const f = chapters.find((c) => c.name === ch); if (f) f.idx.push(i); else chapters.push({ name: ch, idx: [i] }); });
    chapters.forEach((ch, ci) => ch.idx.forEach((i, ri) => {
      const l = lessons[i];
      const lp = QTYPES.reduce((a, q) => a + groups.reduce((b, g) => b + ptsOf(i, q, g.key), 0), 0);
      const cellVals = DT_COLS.flatMap((d) => d.groups.map((g) => ({ t: generated.length ? codesInCell(l.name, d.q, g) : String(dist[i][`${d.q}|${g}`] || ''), shade: d.shade })));
      const totals = groups.map((g) => ({ t: String(QTYPES.reduce((a, q) => a + (dist[i][`${q}|${g.key}`] ?? 0) * (q === 'tf' ? 4 : 1), 0) || ''), bold: true }));
      rows.push([
        { t: ri === 0 ? String(ci + 1) : '', bold: true },
        { t: ri === 0 ? (en ? lessonEnName(ch.name) : ch.name) : '', bold: true },
        { t: en ? lessonEnName(l.name) : (lessonTitle(l.name) || l.name), italic: true },
        ...cellVals, ...totals, pct(lp),
      ]);
    }));
    rows.push(...dtFooterRows(true));
    const perQ = (q: QType) => partNeed[q] > 0 ? fmtPts(partPoints[q] / partNeed[q], en) : '0';
    const note = en
      ? `Note: DT1 (multiple choice): ${perQ('single')} points/question; DT2 (true/false): ${fmtPts(partNeed.tf > 0 ? partPoints.tf / partNeed.tf / 4 : 0, true)} points/statement; DT3 (short answer): ${perQ('short')} points/question; Free response: ${perQ('essay')} points/question.`
      : `Lưu ý: DT1 (Trắc nghiệm bốn lựa chọn): ${perQ('single')} điểm/câu; DT2 (Trắc nghiệm Đúng/Sai): ${fmtPts(partNeed.tf > 0 ? partPoints.tf / partNeed.tf / 4 : 0, false)} điểm/ý; DT3 (Trắc nghiệm trả lời ngắn): ${perQ('short')} điểm/câu; Tự luận: ${perQ('essay')} điểm/câu.`;
    const title = en ? `I. EXAM MATRIX — GRADE ${mGrade} MATHEMATICS (Time: ${duration} minutes)` : `I. MA TRẬN ĐỀ KIỂM TRA\nMÔN TOÁN – LỚP ${mGrade} (Thời gian: ${duration} phút)`;
    return tableDocxBlob(title, rows, [{ title: note, rows: [] }, { title: en ? 'QUESTION LEVELS BY EXAM CODE' : 'MỨC ĐỘ TỪNG CÂU THEO MÃ ĐỀ', rows: questionLevelDetailRows() }]);
  }

  function specDocxBlob(): Blob {
    const { groups, lessons, dist } = matrixExportData();
    const yeuCau: Record<string, string> = en ? { B: 'Knowing: recognize the basic concepts, definitions and properties of the content.', H: 'Understanding: understand and directly apply knowledge and properties to familiar problems.', VD: 'Applying: apply knowledge to solve problems, including real-life problems.' } : { B: 'Nhận biết: nhận biết được các khái niệm, định nghĩa, tính chất cơ bản của nội dung.', H: 'Thông hiểu: hiểu và áp dụng trực tiếp kiến thức, tính chất vào bài toán quen thuộc.', VD: 'Vận dụng: vận dụng kiến thức để giải quyết bài toán, kể cả bài toán thực tiễn.' };
    const rows: DocxCell[][] = [
      [{ t: 'TT', bold: true }, { t: en ? 'Chapter/Topic' : 'Chương/\nChủ đề', bold: true }, { t: en ? 'Content' : 'Nội dung', bold: true }, { t: en ? 'Learning outcomes' : 'Yêu cầu cần đạt', bold: true }, ...DT_COLS.flatMap((d) => d.groups.map((g, gi) => ({ t: gi === 0 ? (en ? 'Questions by level' : 'Số câu hỏi ở các mức độ đánh giá') : '', bold: true })))],
      ['', '', '', '', ...DT_COLS.flatMap((d) => d.groups.map((g, gi) => ({ t: gi === 0 ? d.label : '', bold: true, shade: d.shade })))],
      ['', '', '', '', ...DT_COLS.flatMap((d) => d.groups.map((g) => ({ t: groupLabel(g), bold: true, shade: d.shade })))],
    ];
    const chapters: { name: string; idx: number[] }[] = [];
    lessons.forEach((l, i) => { const ch = baseChapter(l.name) || l.name; const f = chapters.find((c) => c.name === ch); if (f) f.idx.push(i); else chapters.push({ name: ch, idx: [i] }); });
    chapters.forEach((ch, ci) => ch.idx.forEach((i, ri) => {
      const l = lessons[i];
      rows.push([
        { t: ri === 0 ? String(ci + 1) : '', bold: true },
        { t: ri === 0 ? (en ? lessonEnName(ch.name) : ch.name) : '', bold: true },
        { t: en ? lessonEnName(l.name) : (lessonTitle(l.name) || l.name), italic: true },
        { t: groups.filter((g) => QTYPES.some((q) => (dist[i][`${q}|${g.key}`] ?? 0) > 0)).map((g) => yeuCau[g.key]).join('\n'), align: 'left' },
        ...DT_COLS.flatMap((d) => d.groups.map((g) => ({ t: String((dist[i][`${d.q}|${g}`] ?? 0) * (d.q === 'tf' ? 4 : 1) || ''), shade: d.shade }))),
      ]);
    }));
    rows.push(...dtFooterRows(false));
    const title = en ? `II. EXAM SPECIFICATION — GRADE ${mGrade} MATHEMATICS` : `II. BẢN ĐẶC TẢ MA TRẬN ĐỀ KIỂM TRA MÔN TOÁN - LỚP ${mGrade}`;
    return tableDocxBlob(title, rows, [{ title: en ? 'QUESTION LEVELS BY EXAM CODE' : 'MỨC ĐỘ TỪNG CÂU THEO MÃ ĐỀ', rows: questionLevelDetailRows() }]);
  }

  async function downloadExamBundle() {
    if (!generated.length) { setMatrixMsg('Hãy sinh mã đề trước khi tải bộ đề.'); return; }
    setMatrixMsg('Đang tạo bộ đề gồm đề, ma trận và bảng đặc tả...');
    const builders = en ? [
      { name: 'exam-matrix.docx', label: 'exam matrix', make: () => matrixDocxBlob() },
      { name: 'specification.docx', label: 'specification', make: () => specDocxBlob() },
      { name: 'math-exam.docx', label: 'exam', make: async () => examDocxBlob('de') },
    ] : [
      { name: 'ma-tran-de.docx', label: 'ma trận', make: () => matrixDocxBlob() },
      { name: 'bang-dac-ta.docx', label: 'bảng đặc tả', make: () => specDocxBlob() },
      { name: 'de-toan.docx', label: 'đề', make: async () => examDocxBlob('de') },
    ];
    const entries: { name: string; data: Uint8Array }[] = [];
    const failed: string[] = [];
    for (const b of builders) {
      try { entries.push({ name: b.name, data: new Uint8Array(await (await b.make()).arrayBuffer()) }); }
      catch (e) { failed.push(`${b.label}: ${e instanceof Error ? e.message : String(e)}`); }
    }
    if (!entries.length) { setMatrixMsg(`Chưa tải được bộ đề: ${failed.join('; ')}`); return; }
    downloadBlob(en ? 'math-exam-bundle.zip' : 'bo-de-ma-tran-dac-ta.zip', zipStore(entries, 'application/zip'));
    setMatrixMsg(failed.length ? `Đã tải ${entries.length}/3 file; phần lỗi: ${failed.join('; ')}` : 'Đã tải bộ đề gồm đề, ma trận và bảng đặc tả.');
  }

  function downloadMatrixOnly() {
    try { downloadBlob(en ? 'exam-matrix.docx' : 'ma-tran-de.docx', matrixDocxBlob()); setMatrixMsg(en ? 'Exam matrix downloaded.' : 'Đã tải ma trận đề.'); }
    catch (e) { setMatrixMsg(`Chưa tải được ma trận: ${e instanceof Error ? e.message : String(e)}`); }
  }

  function downloadSpecOnly() {
    try { downloadBlob(en ? 'specification.docx' : 'bang-dac-ta.docx', specDocxBlob()); setMatrixMsg(en ? 'Specification downloaded.' : 'Đã tải bảng đặc tả.'); }
    catch (e) { setMatrixMsg(`Chưa tải được bảng đặc tả: ${e instanceof Error ? e.message : String(e)}`); }
  }

  function exportLatex(kind: 'de' | 'dapan' = 'de') {
    const lines: string[] = [
      en ? '% Compile with XeLaTeX or LuaLaTeX' : '% Biên dịch bằng XeLaTeX hoặc LuaLaTeX',
      '\\documentclass[12pt,a4paper]{article}',
      '\\usepackage[margin=2cm]{geometry}',
      '\\usepackage{fontspec}',
      '\\setmainfont{Times New Roman}',
      '\\usepackage{amsmath,amssymb}',
      '\\usepackage{enumitem}',
      '\\setlength{\\parskip}{4pt}',
      '\\setlength{\\parindent}{0pt}',
      '\\begin{document}',
    ];
    generated.forEach((code, ci) => {
      if (ci > 0) lines.push('\\newpage');
      lines.push(en ? `\\begin{center}\\textbf{\\large ${kind === 'dapan' ? 'ANSWER KEY --- ' : ''}GRADE ${mGrade} MATH EXAM --- CODE ${String(code.code).padStart(2, '0')}}\\\\[2pt] Time: ${duration} minutes \\quad Total score: ${fmtPts(code.rawPoints, true)} points \\quad ${examDateTime(true)}\\end{center}` : `\\begin{center}\\textbf{\\large ${kind === 'dapan' ? 'ĐÁP ÁN ĐỀ' : 'ĐỀ'} TOÁN LỚP ${mGrade} --- MÃ ĐỀ ${String(code.code).padStart(2, '0')}}\\\\[2pt] Thời gian: ${duration} phút \\quad Tổng điểm: ${fmtPoints(code.rawPoints)} điểm \\quad ${examDateTime()}\\end{center}`);
      for (const qt of QTYPES) {
        const qs = code.questions.filter((q) => q.qtype === qt);
        if (!qs.length) continue;
        lines.push(en ? `\\textbf{${QTYPE_LABEL_EN[qt]} (${fmtPts(partPointsOf(qs), true)} points)}` : `\\textbf{${QTYPE_LABEL[qt]} (${fmtPoints(partPointsOf(qs))} điểm)}`);
        qs.forEach((q, i) => {
          lines.push(`\\textbf{${en ? 'Question' : 'Câu'} ${i + 1}.} ${stripSourcePrefix(q.content)}`);
          if (q.options?.length) {
            const texOpts = q.options.map((op, oi) => q.qtype === 'tf' ? `\\textbf{${'abcd'[oi] ?? oi + 1})} ${stripOptionPrefix(op)}` : `\\textbf{${'ABCD'[oi] ?? oi + 1}.} ${stripOptionPrefix(op)}`);
            const texLayout = q.qtype === 'tf' ? 1 : optionLayout(q.options);
            if (texLayout === 4) lines.push(texOpts.join(' \\qquad '));
            else if (texLayout === 2) { lines.push(texOpts.slice(0, 2).join(' \\qquad ')); lines.push(texOpts.slice(2).join(' \\qquad ')); }
            else texOpts.forEach((op) => lines.push(op));
          }
          if (kind === 'dapan') {
            lines.push(`\\textbf{${en ? 'Answer' : 'Đáp án'}:} ${q.correct}`);
            if (q.explanation) lines.push(`\\textbf{${en ? 'Solution' : 'Lời giải'}:} ${q.explanation}`);
          }
        });
      }
    });
    lines.push('\\end{document}');
    downloadText(en ? (kind === 'dapan' ? 'answer-key.tex' : 'math-exam.tex') : (kind === 'dapan' ? 'dap-an.tex' : 'de-toan.tex'), lines.join('\n'), 'text/x-tex;charset=utf-8');
  }

  function exportPdf(kind: 'de' | 'dapan' = 'de') {
    setShowAnswers(kind === 'dapan');
    setTab('print');
    window.setTimeout(() => window.print(), 350);
  }

  async function loadAdminQuestion() {
    if (!adminForm.id) return;
    setLoading(true); setError('');
    try {
      const p = eqParams({ id: Number(adminForm.id) });
      p.set('select', '*');
      const rows = await supabaseGet<Question[]>('questions', p, true);
      const q = rows[0];
      if (!q) throw new Error('Không tìm thấy câu hỏi.');
      setAdminForm({ id: String(q.id), grade: q.grade, chapter: q.chapter, dang: q.dang, level: q.level, qtype: q.qtype, content: q.content, options: (q.options ?? []).join('\n'), correct: q.correct, explanation: q.explanation, points: Number(q.points || 0) });
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  async function saveAdminQuestion() {
    if (!session) { setError('Hãy đăng nhập giáo viên trước.'); return; }
    setLoading(true); setError('');
    try {
      const body = {
        grade: Number(adminForm.grade), chapter: adminForm.chapter, dang: adminForm.dang, level: adminForm.level, qtype: adminForm.qtype,
        content: adminForm.content, options: adminForm.options.split('\n').map((x) => x.trim()).filter(Boolean),
        correct: adminForm.correct, explanation: adminForm.explanation, points: Number(adminForm.points || 0),
      };
      // Sửa câu: không gửi image_* để không xóa hình đã gắn; thêm mới mới để trống.
      if (adminForm.id) await supabaseUpdate('questions', eqParams({ id: Number(adminForm.id) }), body, true);
      else {
        const rows = await supabaseInsert<Question[]>('questions', { id: Date.now(), ...body, image_key: '', image_url: '', geogebra: '' }, true);
        if (rows[0]) setAdminForm({ ...adminForm, id: String(rows[0].id) });
      }
      setMatrixMsg('Đã lưu câu hỏi.');
      await loadOverview();
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }


  async function importFileWithAi(file: File) {
    if (!session) { setError('Hãy đăng nhập giáo viên trước.'); return; }
    setLoading(true); setImportMsg(`Đang đọc file ${file.name}…`);
    try {
      const buf = await file.arrayBuffer();
      let text = '';
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.docx')) {
        const bytes = new Uint8Array(buf);
        const view = new DataView(buf);
        for (let i = 0; i + 30 < bytes.length; i++) {
          if (view.getUint32(i, true) !== 0x04034b50) continue;
          const method = view.getUint16(i + 8, true);
          const compSize = view.getUint32(i + 18, true);
          const nameLen = view.getUint16(i + 26, true);
          const extraLen = view.getUint16(i + 28, true);
          const name = new TextDecoder().decode(bytes.slice(i + 30, i + 30 + nameLen));
          const start = i + 30 + nameLen + extraLen;
          if (name === 'word/document.xml') {
            const comp = bytes.slice(start, start + compSize);
            let xml = '';
            if (method === 0) xml = new TextDecoder().decode(comp);
            else { const ds = new DecompressionStream('deflate-raw'); xml = await new Response(new Blob([comp]).stream().pipeThrough(ds)).text(); }
            text = xml.replace(/<w:p[ >]/g, '\n<w:p ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
            break;
          }
          i = start + compSize - 1;
        }
      } else if (lower.endsWith('.pdf')) {
        const w = window as unknown as { pdfjsLib?: { GlobalWorkerOptions: { workerSrc: string }; getDocument: (o: { data: ArrayBuffer }) => { promise: Promise<{ numPages: number; getPage: (n: number) => Promise<{ getTextContent: () => Promise<{ items: Array<{ str?: string }> }> }> }> } } };
        if (!w.pdfjsLib) {
          await new Promise<void>((resolve, reject) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'; sc.onload = () => resolve(); sc.onerror = () => reject(new Error('Không tải được bộ đọc PDF.')); document.head.appendChild(sc); });
        }
        const lib = w.pdfjsLib!;
        lib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        const pdf = await lib.getDocument({ data: buf }).promise;
        const pages: string[] = [];
        for (let n = 1; n <= Math.min(pdf.numPages, 60); n++) {
          const page = await pdf.getPage(n);
          const tc = await page.getTextContent();
          pages.push(tc.items.map((it) => it.str || '').join(' '));
          if (pages.join(' ').length > 120000) break;
        }
        text = pages.join('\n');
      } else {
        text = new TextDecoder().decode(buf);
      }
      text = text.replace(/[ \t]+/g, ' ').trim().slice(0, 120000);
      if (text.length < 80) throw new Error('Không đọc được chữ trong file (PDF dạng ảnh quét cần OCR). Thầy thử file Word hoặc PDF có chữ nhé.');
      // File dài: chia đoạn chồng lấp 800 ký tự để không mất câu ở ranh giới đoạn,
      // AI xử lí từng đoạn, câu trùng giữa các đoạn bị loại theo nội dung chuẩn hoá.
      const chunks: string[] = [];
      for (let start = 0; start < text.length && chunks.length < 16; start += 6700) chunks.push(text.slice(start, start + 7500));
      let added = 0;
      let failedChunks = 0;
      const seen = new Set<string>();
      for (let ci = 0; ci < chunks.length; ci++) {
        setImportMsg(`AI đang phân loại mức độ, dạng bài và tách câu hỏi… đoạn ${ci + 1}/${chunks.length}, đã nhập ${added} câu.`);
        const prompt = `Bạn là chuyên gia Toán THPT KNTT. Từ nội dung file dưới đây, tách thành các câu hỏi hoàn chỉnh. Chỉ lấy câu có đủ dữ kiện và xác định được đáp án chắc chắn; câu lỗi/thiếu dữ kiện thì bỏ. Trả về DUY NHẤT một mảng JSON, mỗi phần tử: {"chapter":"chương","lesson":"tên bài học","dang":"dạng toán cụ thể","level":"NB|TH|VD|VDC","qtype":"single|tf|short|essay","content":"đề bài, công thức LaTeX trong $...$","options":["phương án A","B","C","D"],"correct":"đáp án","explanation":"lời giải ngắn gọn"}. Câu Đúng/Sai giữ nguyên 4 ý a-d trong content, correct dạng "a) Đúng; b) Sai; c) Đúng; d) Sai". Câu trả lời ngắn đáp án tối đa 4 chữ số. Tối đa 12 câu, lời giải thật ngắn.\n\nNỘI DUNG FILE (đoạn ${ci + 1}/${chunks.length}):\n${chunks[ci]}`;
        let items: Array<Record<string, unknown>> = [];
        try {
          const res = await fetch('/api/ai-chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ messages: [{ role: 'user', content: prompt }], model: 'auto' }) });
          const data = await res.json().catch(() => ({}));
          const reply = String(data.text || data.reply || data.answer || data.content || '');
          const match = reply.match(/\[[\s\S]*\]/);
          if (!match) throw new Error('no-json');
          items = JSON.parse(match[0]) as Array<Record<string, unknown>>;
        } catch { failedChunks++; continue; }
        for (const it of items) {
        const content = String(it.content || '').trim();
        const correct = String(it.correct || '').trim();
        if (!content || !correct) continue;
        const fingerprint = content.toLowerCase().replace(/[^a-z0-9à-ỹ]/gi, '');
        if (seen.has(fingerprint)) continue;
        seen.add(fingerprint);
        const qtype = ['single', 'tf', 'short', 'essay'].includes(String(it.qtype)) ? String(it.qtype) : 'essay';
        const level = ['NB', 'TH', 'VD', 'VDC'].includes(String(it.level)) ? String(it.level) : 'TH';
        await supabaseInsert('questions', {
          id: Date.now() + added, grade: importGrade,
          chapter: String(it.chapter || ''), lesson: String(it.lesson || ''), dang: String(it.dang || 'Dạng tổng hợp'),
          level, qtype, content: `[${file.name}] ${content}`,
          options: Array.isArray(it.options) ? it.options.map(String) : [],
          correct, explanation: String(it.explanation || 'Xem đáp án.'),
          points: qtype === 'single' ? 0.25 : qtype === 'short' ? 0.5 : 1,
          image_key: '', image_url: '', geogebra: '',
        }, true);
        added++;
        }
      }
      if (!added && failedChunks === chunks.length) throw new Error('AI chưa trả về danh sách câu hỏi. Thầy thử lại nhé.');
      setImportMsg(added ? `Đã nhập ${added} câu vào ngân hàng lớp ${importGrade} từ ${chunks.length} đoạn của file, AI đã phân loại mức độ và dạng bài.${failedChunks ? ` Có ${failedChunks} đoạn AI lỗi nên chưa nhập được đoạn đó.` : ''}` : 'Không có câu nào đủ chắc chắn để nhập.');
      await loadOverview();
    } catch (e) { setImportMsg(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  async function deleteAdminQuestion() {
    if (!session || !adminForm.id) return;
    if (!window.confirm('Xóa câu hỏi này?')) return;
    setLoading(true); setError('');
    try {
      await supabaseDelete('questions', eqParams({ id: Number(adminForm.id) }), true);
      setAdminForm({ ...adminForm, id: '' });
      setMatrixMsg('Đã xóa câu hỏi.');
      await loadOverview();
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setLoading(false); }
  }

  useEffect(() => { void loadOverview(); }, []);
  useEffect(() => { if (tab === 'bank' && hasFull) void loadBank(0); }, [tab, hasFull, grade, schoolLevel]);
  useEffect(() => { if (tab === 'theory') void loadTheory(); }, [tab, theoryGrade]);
  useEffect(() => { if (tab === 'english' && hasEnglish && englishMode === 'problems') { setEnglishPage(0); void loadEnglish(0); } }, [tab, englishParams, hasEnglish, englishMode]);
  useEffect(() => { if (tab === 'english' && hasEnglish && englishMode === 'vocab') { setVocabPage(0); void loadVocab(0); } }, [tab, hasEnglish, englishMode, englishGrade, englishLesson, englishSearch]);
  useEffect(() => { if (tab === 'english' && hasEnglish) void loadEnglishDangs(); }, [tab, englishGrade, englishLesson, hasEnglish]);
  useEffect(() => { const h = new URLSearchParams(window.location.hash.replace(/^#/, '')); if (h.get('type') === 'recovery' && h.get('access_token')) { setRecoveryToken(h.get('access_token') ?? ''); setMatrixMsg('Nhập mật khẩu mới rồi bấm Đặt mật khẩu mới nhé.'); } }, []);
  useEffect(() => {
    if (!session) return;
    const last = Number(localStorage.getItem('toan-thpt-last-active') ?? 0);
    if (last && Date.now() - last > 3 * 24 * 60 * 60 * 1000) {
      signOut(); setSession(null); setProfile(null);
      setError('Phiên đăng nhập đã hết hạn vì 3 ngày không quay lại. Đăng nhập lại nhé.');
      return;
    }
    localStorage.setItem('toan-thpt-last-active', String(Date.now()));
    const t = window.setInterval(() => localStorage.setItem('toan-thpt-last-active', String(Date.now())), 60000);
    return () => window.clearInterval(t);
  }, [session]);
  useEffect(() => { if (session) { void loadProfile(); } else setProfile(null); }, [session]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref') || params.get('invite');
    if (ref?.trim()) {
      const code = ref.trim().toUpperCase();
      localStorage.setItem('toan-thpt-referral-code', code);
      setReferralInput(code);
      setReferralFromLink(true);
      setAuthMode('register');
    }
  }, []);

  useEffect(() => {
    if (!profile || profile.referred_by) return;
    const pending = localStorage.getItem('toan-thpt-referral-code');
    if (pending) void applyReferralCode(pending);
  }, [profile?.user_id, profile?.referred_by]);

  useEffect(() => {
    if (!session?.user?.id) return;
    void supabaseRpc('record_client_ip', {}, true).catch(() => undefined);
  }, [session?.user?.id]);

  useEffect(() => { if (tab === 'referral' && session) void loadReferralStats(); }, [tab, session]);
  useEffect(() => { if (session && canTeach) void loadTeacherData(); }, [session, canTeach]);
  useEffect(() => { if ((tab === 'admin' || tab === 'users' || tab === 'payment') && isAdmin) void loadProfiles(); }, [tab, isAdmin]);
  useEffect(() => { if (tab === 'payment' || (tab === 'users' && isAdmin)) { void loadPaymentRequests(); void loadPaymentSettings(); } }, [tab, session, isAdmin]);
  useEffect(() => { if (tab !== 'payment' || !session) return; const t = window.setInterval(() => { void loadPaymentRequests(); }, 10000); return () => window.clearInterval(t); }, [tab, session, isAdmin]);
  useEffect(() => { if (tab === 'results' && session && hasFull) void loadSubmissions(); }, [tab, session, hasFull]);
  useEffect(() => { if (tab === 'matrix' && hasFull) void loadScopes(); }, [tab, mGrade, hasFull]);
  useEffect(() => {
    const headers = session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : undefined;
    fetch('/api/ai-chat', { headers }).then((r) => r.json()).then((d) => { setAiModels(Array.isArray(d.models) ? d.models : []); setAiMuseUsage(d.museAccess || null); setAiStatus(d.enabled ? `AI đã bật · ${(d.models || []).length} mô hình` : 'AI chưa bật: đặt META_MODEL_API_KEY, GROQ_API_KEY hoặc GEMINI_API_KEY trong Vercel'); }).catch(() => setAiStatus('AI chưa bật'));
  }, [session?.access_token, profile?.muse_ai_access, isAdmin]);
  useEffect(() => {
    const handler = (e: Event) => { e.preventDefault(); setInstallPrompt(e); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  function goTab(next: Tab) {
    setTab(next);
    setShowMobileMenu(false);
    setShowAccountMenu(false);
  }

  async function installApp() {
    if (installPrompt) {
      await installPrompt.prompt();
      await installPrompt.userChoice.catch(() => null);
      setInstallPrompt(null);
      return;
    }
    setShowInstallHelp(true);
  }

  function aiContext(): string {
    const scopeText = scopeMode === 'lesson' ? `Theo bài: ${selectedLessons.join('; ') || mLesson}` : scopeMode === 'chapter' ? `Theo chương: ${selectedChapters.join('; ') || mChapter}` : 'Toàn khối';
    const parts = [
      `Mục đang mở: ${tab}`,
      `AI có quyền hỗ trợ mục Tạo đề và xây dựng ma trận trong app.`,
      `Lớp tạo đề: ${mGrade}`,
      `Phạm vi: ${scopeText}`,
      `Ma trận hiện tại: Phần I ${partNeed.single} câu/${partPoints.single}đ, Phần II ${partNeed.tf} câu/${partPoints.tf}đ, Phần III ${partNeed.short} câu/${partPoints.short}đ, Phần IV ${partNeed.essay} câu/${partPoints.essay}đ; mức NB ${levelNeed.NB}, TH ${levelNeed.TH}, VD ${levelNeed.VD}, VDC ${levelNeed.VDC}; ${numCodes} mã đề; thời gian ${duration} phút; ngôn ngữ đề ${examLang === 'en' ? 'tiếng Anh' : 'tiếng Việt'}.`,
    ];
    if (questions[0]) parts.push(`Câu đầu danh sách đang xem #${questions[0].id}: ${questions[0].content}\nĐáp án: ${questions[0].correct}\nLời giải: ${questions[0].explanation}`);
    if (generated[0]) parts.push(`Đề đã sinh: ${generated.length} mã, mã 1 có ${generated[0].questions.length} câu.`);
    return parts.join('\n');
  }

  function normalizeAiText(s: string): string {
    return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  }

  function aiBuildMatrixFromText(text: string, generateNow = false): string {
    const norm = normalizeAiText(text);
    const gradeMatch = norm.match(/(?:lop|khoi|toan)\s*(1[0-2]|[1-9])\b/);
    const nextGrade = norm.includes('on thi dai hoc') ? 13 : gradeMatch ? Number(gradeMatch[1]) : mGrade;
    const lessonTitles = ENGLISH_LESSONS[nextGrade] ?? [];
    const matchedTitles = lessonTitles.filter((title) => {
      const nameNorm = normalizeAiText(title);
      if (norm.includes(nameNorm)) return true;
      const words = nameNorm.split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
      if (!words.length) return false;
      const hits = words.filter((w) => norm.includes(w)).length;
      return hits >= 2 && hits / words.length >= 0.5;
    }).slice(0, 6);
    const countsMatch = norm.match(/(\d+)\s*[-–]\s*(\d+)\s*[-–]\s*(\d+)\s*[-–]\s*(\d+)/);
    const keepCurrent = norm.includes('hien tai');
    const nextPartNeed: Record<QType, number> = countsMatch
      ? { single: Number(countsMatch[1]), tf: Number(countsMatch[2]), short: Number(countsMatch[3]), essay: Number(countsMatch[4]) }
      : keepCurrent ? { ...partNeed } : { single: 12, tf: 4, short: 4, essay: 4 };
    const total = QTYPES.reduce((s, q) => s + nextPartNeed[q], 0);
    const levelAlloc = total === 24 && nextPartNeed.single === 12 && nextPartNeed.tf === 4 && nextPartNeed.short === 4 && nextPartNeed.essay === 4
      ? [12, 7, 3, 2]
      : distributeByWeights(total, [50, 30, 12, 8]);
    const nextLevelNeed: Record<Level, number> = keepCurrent && !countsMatch ? { ...levelNeed } : { NB: levelAlloc[0], TH: levelAlloc[1], VD: levelAlloc[2], VDC: levelAlloc[3] };
    const codesMatch = norm.match(/(\d+)\s*ma\b/);
    const nextCodes = codesMatch ? Math.max(1, Math.min(50, Number(codesMatch[1]))) : numCodes;
    const durationMatch = norm.match(/(\d+)\s*phut\b/);
    const nextDuration = durationMatch ? Math.max(5, Math.min(300, Number(durationMatch[1]))) : duration;
    setMGrade(nextGrade);
    setPartNeed(nextPartNeed);
    setPartPoints({ single: 3, tf: 2, short: 2, essay: 3 });
    setLevelNeed(nextLevelNeed);
    setNumCodes(nextCodes);
    setDuration(nextDuration);
    let scopeSummary = 'toàn khối';
    if (matchedTitles.length) {
      scopeSummary = matchedTitles.join('; ');
      if (nextGrade === mGrade && scopeLessons.length) {
        const names = scopeLessons.filter((l) => matchedTitles.includes(lessonTitle(l.name))).map((l) => l.name);
        if (names.length) { setSelectedLessons(names); setScopeMode('lesson'); setMLesson(names[0]); }
        else setAiPendingLessons({ grade: nextGrade, titles: matchedTitles });
      } else {
        setAiPendingLessons({ grade: nextGrade, titles: matchedTitles });
      }
    } else if (gradeMatch || norm.includes('toan khoi')) {
      setScopeMode('all');
    }
    setTab('matrix');
    const summary = `Em đã xây ma trận cho ${gradeLabel(nextGrade)} — phạm vi: ${scopeSummary}. Phần I ${nextPartNeed.single} câu, Phần II ${nextPartNeed.tf} câu, Phần III ${nextPartNeed.short} câu, Phần IV ${nextPartNeed.essay} câu; mức NB ${nextLevelNeed.NB}, TH ${nextLevelNeed.TH}, VD ${nextLevelNeed.VD}, VDC ${nextLevelNeed.VDC}; ${nextCodes} mã đề, ${nextDuration} phút.${generateNow ? ' Em đang tạo đề theo ma trận này.' : ' Thầy xem ở mục Tạo đề, chỉnh thêm nếu cần rồi bấm Sinh đề.'}`;
    setMatrixMsg(summary);
    return summary;
  }

  function runAiExamAction(generateNow = false) {
    const msg = aiBuildMatrixFromText(generateNow ? 'tạo đề theo ma trận hiện tại' : 'xây ma trận chuẩn', generateNow);
    setAiMessages((prev) => [...prev, { role: 'assistant', content: msg }]);
    if (generateNow) setAiGeneratePending(true);
  }

  useEffect(() => {
    if (!aiPendingLessons || aiPendingLessons.grade !== mGrade || !scopeLessons.length) return;
    const names = scopeLessons.filter((l) => aiPendingLessons.titles.includes(lessonTitle(l.name))).map((l) => l.name);
    if (names.length) { setSelectedLessons(names); setScopeMode('lesson'); setMLesson(names[0]); }
    setAiPendingLessons(null);
  }, [scopeLessons, mGrade, aiPendingLessons]);

  useEffect(() => {
    if (!aiGeneratePending || aiPendingLessons) return;
    const t = window.setTimeout(() => { setAiGeneratePending(false); void generateExam(); }, 400);
    return () => window.clearTimeout(t);
  }, [aiGeneratePending, aiPendingLessons]);

  function pickAiImage(file: File) {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL('image/jpeg', 0.85);
      setAiImage({ mimeType: 'image/jpeg', data: url.split(',')[1] ?? '', preview: url });
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  }

  function openAdminZalo() {
    window.open(ADMIN_ZALO_URL, '_blank', 'noopener,noreferrer');
  }

  function openMuseAi(prompt?: string) {
    const text = (prompt ?? '').trim();
    if (text) { try { void navigator.clipboard?.writeText(text); } catch { /* ignore */ } }
    window.open('https://muse.ai', '_blank', 'noopener,noreferrer');
  }

  async function sendAi() {
    const text = aiInput.trim() || (aiImage ? 'Giải bài tập trong ảnh này giúp em, trình bày lời giải rõ ràng.' : '');
    if (!text || aiBusy) return;
    const next = [...aiMessages, { role: 'user' as const, content: aiImage ? `${text} (kèm ảnh bài tập)` : text }];
    if (aiModel === 'muse-ai') {
      const ctx = aiContext();
      openMuseAi(ctx ? `${text}\n\nNgữ cảnh câu hỏi/đề đang xem:\n${ctx}` : text);
      setAiMessages([...next, { role: 'assistant', content: 'Em đã mở Muse.ai trong thẻ mới và sao chép câu hỏi của thầy (kèm ngữ cảnh đang xem). Thầy dán vào Muse.ai để hỏi sâu hơn nhé.' }]);
      setAiInput('');
      setAiImage(null);
      setAiStatus('AI: Muse.ai');
      return;
    }
    if (!aiImage) {
      const norm = normalizeAiText(text);
      const wantsGenerate = /(tao de|sinh de|lam de|tao ma de)/.test(norm);
      const wantsMatrix = norm.includes('ma tran') && /(tao|xay|lap|dung|chuan)/.test(norm);
      if (wantsGenerate || wantsMatrix) {
        const msg = aiBuildMatrixFromText(text, wantsGenerate);
        setAiMessages([...next, { role: 'assistant', content: msg }]);
        setAiInput('');
        if (wantsGenerate) setAiGeneratePending(true);
        return;
      }
    }
    if (aiModel.startsWith('meta:') && !canUseMuseAi) {
      setAiMessages([...next, { role: 'assistant', content: 'Muse AI chỉ dành cho tài khoản được quản trị cho phép. Bạn vẫn dùng được Gemini trong ô chọn mô hình nhé.' }]);
      setAiInput('');
      setAiImage(null);
      return;
    }
    const image = aiImage ? { mimeType: aiImage.mimeType, data: aiImage.data } : undefined;
    setAiMessages(next);
    setAiInput('');
    setAiImage(null);
    setAiBusy(true);
    try {
      const res = await fetch('/api/ai-chat', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}) }, body: JSON.stringify({ messages: next, context: aiContext(), image, model: aiModel }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `AI HTTP ${res.status}`);
      setAiMessages([...next, { role: 'assistant', content: data.text || 'AI chưa trả lời được.' }]);
      if (data.modelLabel) setAiStatus(`AI: ${data.modelLabel}`);
      if (data.museUsage) setAiMuseUsage(data.museUsage);
    } catch (e) {
      setAiMessages([...next, { role: 'assistant', content: e instanceof Error ? e.message : String(e) }]);
    } finally { setAiBusy(false); }
  }

  if (!session) {
    return (
      <div className="app auth-page">
        <section className="card auth-card">
          <div className="auth-brand"><span className="brand-mark">∑</span><div><strong>Toán Thầy Đôi - Love Math</strong><small>Nền tảng dạy & học Toán từ lớp 1 đến Ôn thi đại học</small></div></div>
          <section className="auth-benefits">
            <h2>Đăng ký để dùng thử 3 ngày full tính năng</h2>
            <p>Có mã mời được thêm 3 ngày. {promoDaysLeft > 0 ? 'Giá đang giảm đến 24/12: 7 ngày 49.000đ · 30 ngày 99.000đ.' : 'Giá chính thức: 7 ngày 79.000đ · 30 ngày 169.000đ.'}</p>
            <ul>
              <li>Ngân hàng câu hỏi lớp 1–12 và Ôn thi đại học</li>
              <li>Tạo đề theo ma trận, in đề/đáp án chuẩn Word</li>
              <li>Giao bài, chấm tự động, xem kết quả và trò chơi ôn tập</li>
            </ul>
            <div className="filters"><button className="zalo-btn" onClick={openAdminZalo}>Liên hệ admin qua Zalo</button></div>
          </section>
          {error && <section className="notice danger">{error} <button onClick={() => setError('')}>Đóng</button></section>}
          {matrixMsg && <p className="notice">{matrixMsg}</p>}
          {recoveryToken ? (
            <div className="filters account-form">
              <strong>Đặt mật khẩu mới</strong>
              <label>Mật khẩu mới<input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="mật khẩu mới" /></label>
              <button onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}</button>
              <button className="primary" onClick={() => void handleNewPassword()}>Đặt mật khẩu mới</button>
              <span>Nhập mật khẩu mới ít nhất 6 ký tự rồi bấm Đặt mật khẩu mới.</span>
            </div>
          ) : (
            <>
              <div className="filters auth-tabs">
                <button className={authMode === 'login' ? 'primary' : ''} onClick={() => setAuthMode('login')}>Đăng nhập</button>
                <button className={authMode === 'register' ? 'primary' : ''} onClick={() => setAuthMode('register')}>Đăng ký</button>
              </div>
              <div className="filters account-form">
                <label>Email<input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email" /></label>
                <label>Mật khẩu<input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="mật khẩu" /></label>
                <button onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}</button>
                {authMode === 'register' && <label>Vai trò đăng ký<select value={authRole} onChange={(e) => setAuthRole(e.target.value as 'student' | 'teacher')}><option value="student">Học sinh</option><option value="teacher">Giáo viên</option></select></label>}
                {authMode === 'register' && <label>Mã mời (nếu có)<input value={referralInput} onChange={(e) => setReferralInput(e.target.value)} placeholder="Nhập mã mời để được thêm 3 ngày full" /></label>}
                {authMode === 'register' && referralFromLink && <span className="notice">Bạn đang đăng ký qua link mời — mã mời đã được điền sẵn, cứ điền email và mật khẩu rồi đăng ký nhé.</span>}
                {authMode === 'login' ? <button className="primary" onClick={() => void handleSignIn()}>Đăng nhập</button> : <button className="primary" onClick={() => void handleSignUp()}>Đăng ký nhận 3 ngày full</button>}
                <button onClick={() => void handleRecover()}>Quên mật khẩu</button>
                <button onClick={() => void handleResend()}>Gửi lại email xác nhận</button>
                <span>Tài khoản mới được dùng thử full tính năng 3 ngày; nhập đúng mã mời được thêm 3 ngày nữa. Nếu 3 ngày không quay lại, hệ thống sẽ yêu cầu đăng nhập lại.</span>
              </div>
            </>
          )}
          <button className="install-btn" onClick={() => void installApp()}>📲 Cài ứng dụng</button>
        </section>
      </div>
    );
  }

  if (session && profile?.must_change_password) {
    return (
      <div className="app auth-page">
        <section className="card auth-card">
          <div className="auth-brand"><span className="brand-mark">∑</span><div><strong>Toán Thầy Đôi - Love Math</strong><small>Đổi mật khẩu mới để tiếp tục</small></div></div>
          <section className="notice">Bạn đang dùng mật khẩu tạm thời. Hãy đổi sang mật khẩu mới ngay để tiếp tục sử dụng tài khoản.</section>
          {forcedPasswordMsg && <section className="notice danger">{forcedPasswordMsg} <button onClick={() => setForcedPasswordMsg('')}>Đóng</button></section>}
          <div className="filters account-form">
            <label>Mật khẩu mới<input type={showPassword ? 'text' : 'password'} value={forcedPassword} onChange={(e) => setForcedPassword(e.target.value)} placeholder="Ít nhất 6 ký tự" /></label>
            <button onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}</button>
            <button className="primary" onClick={() => void handleForcedChangePassword()}>Đổi mật khẩu mới</button>
            <button onClick={() => { signOut(); setSession(null); setProfile(null); }}>Đăng xuất</button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="topbar compact-topbar no-print">
        <div className="header-row">
          <button className="brand-btn" onClick={() => goTab('overview')} aria-label="Về trang chủ Toán Thầy Đôi - Love Math">
            <span className="brand-mark">∑</span>
            <span className="brand-text"><strong>Toán Thầy Đôi - Love Math</strong><small className="brand-sub">Nền tảng dạy & học Toán từ lớp 1 đến Ôn thi đại học</small></span>
          </button>
          <div className="header-actions">
            <span className="header-clock"><AppClock /></span>
            <button className="install-btn compact-install" onClick={() => void installApp()}>📲 <span>Cài app</span></button>
            <button className="header-icon-btn" onClick={() => { setShowAccountMenu(!showAccountMenu); setShowMobileMenu(false); }}>{session ? '👤 Tài khoản' : 'Đăng nhập'}</button>
            <button className="header-icon-btn hamburger" onClick={() => { setShowMobileMenu(!showMobileMenu); setShowAccountMenu(false); }} aria-label="Mở menu chức năng">☰</button>
          </div>
        </div>
        {(showAccountMenu || recoveryToken) && (
          <section className="account-panel">
            {recoveryToken ? (
              <div className="filters account-form">
                <strong>Đặt mật khẩu mới</strong>
                <label>Mật khẩu mới<input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="mật khẩu mới" /></label><button onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}</button>
                <button className="primary" onClick={() => void handleNewPassword()}>Đặt mật khẩu mới</button>
                <span>Nhập mật khẩu mới ít nhất 6 ký tự rồi bấm Đặt mật khẩu mới.</span>
              </div>
            ) : session ? (
              <div className="account-info">
                <strong>{isAdmin ? 'Quản trị' : profile?.role === 'teacher' ? 'Giáo viên' : 'Học sinh'}: {session.user?.email ?? 'đã đăng nhập'}</strong>
                <span>{isAdmin ? 'Toàn quyền' : profile?.full_access ? 'Đã được cấp full tính năng' : inTrial ? `Full tính năng đến ${new Date(profile!.trial_ends_at).toLocaleDateString('vi-VN')}` : 'Bản miễn phí: một số mục đã khóa — gia hạn để mở full tính năng'}</span>
                {profile?.referral_code && <span>Mã giới thiệu của bạn: <strong>{profile.referral_code}</strong> · Đã giới thiệu {profile.referral_count ?? 0} người (mỗi lượt đúng mã: bạn và bạn của bạn đều được thêm 3 ngày full)</span>}
                {profile && !profile.referred_by && <div className="filters"><label>Mã giới thiệu<input value={referralInput} onChange={(e) => setReferralInput(e.target.value)} placeholder="Nhập mã của người giới thiệu" /></label><button onClick={() => void applyReferralCode(referralInput)}>Áp dụng mã</button></div>}
                {referralMsg && <span>{referralMsg}</span>}
                <div className="filters"><label>Mật khẩu mới<input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Ít nhất 6 ký tự" /></label><button onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}</button><button onClick={() => void handleChangePassword()}>Đổi mật khẩu</button></div>
                {accountMsg && <span>{accountMsg}</span>}
                <div className="filters"><button onClick={() => goTab('payment')}>Thanh toán / gia hạn</button><button onClick={() => goTab('referral')}>Giới thiệu người dùng</button><button className="zalo-btn" onClick={openAdminZalo}>Liên hệ admin qua Zalo</button>{isAdmin && <button onClick={() => goTab('users')}>Quản lý người dùng</button>}<button onClick={() => { signOut(); setSession(null); setProfile(null); setShowAccountMenu(false); }}>Đăng xuất</button></div>
              </div>
            ) : (
              <div className="filters account-form">
                <label>Email<input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email" /></label>
                <label>Mật khẩu<input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="mật khẩu" /></label><button onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}</button>
                <label>Vai trò đăng ký<select value={authRole} onChange={(e) => setAuthRole(e.target.value as 'student' | 'teacher')}><option value="student">Học sinh</option><option value="teacher">Giáo viên</option></select></label>
                <label>Mã mời (nếu có)<input value={referralInput} onChange={(e) => setReferralInput(e.target.value)} placeholder="Nhập mã mời để được thêm 3 ngày full" /></label>
                <button className="primary" onClick={() => void handleSignIn()}>Đăng nhập</button>
                <button onClick={() => void handleSignUp()}>Đăng ký</button><button onClick={() => void handleRecover()}>Quên mật khẩu</button><button onClick={() => void handleResend()}>Gửi lại email xác nhận</button>{recoveryToken && <button className="primary" onClick={() => void handleNewPassword()}>Đặt mật khẩu mới</button>}
                <span>Tài khoản mới được dùng thử full tính năng 3 ngày; nhập đúng mã giới thiệu được thêm 3 ngày nữa. Mật khẩu được mã hóa một chiều, app không lưu mật khẩu gốc.</span>
              </div>
            )}
          </section>
        )}
      </header>
        {(
          <nav className={`app-nav mobile-menu ${showMobileMenu ? 'open' : ''}`} aria-label="Menu chức năng">
            {!isFreeLimited && <section><h3>Đề thi & câu hỏi</h3><button className={tab === 'matrix' ? 'active' : 'hot'} onClick={() => goTab('matrix')}>Tạo đề theo ma trận</button><button className={tab === 'created' ? 'active' : ''} onClick={() => goTab('created')}>Đề đã tạo</button><button className={tab === 'bank' ? 'active' : ''} onClick={() => goTab('bank')}>Ngân hàng câu hỏi</button><button className={tab === 'print' ? 'active' : ''} onClick={() => goTab('print')}>In đề / đáp án</button><button className={tab === 'admin' ? 'active' : ''} onClick={() => goTab('admin')}>Quản trị câu hỏi</button></section>}
            <section><h3>Lớp học & kết quả</h3>{!isFreeLimited && <button className={tab === 'assign' ? 'active' : ''} onClick={() => goTab('assign')}>Lớp học & giao bài</button>}<button className={tab === 'take' ? 'active' : ''} onClick={() => goTab('take')}>Học sinh làm bài</button>{!isFreeLimited && <button className={tab === 'results' ? 'active' : ''} onClick={() => goTab('results')}>Kết quả / Thống kê</button>}<button className={tab === 'payment' ? 'active' : ''} onClick={() => goTab('payment')}>Thanh toán / gia hạn</button><button className={tab === 'referral' ? 'active' : ''} onClick={() => goTab('referral')}>Giới thiệu người dùng</button>{isAdmin && <button className={tab === 'users' ? 'active' : ''} onClick={() => goTab('users')}>Quản lý người dùng</button>}</section>
            <section><h3>Dạy học & học liệu</h3><button className={tab === 'theory' ? 'active' : ''} onClick={() => goTab('theory')}>Lý thuyết</button><button className={tab === 'english' ? 'active' : ''} onClick={() => goTab('english')}>Toán tiếng Anh</button>{!isTabLockedForFree('practice') && <button className={tab === 'practice' ? 'active' : ''} onClick={() => goTab('practice')}>Tự luyện</button>}<button className={tab === 'news' ? 'active' : ''} onClick={() => goTab('news')}>Tin giáo dục</button></section>
            {!isFreeLimited && <section><h3>Trò chơi ôn tập</h3><button className={tab === 'games' ? 'active' : ''} onClick={() => goTab('games')}>Trò chơi 3D</button></section>}
          </nav>
        )}
      {showInstallHelp && (
        <section className="notice no-print">
          <strong>Cài ứng dụng:</strong> Android mở bằng Chrome rồi bấm <b>Cài ứng dụng</b> hoặc menu ⋮ → <b>Cài đặt ứng dụng</b>. iPhone mở bằng Safari → <b>Chia sẻ</b> → <b>Thêm vào màn hình chính</b>. <button onClick={() => setShowInstallHelp(false)}>Đóng</button>
        </section>
      )}

      {!isSupabaseConfigured && (
        <section className="notice no-print">
          <strong>Chưa cấu hình Supabase.</strong> Hãy đặt <code>VITE_SUPABASE_URL</code> và <code>VITE_SUPABASE_ANON_KEY</code> trong biến môi trường Vercel, chạy <code>supabase/schema.sql</code> và import dữ liệu trước khi dùng.
        </section>
      )}
      {error && <section className="notice danger no-print">{error} <button onClick={() => setError('')}>Đóng</button></section>}
      {showRenewalBanner && (
        <section className="notice renewal-banner no-print">
          <strong>{isFreeLimited ? 'Bản miễn phí đang khóa các mục full.' : `Full tính năng còn ${fullDaysLeft} ngày.`}</strong>{' '}
          {promoDaysLeft > 0 ? <>Gia hạn trước 25/12 để giữ giá giảm 49.000đ/99.000đ — còn {promoDaysLeft} ngày.</> : <>Gia hạn để tiếp tục dùng ngân hàng câu hỏi, tạo đề, in đề và trò chơi.</>}
          <div className="filters"><button className="primary" onClick={() => goTab('payment')}>Gia hạn ngay</button><button onClick={() => goTab('referral')}>Mời bạn bè nhận thêm 3 ngày</button></div>
        </section>
      )}
      {loading && <p className="muted no-print">Đang tải…</p>}
      {tab !== 'overview' && (
        <>
        <section className="page-head no-print">
          <p className="page-eyebrow">{TAB_META[tab].eyebrow}</p>
          <h2>{TAB_META[tab].title}</h2>
          <p>{TAB_META[tab].desc}</p>
        </section>
        <div className="level-tabs no-print" role="tablist" aria-label="Cấp học">
          {SCHOOL_LEVELS.map((l) => <button key={l.key} role="tab" aria-selected={schoolLevel === l.key} className={schoolLevel === l.key ? 'active' : ''} onClick={() => { setSchoolLevel(l.key); const g0 = l.grades[0]; setGrade(g0); setMGrade(g0); setPracticeGrade(String(g0)); setGameGrade(g0); setTheoryGrade(g0); setEnglishGrade('all'); setBankLesson(''); setChapter(''); setDang(''); setSearch(''); setLevel(''); setQtype(''); setPage(0); setMChapter(''); setMLesson(''); setSelectedChapters([]); setSelectedLessons([]); setExcludedLessons([]); }}>{l.label}</button>)}
        </div>
        </>
      )}
      {currentTabLockedForFree && (
        <main>
          <section className="card english-hero">
            <h2>Mục này thuộc bản full</h2>
            <p>Tài khoản miễn phí đã hết thời gian dùng thử nên không xem được mục này. Bạn vẫn làm bài theo mã, xem lý thuyết và tin giáo dục; gia hạn để mở lại ngân hàng câu hỏi, tạo đề, in đề, tự luyện và trò chơi.</p>
            <div className="filters">
              <button className="primary" onClick={() => goTab('payment')}>Gia hạn full tính năng</button>
              <button onClick={() => goTab('referral')}>Giới thiệu nhận thêm ngày</button>
              <button className="zalo-btn" onClick={openAdminZalo}>Liên hệ admin qua Zalo</button>
              <button onClick={() => goTab('take')}>Làm bài theo mã</button>
            </div>
          </section>
        </main>
      )}
      {tab === 'overview' && isFreeLimited && (
        <main>
          <section className="card dash-hero">
            <div className="hero-copy">
              <p className="hero-eyebrow">Bản miễn phí</p>
              <h2>Hôm nay bạn muốn làm gì?</h2>
              <p className="hero-desc">Tài khoản của bạn đã hết thời gian dùng thử full tính năng. Một số mục như ngân hàng câu hỏi, tạo đề, in đề, tự luyện và trò chơi đã được khóa; bạn vẫn làm bài theo mã, xem lý thuyết và tin giáo dục.{promoDaysLeft > 0 ? ` Gia hạn trước 25/12 để giữ giá giảm — còn ${promoDaysLeft} ngày.` : ''}</p>
              <div className="hero-actions">
                <button className="primary dash-cta" onClick={() => goTab('payment')}>Gia hạn full tính năng</button>
                <button className="hero-ghost" onClick={() => goTab('take')}>Làm bài theo mã</button>
              </div>
              <div className="hero-stats">
                <span><strong>{overview?.total ?? '—'}</strong> câu tiếng Việt</span>
                <span><strong>{englishTotalAll || '—'}</strong> câu tiếng Anh</span>
                <span><strong>{overview?.theory ?? '—'}</strong> bài lý thuyết</span>
              </div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <span className="hero-symbol s1">∑</span>
              <span className="hero-symbol s2">π</span>
              <span className="hero-symbol s3">√x</span>
              <span className="hero-symbol s4">∫</span>
              <span className="hero-symbol s5">Δ</span>
            </div>
          </section>
          <div className="grid dash-groups">
            <section className="card dash-card"><span className="dash-icon">◎</span><h3>Học tập cơ bản</h3><p className="muted">Làm bài giáo viên giao, xem lý thuyết và tin giáo dục.</p><div className="filters"><button onClick={() => goTab('take')}>Học sinh làm bài</button><button onClick={() => goTab('theory')}>Lý thuyết</button><button onClick={() => goTab('news')}>Tin giáo dục</button></div></section>
            <section className="card dash-card"><span className="dash-icon">★</span><h3>Mở lại full tính năng</h3><p className="muted">Gia hạn hoặc giới thiệu bạn bè để nhận thêm ngày full.</p><div className="filters"><button className="primary" onClick={() => goTab('payment')}>Thanh toán / gia hạn</button><button onClick={() => goTab('referral')}>Giới thiệu người dùng</button></div></section>
          </div>
        </main>
      )}
      {tab === 'overview' && !isFreeLimited && (
        <main>
          <section className="card dash-hero">
            <div className="hero-copy">
              <p className="hero-eyebrow">Toán 10 · 11 · 12 — Kết nối tri thức</p>
              <h2>Hôm nay bạn muốn làm gì?</h2>
              <p className="hero-desc">Tạo đề theo ma trận chuẩn Bộ, giao bài cho lớp, chấm tự động và xem kết quả — tất cả trong một nền tảng duy nhất.{!isPermanentFull && promoDaysLeft > 0 ? ` Giá giảm còn ${promoDaysLeft} ngày đến 24/12.` : ''}</p>
              <div className="hero-actions">
                <button className="primary dash-cta" onClick={() => setTab('matrix')}>+ Tạo đề mới</button>
                <button className="hero-ghost" onClick={() => setTab('bank')}>Mở ngân hàng câu hỏi</button>
              </div>
              <div className="hero-stats">
                <span><strong>{overview?.total ?? '—'}</strong> câu tiếng Việt</span>
                <span><strong>{englishTotalAll || '—'}</strong> câu tiếng Anh</span>
                <span><strong>{overview?.theory ?? '—'}</strong> bài lý thuyết</span>
              </div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <span className="hero-symbol s1">∑</span>
              <span className="hero-symbol s2">π</span>
              <span className="hero-symbol s3">√x</span>
              <span className="hero-symbol s4">∫</span>
              <span className="hero-symbol s5">Δ</span>
            </div>
          </section>
          <section className="card">
            <h3>Bắt đầu nhanh</h3>
            <div className="quick-steps">
              {[
                { label: 'Tạo đề theo ma trận', done: generated.length > 0 || exams.length > 0, tab: 'matrix' as Tab },
                { label: 'Đề tự động lưu', done: exams.length > 0, tab: 'matrix' as Tab },
                { label: 'Giao bài cho lớp', done: assignments.length > 0, tab: 'assign' as Tab },
                { label: 'Xem kết quả', done: submissions.length > 0, tab: 'results' as Tab },
                { label: 'Thử trò chơi trên lớp', done: false, tab: 'games' as Tab },
              ].map((step, i) => <button key={step.label} className={`quick-step ${step.done ? 'done' : ''}`} onClick={() => setTab(step.tab)}>{step.done ? '✓' : i + 1}. {step.label}</button>)}
            </div>
          </section>
          <div className="flow-strip">
            <section className="card flow-card">
              <h3>Luồng giáo viên</h3>
              <div className="flow-steps">
                <button onClick={() => goTab('matrix')}>1. Tạo đề</button><span>→</span>
                <button onClick={() => goTab('print')}>2. In đề / đáp án</button><span>→</span>
                <button onClick={() => goTab('assign')}>3. Giao bài</button><span>→</span>
                <button onClick={() => goTab('results')}>4. Xem kết quả</button>
              </div>
            </section>
            <section className="card flow-card">
              <h3>Luồng học sinh</h3>
              <div className="flow-steps">
                <button onClick={() => goTab('take')}>1. Làm bài</button><span>→</span>
                <button onClick={() => goTab('practice')}>2. Tự luyện</button><span>→</span>
                <button onClick={() => goTab('english')}>3. Toán tiếng Anh</button><span>→</span>
                <button onClick={() => goTab('games')}>4. Trò chơi ôn tập</button>
              </div>
            </section>
          </div>
          <div className="grid dash-groups">
            <section className="card dash-card"><span className="dash-icon">▦</span><h3>Đề thi & câu hỏi</h3><p className="muted">Sinh đề tương đương theo ma trận và xuất bản chuẩn form.</p><div className="filters"><button onClick={() => setTab('matrix')}>Tạo đề theo ma trận</button><button onClick={() => setTab('bank')}>Ngân hàng câu hỏi</button><button onClick={() => setTab('print')}>In đề / đáp án</button><button onClick={() => setTab('admin')}>Quản trị câu hỏi</button></div></section>
            <section className="card dash-card"><span className="dash-icon">◎</span><h3>Lớp học & kết quả</h3><p className="muted">Giao bài bằng mã, chấm tự động và theo dõi tiến bộ.</p><div className="filters"><button onClick={() => setTab('assign')}>Giao bài</button><button onClick={() => setTab('take')}>Học sinh làm bài</button><button onClick={() => setTab('results')}>Kết quả</button><button onClick={() => setTab('payment')}>Thanh toán / gia hạn</button><button onClick={() => setTab('referral')}>Giới thiệu người dùng</button>{isAdmin && <button onClick={() => setTab('users')}>Quản lý người dùng</button>}</div></section>
            <section className="card dash-card"><span className="dash-icon">✎</span><h3>Dạy học trên lớp</h3><p className="muted">Lý thuyết, Toán tiếng Anh và luyện tập cá nhân hoá.</p><div className="filters"><button onClick={() => setTab('theory')}>Lý thuyết</button><button onClick={() => setTab('english')}>Toán tiếng Anh</button><button onClick={() => setTab('practice')}>Tự luyện</button><button onClick={() => setTab('news')}>Tin giáo dục</button></div></section>
            <section className="card dash-card"><span className="dash-icon">★</span><h3>Trò chơi ôn tập</h3><p className="muted">15 trò chơi có âm thanh, sân khấu 3D/thực tế ảo và kỷ lục cho học sinh.</p><button className="primary" onClick={() => setTab('games')}>Mở trò chơi</button></section>
          </div>
          <details className="stats-details"><summary>Thống kê ngân hàng câu hỏi</summary><div className="grid stats-grid">
            <section className="card metric-card"><h2>Tổng số câu</h2><p className="big">{overview?.total ?? '—'}</p><p>Lý thuyết: {overview?.theory ?? '—'} bài</p><p>Toán tiếng Anh: <strong>{englishTotalAll || '—'}</strong> câu</p><button className="primary" onClick={() => setTab('english')}>Mở Toán tiếng Anh</button></section>
            <section className="card metric-card"><h2>Theo lớp</h2>{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((g) => <p key={g}>{gradeLabel(g)}: <strong>{overview?.byGrade[g] ?? '—'}</strong></p>)}</section>
            <section className="card metric-card"><h2>Theo mức</h2>{LEVELS.map((l) => <p key={l}>{l}: <strong>{overview?.byLevel[l] ?? '—'}</strong></p>)}</section>
            <section className="card metric-card"><h2>Theo phần</h2>{QTYPES.map((q) => <p key={q}>{QTYPE_LABEL[q]}: <strong>{overview?.byType[q] ?? '—'}</strong></p>)}</section>
          </div></details>
        </main>
      )}

      {tab === 'bank' && !currentTabLockedForFree && (
        <main>
          <section className="filters no-print">
            <label>Lớp<select value={grade} onChange={(e) => { setGrade(Number(e.target.value)); setBankLesson(''); setPage(0); }}>{levelGrades.map((g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}</select></label>
            <label>Bài<select value={bankLesson} onChange={(e) => { setBankLesson(e.target.value); setPage(0); }}><option value="">Tất cả bài</option>{ENGLISH_LESSONS[grade].map((l) => <option key={l} value={l}>{l}</option>)}</select></label>
            <label>Chương<input value={chapter} onChange={(e) => setChapter(e.target.value)} placeholder="Tên chương" /></label>
            <label>Dạng<input value={dang} onChange={(e) => setDang(e.target.value)} placeholder="Dạng toán" /></label>
            <label>Mức<select value={level} onChange={(e) => setLevel(e.target.value)}><option value="">Tất cả</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
            <label>Loại<select value={qtype} onChange={(e) => setQtype(e.target.value)}><option value="">Tất cả</option>{QTYPES.map((q) => <option key={q} value={q}>{QTYPE_LABEL[q]}</option>)}</select></label>
            <label>Tìm kiếm<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nội dung, đáp án, lời giải — gõ cả dấu = / ' đều được" /></label>
            <button onClick={() => { setPage(0); void loadBank(0); }}>Lọc</button>
            <label className="check"><input type="checkbox" checked={showAnswers} onChange={(e) => setShowAnswers(e.target.checked)} /> Hiện đáp án/lời giải</label>
          </section>
          <p className="muted" id="bank-list-start">Có {bankTotal} câu khớp bộ lọc. Trang {page + 1}. Đang xếp lần lượt: Bài → Mức → Dạng.</p>
          {bankGroups.map((g) => (
            <section className="bank-group" key={`${g.lesson}-${g.level}-${g.dang}`}>
              <h3>Bài: {g.lesson}</h3>
              <p className="meta">Mức {g.level} · Dạng: {g.dang} · {g.items.length} câu ở trang này</p>
              {g.items.map((q) => <QuestionCard key={q.id} q={q} showAnswers={showAnswers} />)}
            </section>
          ))}
          <div className="pager no-print">
            <button disabled={page <= 0} onClick={() => { const p = page - 1; setPage(p); void loadBank(p).then(() => scrollToListStart('bank-list-start')); }}>Trang trước</button>
            <button disabled={(page + 1) * pageSize >= bankTotal} onClick={() => { const p = page + 1; setPage(p); void loadBank(p).then(() => scrollToListStart('bank-list-start')); }}>Trang sau</button>
          </div>
        </main>
      )}

      {tab === 'theory' && (
        <main>
          <div className="filters no-print">
            {levelGrades.map((g) => <button key={g} className={theoryGrade === g ? 'active' : ''} onClick={() => setTheoryGrade(g)}>{gradeLabel(g)}</button>)}
          </div>
          {theory.map((n) => (
            <article className="card" key={n.id}>
              <p className="meta">{n.chapter}</p>
              <h2>{n.title}</h2>
              <div className="content"><MathText text={n.content} /></div>
            </article>
          ))}
        </main>
      )}

      {tab === 'english' && !hasEnglish && (
        <main><section className="card english-hero"><h2>Toán tiếng Anh THPT</h2><p>{session ? 'Tài khoản của bạn chưa được cấp quyền xem bài tập tiếng Anh. Quản trị cấp quyền thì bạn xem được ngay.' : 'Bạn đăng nhập hoặc tạo tài khoản để dùng thử 3 ngày full tính năng; sau đó quản trị cấp quyền mới xem được bài tập tiếng Anh.'}</p>{session && <button className="primary" onClick={() => void requestEnglish()}>{profile?.english_requested ? 'Đã gửi yêu cầu cấp quyền' : 'Yêu cầu cấp quyền tiếng Anh'}</button>}</section></main>
      )}
      {tab === 'english' && hasEnglish && (
        <main>
          <section className="card english-hero">
            <h2>Toán tiếng Anh THPT</h2>
            <p>Ngân hàng Toán tiếng Anh phân theo Bài, Dạng và Mức độ NB–TH–VD–VDC như Toán tiếng Việt. Mỗi câu đều có đáp án, lời giải tiếng Anh, giải thích tiếng Việt và từ vựng trọng tâm.</p>
            <div className="filters no-print">
              <button className={englishMode === 'problems' ? 'primary' : ''} onClick={() => setEnglishMode('problems')}>Bài tập</button><button className={englishMode === 'vocab' ? 'primary' : ''} onClick={() => setEnglishMode('vocab')}>Từ vựng bắt buộc</button><button className="primary" onClick={() => void pickRandomEnglishProblem()}>Luyện nhanh 1 câu</button>
              <label className="check"><input type="checkbox" checked={englishShowAllSolutions} onChange={(e) => setEnglishShowAllSolutions(e.target.checked)} /> Hiện tất cả lời giải</label>
              <label className="check"><input type="checkbox" checked={englishOnlyInteresting} onChange={(e) => { setEnglishOnlyInteresting(e.target.checked); setEnglishPage(0); }} /> Chỉ câu hay</label>
            </div>
          </section>
          <section className="filters no-print">
            <label>Lớp<select value={String(englishGrade)} onChange={(e) => { setEnglishGrade(e.target.value === 'all' ? 'all' : Number(e.target.value)); setEnglishLesson(''); setEnglishDang(''); setEnglishPage(0); }}><option value="all">Tất cả</option>{levelGrades.map((g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}</select></label>
            <label>Bài<select value={englishLesson} onChange={(e) => { setEnglishLesson(e.target.value); setEnglishDang(''); setEnglishPage(0); }}><option value="">Tất cả</option>{englishLessons.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label>Dạng<select value={englishDang} onChange={(e) => { setEnglishDang(e.target.value); setEnglishPage(0); }}><option value="">{englishLesson ? 'Tất cả' : 'Chọn bài trước'}</option>{englishDangOptions.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label>Mức độ<select value={englishLevel} onChange={(e) => { setEnglishLevel(e.target.value); setEnglishPage(0); }}><option value="">Tất cả</option><option>NB</option><option>TH</option><option>VD</option><option>VDC</option></select></label>
            <label>Tìm kiếm<input value={englishSearch} onChange={(e) => { setEnglishSearch(e.target.value); setEnglishPage(0); }} placeholder="probability, đạo hàm, Bayes..." /></label>
          </section>
          <p className="muted" id="english-list-start">Có {englishTotal} câu khớp bộ lọc · Tổng kho Toán tiếng Anh: {englishTotalAll || englishTotal} câu · Trang {englishPage + 1}</p>
          {englishMode === 'vocab' && (<>
            <p className="muted" id="vocab-list-start">Từ vựng tiếng Anh bắt buộc phải nắm: {vocabTotal} mục · Đã nắm {vocabRows.filter((v) => mastered.has(v.id)).length}/{vocabRows.length} mục trang này · Trang {vocabPage + 1}</p>
            {vocabRows.map((v) => (
              <article className="card english-card" key={v.id}>
                <p className="meta">Grade {v.grade} · Bài: {v.lesson_vi} ({v.lesson}) · Gặp trong {v.freq} câu</p>
                <h2>{v.term} {v.ipa && <span className="muted">{v.ipa}</span>}</h2><p><strong>Nghĩa:</strong> {v.meaning}</p><div className="filters"><button onClick={() => speakTerm(v.term)}>🔊 Nghe</button><button onClick={() => speakTerm(v.term, 0.6)}>Nghe chậm</button></div>
                <label className="check"><input type="checkbox" checked={mastered.has(v.id)} onChange={() => toggleMastered(v.id)} /> Đã nắm từ này</label>
              </article>
            ))}
            {vocabRows.length === 0 && <section className="notice">Chưa có từ vựng khớp bộ lọc.</section>}
            <div className="pager no-print"><button disabled={vocabPage <= 0} onClick={() => { const pg = vocabPage - 1; setVocabPage(pg); void loadVocab(pg).then(() => scrollToListStart('vocab-list-start')); }}>Trang trước</button><button disabled={(vocabPage + 1) * pageSize >= vocabTotal} onClick={() => { const pg = vocabPage + 1; setVocabPage(pg); void loadVocab(pg).then(() => scrollToListStart('vocab-list-start')); }}>Trang sau</button></div>
          </>)}
          {englishMode === 'problems' && englishQuestions.map((p) => {
            const open = englishShowAllSolutions || englishOpenId === p.id;
            return (
              <article className="card english-card" key={p.id}>
                <p className="meta">ID {p.id} · Grade {p.grade} · Bài: {p.lesson_vi} ({p.lesson}) · Dạng: {p.dang_vi} ({p.dang}) · Mức: {p.level} · {QTYPE_LABEL[p.qtype]}{p.interesting ? ' · Câu hay' : ''}</p>
                <h2>{p.title}</h2>
                <div className="content"><MathText text={p.problem} /></div>
                {p.options?.length > 0 && <div className={`options-grid cols-${optionLayout(p.options)}`}>{p.options.map((op, i) => <span key={i}><strong>{'ABCD'[i]}.</strong> <MathText text={stripOptionPrefix(op)} /></span>)}</div>}
                <div className="vocab-row">{(p.vocabulary ?? []).map((v) => <span className="vocab-chip" key={v.term}><strong>{v.term}</strong>: {v.meaning}</span>)}</div>
                <div className="filters no-print">
                  <button className={open ? '' : 'primary'} onClick={() => setEnglishOpenId(open && !englishShowAllSolutions ? null : p.id)}>{open ? 'Ẩn lời giải' : 'Xem đáp án & lời giải'}</button>
                </div>
                {open && (
                  <div className="answer">
                    <p><strong>Answer:</strong> <MathText text={p.answer} /></p>
                    <div className="solution-grid">
                      <div><h3>Solution</h3><div className="content"><MathText text={p.solution_en} /></div></div>
                      <div><h3>Giải thích tiếng Việt</h3><div className="content"><MathText text={p.solution_vi} /></div></div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
          {englishMode === 'problems' && englishQuestions.length === 0 && <section className="notice">Chưa có câu khớp bộ lọc. Thầy đổi lớp/bài/dạng/mức hoặc xóa từ khóa tìm kiếm nhé.</section>}
          {englishMode === 'problems' && <div className="pager no-print">
            <button disabled={englishPage <= 0} onClick={() => { const pg = englishPage - 1; setEnglishPage(pg); void loadEnglish(pg).then(() => scrollToListStart('english-list-start')); }}>Trang trước</button>
            <button disabled={(englishPage + 1) * pageSize >= englishTotal} onClick={() => { const pg = englishPage + 1; setEnglishPage(pg); void loadEnglish(pg).then(() => scrollToListStart('english-list-start')); }}>Trang sau</button>
          </div>}
        </main>
      )}

      {tab === 'matrix' && !currentTabLockedForFree && (
        <main className="card no-print">
          <h2>Tạo đề theo ma trận</h2>
          <div className="filters">
            <label>Ngôn ngữ đề<select value={examLang} onChange={(e) => { const v = e.target.value as 'vi' | 'en'; setExamLang(v); if (v === 'en' && (examTitle === 'Đề Toán' || /^Đề Toán lớp/.test(examTitle))) setExamTitle(`Grade ${mGrade} Math Exam`); if (v === 'vi' && /^Grade \d+ Math Exam$/.test(examTitle)) setExamTitle('Đề Toán'); }}><option value="vi">Tiếng Việt</option><option value="en">Tiếng Anh</option></select></label>
            <div className="grade-pick"><span className="grade-pick-label">Lớp</span><div className="grade-pick-row">{levelGrades.map((g) => <button key={g} type="button" className={mGrade === g ? 'active' : ''} onClick={() => { setMGrade(g); setMChapter(''); setMLesson(''); setSelectedChapters([]); setSelectedLessons([]); setExcludedLessons([]); setLessonSearch(''); setSelectedDangs({}); setDangOpen(''); }}>{gradeLabel(g)}</button>)}</div></div>
            <section className="scope-panel">
              <div className="scope-head">
                <strong>Phạm vi kiểm tra</strong>
                <span className="muted">{(SCHOOL_LEVELS.find((l) => l.key === schoolLevel) ?? SCHOOL_LEVELS[2]).label} · {gradeLabel(mGrade)}</span>
              </div>
              <div className="scope-modes" role="tablist" aria-label="Phạm vi">
                <button type="button" className={scopeMode === 'lesson' ? 'active' : ''} onClick={() => setScopeMode('lesson')}>Theo bài (chọn nhiều bài)</button>
                <button type="button" className={scopeMode === 'chapter' ? 'active' : ''} onClick={() => setScopeMode('chapter')}>Theo chương</button>
                <button type="button" className={scopeMode === 'all' ? 'active' : ''} onClick={() => setScopeMode('all')}>Toàn khối</button>
              </div>
              <div className="scope-modes" role="tablist" aria-label="Học kì">
                <button type="button" className={semester === 'all' ? 'active' : ''} onClick={() => setSemester('all')}>Cả năm</button>
                <button type="button" className={semester === 'hk1' ? 'active' : ''} onClick={() => { setSemester('hk1'); setSelectedLessons((prev) => prev.filter((l) => semesterOfLesson(l, mGrade) === 'hk1' || semesterOfLesson(l, mGrade) === 'all')); setSelectedChapters((prev) => prev.filter((c) => semesterOfLesson(c, mGrade) === 'hk1' || semesterOfLesson(c, mGrade) === 'all')); }}>Học kì I</button>
                <button type="button" className={semester === 'hk2' ? 'active' : ''} onClick={() => { setSemester('hk2'); setSelectedLessons((prev) => prev.filter((l) => semesterOfLesson(l, mGrade) === 'hk2' || semesterOfLesson(l, mGrade) === 'all')); setSelectedChapters((prev) => prev.filter((c) => semesterOfLesson(c, mGrade) === 'hk2' || semesterOfLesson(c, mGrade) === 'all')); }}>Học kì II</button>
              </div>
              {(() => {
                const allDisplayLessons = scopeLessons.length ? scopeLessons : (ENGLISH_LESSONS[mGrade] ?? []).map((name) => ({ name: `Toán ${mGrade} KNTT — ${name}`, base: `Toán ${mGrade} KNTT`, count: 0 }));
                const displayLessons = semester === 'all' ? allDisplayLessons : allDisplayLessons.filter((l) => semesterOfLesson(l.name, mGrade) === semester || semesterOfLesson(l.name, mGrade) === 'all');
                const displayChapters = semester === 'all' ? scopeChapters : scopeChapters.filter((c) => semesterOfLesson(c.name, mGrade) === semester || semesterOfLesson(c.name, mGrade) === 'all');
                const q = lessonSearch.trim().toLowerCase();
                const shownLessons = q ? displayLessons.filter((l) => l.name.toLowerCase().includes(q)) : displayLessons;
                const selectedCount = scopeMode === 'lesson' ? displayLessons.filter((l) => selectedLessons.includes(l.name)).reduce((a, l) => a + l.count, 0) : scopeMode === 'chapter' ? displayLessons.filter((l) => selectedChapters.includes(baseChapter(l.name)) && !excludedLessons.includes(l.name)).reduce((a, l) => a + l.count, 0) : displayLessons.reduce((a, l) => a + l.count, 0);
                const selectedLessonN = scopeMode === 'lesson' ? displayLessons.filter((l) => selectedLessons.includes(l.name)).length : scopeMode === 'chapter' ? displayLessons.filter((l) => selectedChapters.includes(baseChapter(l.name)) && !excludedLessons.includes(l.name)).length : displayLessons.length;
                return (<>
                  <p className="scope-summary">Đã chọn <strong>{selectedLessonN}/{displayLessons.length} bài</strong>{selectedCount > 0 ? <> · <strong>{selectedCount.toLocaleString('vi-VN')} câu</strong> trong phạm vi</> : null}</p>
                  {scopeMode !== 'all' && (() => { const items = scopeMode === 'lesson' ? displayLessons.filter((l) => selectedLessons.includes(l.name)).map((l) => ({ key: lessonTitle(l.name) || l.name, label: lessonTitle(l.name) || l.name })) : displayChapters.filter((c) => selectedChapters.includes(c.name)).map((c) => ({ key: c.name, label: c.name })); if (!items.length) return null; const sum = items.reduce((a, it) => a + (scopePercents[it.key] ?? 0), 0); return (<div className="dang-picker"><p className="scope-summary"><strong>Chọn % số câu theo {scopeMode === 'lesson' ? 'bài' : 'chương'}</strong> <span className="muted">(để trống = chia đều; tổng đang là {sum}%)</span></p>{items.map((it) => (<label key={it.key} style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}><span>{it.label}</span><span><input type="number" min={0} max={100} style={{ width: 72 }} value={scopePercents[it.key] ?? ''} placeholder="%" onChange={(e) => setScopePercents({ ...scopePercents, [it.key]: Math.max(0, Math.min(100, Number(e.target.value))) })} /> %</span></label>))}<div className="scope-tools"><button type="button" onClick={() => { const each = Math.floor(100 / items.length); const next = { ...scopePercents }; items.forEach((it, i) => { next[it.key] = i === items.length - 1 ? 100 - each * (items.length - 1) : each; }); setScopePercents(next); }}>Chia đều 100%</button><button type="button" onClick={() => setScopePercents({})}>Xóa %</button></div></div>); })()}
                  {scopeMode === 'lesson' && (<>
                    <div className="scope-tools">
                      <input value={lessonSearch} onChange={(e) => setLessonSearch(e.target.value)} placeholder="Tìm bài…" aria-label="Tìm bài" />
                      <button type="button" onClick={() => setSelectedLessons(displayLessons.map((l) => l.name))}>Chọn tất cả bài</button>
                      <button type="button" onClick={() => setSelectedLessons([])}>Bỏ chọn</button>
                    </div>
                    {displayLessons.length === 0 && <span className="muted">Đang tải danh sách bài…</span>}
                    <div className="lesson-grid">
                      {shownLessons.map((l) => { const on = selectedLessons.includes(l.name); return (<label key={l.name} className={`lesson-chip ${on ? 'on' : ''}`}><input type="checkbox" checked={on} onChange={(e) => setSelectedLessons(e.target.checked ? [...selectedLessons, l.name] : selectedLessons.filter((x) => x !== l.name))} /><span>{lessonTitle(l.name) || l.name}</span>{l.count > 0 && <small>{l.count.toLocaleString('vi-VN')} câu</small>}</label>); })}
                    </div>
                    {shownLessons.length === 0 && displayLessons.length > 0 && <span className="muted">Không có bài khớp từ khóa.</span>}
                    {selectedLessons.length > 0 && (<div className="dang-picker">
                      <p className="scope-summary"><strong>Chọn dạng theo bài</strong> <span className="muted">(không tích dạng nào = lấy tất cả dạng của bài)</span></p>
                      {displayLessons.filter((l) => selectedLessons.includes(l.name)).map((l) => {
                        const title = lessonTitle(l.name) || l.name;
                        const key = `${mGrade}|${examLang}|${title}`;
                        const dangs = dangByLesson[key];
                        const chosen = selectedDangs[title] ?? [];
                        const open = dangOpen === title;
                        return (<div key={l.name} className="scope-chapter">
                          <button type="button" className="dang-head" onClick={() => { setDangOpen(open ? '' : title); if (!open) void loadDangsForLesson(l.name); }}>
                            <span>{open ? '▾' : '▸'} {title}</span>
                            <small>{chosen.length ? `đã chọn ${chosen.length} dạng` : 'tất cả dạng'}</small>
                          </button>
                          {open && (dangs ? (<div className="scope-lessons">
                            <div className="scope-tools">
                              <button type="button" onClick={() => setSelectedDangs({ ...selectedDangs, [title]: dangs.map((d) => d.name) })}>Chọn tất cả dạng</button>
                              <button type="button" onClick={() => { const next = { ...selectedDangs }; delete next[title]; setSelectedDangs(next); }}>Lấy tất cả dạng</button>
                            </div>
                            {dangs.map((d) => <label key={d.name}><input type="checkbox" checked={chosen.includes(d.name)} onChange={(e) => setSelectedDangs({ ...selectedDangs, [title]: e.target.checked ? [...chosen, d.name] : chosen.filter((x) => x !== d.name) })} /> {d.name} ({d.count} câu)</label>)}
                            {dangs.length === 0 && <span className="muted">Bài này chưa có dạng.</span>}
                          </div>) : <span className="muted">Đang tải dạng…</span>)}
                        </div>);
                      })}
                    </div>)}
                  </>)}
                  {scopeMode === 'chapter' && (<>
                    <div className="scope-tools">
                      <button type="button" onClick={() => { setSelectedChapters(displayChapters.map((c) => c.name)); setExcludedLessons([]); }}>Chọn tất cả chương và bài</button>
                      <button type="button" onClick={() => { setSelectedChapters([]); setExcludedLessons([]); }}>Bỏ chọn</button>
                    </div>
                    {scopeChapters.length === 0 && <span className="muted">Đang tải danh sách chương…</span>}
                    <div className="chapter-grid">
                      {displayChapters.map((c) => { const chapterLessons = displayLessons.filter((l) => baseChapter(l.name) === c.name); const chapterOn = selectedChapters.includes(c.name); return (<div key={c.name} className="scope-chapter"><label className={`lesson-chip ${chapterOn ? 'on' : ''}`}><input type="checkbox" checked={chapterOn} onChange={(e) => setSelectedChapters(e.target.checked ? [...selectedChapters, c.name] : selectedChapters.filter((x) => x !== c.name))} /><span><strong>{c.name}</strong></span><small>{c.count.toLocaleString('vi-VN')} câu</small></label>{chapterOn && <div className="scope-lessons">{chapterLessons.map((l) => <label key={l.name}><input type="checkbox" checked={!excludedLessons.includes(l.name)} onChange={(e) => setExcludedLessons(e.target.checked ? excludedLessons.filter((x) => x !== l.name) : [...excludedLessons, l.name])} /> {lessonTitle(l.name) || l.name} ({l.count} câu)</label>)}</div>}</div>); })}
                    </div>
                  </>)}
                  {scopeMode === 'all' && <p className="muted">Đề lấy câu từ {semester === 'hk1' ? 'Học kì I' : semester === 'hk2' ? 'Học kì II' : 'toàn bộ'} {gradeLabel(mGrade)} ({displayLessons.length} bài).</p>}
                </>);
              })()}
            </section>
            <label>Số mã đề<input type="number" min={1} max={50} value={numCodes} onChange={(e) => setNumCodes(Math.max(1, Math.min(50, Number(e.target.value))))} /></label>
          </div>
          <h3>Số câu theo mức</h3>
          <div className="filters">{LEVELS.map((l) => <label key={l}>{l}<input type="number" min={0} value={levelNeed[l]} onChange={(e) => { setManualLevels(true); setLevelNeed({ ...levelNeed, [l]: Math.max(0, Number(e.target.value)) }); }} /></label>)}</div>
          <h3>Số câu theo phần</h3>
          <div className="filters">{QTYPES.map((q) => <label key={q}>{partLabelOf(q)}<input type="number" min={0} value={partNeed[q]} onChange={(e) => { const next = { ...partNeed, [q]: Math.max(0, Number(e.target.value)) }; setPartNeed(next); setManualLevels(false); setLevelNeed(autoLevelNeed(next, partPoints)); }} /></label>)}</div>
          <h3>Điểm theo phần</h3>
          <div className="filters">{QTYPES.map((q) => <label key={q}>{partLabelOf(q)}<input type="number" min={0} step="0.25" value={partPoints[q]} onChange={(e) => { const next = { ...partPoints, [q]: Math.max(0, Number(e.target.value)) }; setPartPoints(next); setManualLevels(false); setLevelNeed(autoLevelNeed(partNeed, next)); }} /><span className="muted">{partNeed[q] > 0 ? `${fmtPts(partPoints[q] / partNeed[q], en)} ${en ? 'pts/question' : 'đ/câu'}` : '—'}</span></label>)}</div>
          <p className="muted">Tổng điểm đề: {fmtPoints(QTYPES.reduce((s, q) => s + (partNeed[q] > 0 ? partPoints[q] : 0), 0))} điểm. Điểm mỗi câu bằng điểm của phần chia cho số câu của phần đó. Tổng theo mức phải bằng tổng theo phần; thiếu câu sẽ báo rõ.</p>
          {(() => {
            const cap = {} as Record<Level, Record<QType, number>>;
            for (const l of LEVELS) { cap[l] = {} as Record<QType, number>; for (const q of QTYPES) cap[l][q] = 999; }
            const cells = manualLevels ? solveCellsForLevels(levelNeed, partNeed, partPoints, cap) : (solveTargetCells(partNeed, partPoints, cap) ?? buildCellCounts(levelNeed, partNeed, cap));
            const totalPts = QTYPES.reduce((a, q) => a + (partNeed[q] > 0 ? partPoints[q] : 0), 0);
            const totalQ = QTYPES.reduce((a, q) => a + partNeed[q], 0);
            const ptsByLevel = (levels: Level[]) => (cells ? QTYPES.reduce((a, q) => a + (partNeed[q] > 0 ? levels.reduce((b, l) => b + cells[l][q], 0) * (partPoints[q] / partNeed[q]) : 0), 0) : 0);
            const bhv = [
              { label: 'Biết (Nhận biết)', pts: ptsByLevel(['NB']), target: 40 },
              { label: 'Hiểu (Thông hiểu)', pts: ptsByLevel(['TH']), target: 30 },
              { label: 'Vận dụng', pts: ptsByLevel(['VD', 'VDC']), target: 30 },
            ];
            const nbPts = ptsByLevel(['NB']);
            const thPts = ptsByLevel(['TH']);
            const vdPts = ptsByLevel(['VD']);
            const vdcPts = ptsByLevel(['VDC']);
            const compRows = [
              { label: en ? 'Mathematical reasoning' : 'Tư duy & lập luận toán học', pts: nbPts + thPts / 2 },
              { label: en ? 'Mathematical problem solving' : 'Giải quyết vấn đề toán học', pts: thPts / 2 + vdPts },
              { label: en ? 'Mathematical modeling' : 'Mô hình hóa toán học', pts: vdcPts },
            ];
            const compCounts = distributeByWeights(totalQ, compRows.map((r) => r.pts));
            const tnkqPts = (partNeed.single > 0 ? partPoints.single : 0) + (partNeed.tf > 0 ? partPoints.tf : 0) + (partNeed.short > 0 ? partPoints.short : 0);
            const scopeListRaw = scopeLessons.filter((l) => scopeMode === 'all' ? (semester === 'all' || semesterOfLesson(l.name, mGrade) === semester || semesterOfLesson(l.name, mGrade) === 'all') : (scopeMode === 'chapter' ? (selectedChapters.includes(baseChapter(l.name)) && !excludedLessons.includes(l.name)) : selectedLessons.includes(l.name)));
            const scopeList = scopeListRaw.length ? scopeListRaw : ENGLISH_LESSONS[mGrade].map((name) => ({ name, base: '', count: 0 }));
            const totalPeriods = scopeList.reduce((a, l) => a + (lessonPeriods[lessonTitle(l.name) || l.name] ?? 1), 0);
            return (
              <section className="ratio-panel">
                <h3>{en ? 'Ratios & score allocation' : 'Tỉ lệ & phân bổ điểm'}</h3>
                <div className="ratio-grid">
                  <div className="ratio-card">
                    <h4>{en ? 'Knowing – Understanding – Applying (by score)' : 'Biết – Hiểu – Vận dụng (theo điểm)'}</h4>
                    {bhv.map((r) => (
                      <div className="ratio-row" key={r.label}>
                        <span>{r.label}</span>
                        <span className="ratio-bar"><span style={{ width: `${totalPts > 0 ? Math.min(100, (r.pts / totalPts) * 100) : 0}%` }} /></span>
                        <strong>{totalPts > 0 ? `${((r.pts / totalPts) * 100).toFixed(1).replace('.', ',')}%` : '—'}</strong>
                        <small>{en ? 'target' : 'mục tiêu'} {r.target}%</small>
                      </div>
                    ))}
                    <p className="muted">Theo Công văn 7991/BGDĐT-GDTrH: Nhận biết khoảng 40% – Thông hiểu khoảng 30% – Vận dụng khoảng 30% điểm; trắc nghiệm khách quan {totalPts > 0 ? `${((tnkqPts / totalPts) * 100).toFixed(0)}%` : '—'} – Tự luận {totalPts > 0 ? `${(((totalPts - tnkqPts) / totalPts) * 100).toFixed(0)}%` : '—'} (chuẩn 70% – 30%).</p>
                  </div>
                  <div className="ratio-card">
                    <h4>{en ? 'Mathematical competency ratios (auto)' : 'Tỉ lệ năng lực toán học (tự tính)'}</h4>
                    {compRows.map((r, i) => (
                      <div className="ratio-row" key={r.label}>
                        <span>{r.label}</span>
                        <strong>{totalPts > 0 ? `${((r.pts / totalPts) * 100).toFixed(1).replace('.', ',')}%` : '—'}</strong>
                        <small>{compCounts[i]} {en ? 'questions' : 'câu'} · {fmtPts(r.pts, en)} {en ? 'points' : 'điểm'}</small>
                      </div>
                    ))}
                    <p className="muted">Tự tính từ mức độ của ma trận: Nhận biết và một nửa Thông hiểu → Tư duy & lập luận; một nửa Thông hiểu và Vận dụng → Giải quyết vấn đề; Vận dụng cao → Mô hình hóa.</p>
                  </div>
                  <div className="ratio-card">
                    <h4>{en ? 'Score by teaching periods' : 'Điểm theo số tiết học'}</h4>
                    <p>Tổng số tiết phạm vi: <strong>{totalPeriods || '—'}</strong> · Điểm/tiết: <strong>{totalPeriods > 0 ? fmtPoints(totalPts / totalPeriods) : '—'}</strong> · Câu/tiết: <strong>{totalPeriods > 0 ? (totalQ / totalPeriods).toFixed(2).replace('.', ',') : '—'}</strong></p>
                    <p className="muted">App tự tính % điểm từng bài = số tiết của bài ÷ tổng số tiết × tổng điểm, rồi phân bổ câu/điểm vào ma trận theo tỉ lệ đó. Thầy chỉ cần đúng số tiết theo phân phối chương trình của trường.</p>
                  </div>
                </div>
                {scopeList.length > 0 ? (
                  <div className="period-list">
                    <strong>{en ? 'Periods by lesson' : 'Số tiết theo bài'}</strong>
                    {scopeList.map((l) => (
                      <label key={l.name}><span>{en ? lessonEnName(l.name) : (lessonTitle(l.name) || l.name)}</span><input type="number" min={0} step="0.5" value={lessonPeriods[lessonTitle(l.name) || l.name] ?? 1} onChange={(e) => setLessonPeriods({ ...lessonPeriods, [lessonTitle(l.name) || l.name]: Math.max(0, Number(e.target.value)) })} aria-label={`Số tiết ${l.name}`} /></label>
                    ))}
                  </div>
                ) : <p className="muted">Chọn phạm vi theo chương/bài hoặc chờ tải danh sách bài để nhập số tiết từng bài.</p>}
              </section>
            );
          })()}
          <button className="primary" onClick={() => void generateExam()}>Sinh mã đề</button>
          {examLang === 'en' && <p className="muted">Đề tiếng Anh lấy từ kho Toán tiếng Anh theo đúng ma trận mức × phần; thầy in hoặc xuất file trực tiếp ở mục In đề.</p>}
          {(() => { const cap = {} as Record<Level, Record<QType, number>>; for (const l of LEVELS) { cap[l] = {} as Record<QType, number>; for (const q of QTYPES) cap[l][q] = 999; } const cells = manualLevels ? solveCellsForLevels(levelNeed, partNeed, partPoints, cap) : (solveTargetCells(partNeed, partPoints, cap) ?? buildCellCounts(levelNeed, partNeed, cap));
            const groups: { key: string; label: string; levels: Level[] }[] = [{ key: 'B', label: en ? 'Knowing' : 'Biết', levels: ['NB'] }, { key: 'H', label: en ? 'Understanding' : 'Hiểu', levels: ['TH'] }, { key: 'VD', label: en ? 'Applying' : 'VD', levels: ['VD', 'VDC'] }];
            const partGroup: Record<QType, string> = en ? { single: 'DT1', tf: 'DT2', short: 'DT3', essay: 'Free response' } : { single: 'DT1', tf: 'DT2', short: 'DT3', essay: 'Tự luận' };
            const codeOf: Record<QType, string> = en ? { single: 'MC', tf: 'TF', short: 'SA', essay: 'FR' } : { single: 'TNNLC', tf: 'TNĐS', short: 'TLN', essay: 'TL' };
            const yeuCau: Record<string, string> = en ? { B: 'Knowing: recognize the basic concepts, definitions and properties of the content.', H: 'Understanding: understand and directly apply knowledge and properties to familiar problems.', VD: 'Applying: apply knowledge to solve problems, including real-life problems.' } : { B: 'Nhận biết: nhận biết được các khái niệm, định nghĩa, tính chất cơ bản của nội dung.', H: 'Thông hiểu: hiểu và áp dụng trực tiếp kiến thức, tính chất vào bài toán quen thuộc.', VD: 'Vận dụng: vận dụng kiến thức để giải quyết bài toán, kể cả bài toán thực tiễn.' };
            const lessonsAll = scopeLessons.filter((l) => scopeMode === 'all' ? (semester === 'all' || semesterOfLesson(l.name, mGrade) === semester || semesterOfLesson(l.name, mGrade) === 'all') : (scopeMode === 'chapter' ? (selectedChapters.includes(baseChapter(l.name)) && !excludedLessons.includes(l.name)) : selectedLessons.includes(l.name)));
            const lessons = lessonsAll.length ? lessonsAll : [{ name: lessonTitle(mLesson) || `Toàn khối ${mGrade}`, count: 0 }];
            const dist: Record<string, number>[] = lessons.map(() => ({}));
            if (cells) { const weights = lessons.map((l) => lessonPeriods[lessonTitle(l.name) || l.name] ?? 1); for (const q of QTYPES) { for (const g of groups) { const total = g.levels.reduce((a, l) => a + cells[l][q], 0); const alloc = distributeByWeights(total, weights); alloc.forEach((v, idx) => { if (v > 0) dist[idx][`${q}|${g.key}`] = v; }); } } }
            const ptsOf = (i: number, q: QType, gk: string) => (partNeed[q] > 0 ? (dist[i][`${q}|${gk}`] ?? 0) * (partPoints[q] / partNeed[q]) : 0);
            const totalPts = QTYPES.reduce((a, q) => a + (partNeed[q] > 0 ? partPoints[q] : 0), 0);
            const pct = (v: number) => `${(totalPts > 0 ? (v / totalPts) * 100 : 0).toFixed(1).replace('.', en ? '.' : ',')}%`;
            const chapters: { name: string; idx: number[] }[] = [];
            lessons.forEach((l, i) => { const ch = baseChapter(l.name) || l.name; const f = chapters.find((c) => c.name === ch); if (f) f.idx.push(i); else chapters.push({ name: ch, idx: [i] }); });
            return (<>
            <h3>{en ? `I. EXAM MATRIX — GRADE ${mGrade} MATHEMATICS (Time: ${duration} minutes)` : `I. MA TRẬN ĐỀ KIỂM TRA — MÔN TOÁN – LỚP ${mGrade} (Thời gian: ${duration} phút)`}</h3>
            <div style={{ overflowX: 'auto' }}><table className="dt-table"><thead>
              <tr><th rowSpan={3}>TT</th><th rowSpan={3}>{en ? 'Chapter/Topic' : 'Chương/Chủ đề'}</th><th rowSpan={3}>{en ? 'Content' : 'Nội dung'}</th><th colSpan={9}>{en ? 'Assessment level' : 'Mức độ đánh giá'}</th><th colSpan={3}>{en ? 'Total' : 'Tổng'}</th><th rowSpan={3}>{en ? 'Ratio' : 'Tỉ lệ'}</th></tr>
              <tr>{DT_COLS.map((d) => <th key={d.q} colSpan={d.groups.length} style={{ background: `#${d.shade}` }}>{d.label}</th>)}<th colSpan={3}></th></tr>
              <tr>{DT_COLS.flatMap((d) => d.groups.map((g) => <th key={`${d.q}${g}`} style={{ background: `#${d.shade}` }}>{groupLabel(g)}</th>))}{groups.map((g) => <th key={g.key}>{groupLabel(g.key)}</th>)}</tr>
            </thead><tbody>
              {chapters.map((ch, ci) => ch.idx.map((i, ri) => { const lp = QTYPES.reduce((a, q) => a + groups.reduce((b, g) => b + ptsOf(i, q, g.key), 0), 0); return (<tr key={i}>{ri === 0 && <td rowSpan={ch.idx.length}><strong>{ci + 1}</strong></td>}{ri === 0 && <td rowSpan={ch.idx.length}><strong>{en ? lessonEnName(ch.name) : ch.name}</strong></td>}<td><em>{en ? lessonEnName(lessons[i].name) : (lessonTitle(lessons[i].name) || lessons[i].name)}</em></td>{DT_COLS.flatMap((d) => d.groups.map((g) => <td key={`${d.q}${g}`} style={{ background: `#${d.shade}`, whiteSpace: 'pre-line' }}>{generated.length ? codesInCell(lessons[i].name, d.q, g) : (dist[i][`${d.q}|${g}`] || '')}</td>))}{groups.map((g) => <td key={g.key}><strong>{QTYPES.reduce((a, q) => a + (dist[i][`${q}|${g.key}`] ?? 0) * (q === 'tf' ? 4 : 1), 0) || ''}</strong></td>)}<td>{pct(lp)}</td></tr>); }))}
              <tr><td colSpan={3}><strong>{en ? 'Total prompts' : 'Tổng số lệnh hỏi'}</strong></td>{DT_COLS.flatMap((d) => d.groups.map((g) => <td key={`${d.q}${g}`} style={{ background: `#${d.shade}` }}><strong>{cells ? groupLevels(g).reduce((a, l) => a + cells[l][d.q], 0) * (d.q === 'tf' ? 4 : 1) || '' : ''}</strong></td>))}{groups.map((g) => <td key={g.key}><strong>{QTYPES.reduce((a, q) => a + (cells ? g.levels.reduce((b, l) => b + cells[l][q], 0) : 0) * (q === 'tf' ? 4 : 1), 0)}</strong></td>)}<td></td></tr>
              <tr><td colSpan={3}><strong>{en ? 'Total score' : 'Tổng điểm'}</strong></td>{DT_COLS.flatMap((d) => d.groups.map((g) => <td key={`${d.q}${g}`} style={{ background: `#${d.shade}` }}><strong>{fmtPts(partNeed[d.q] > 0 && cells ? groupLevels(g).reduce((b, l) => b + cells[l][d.q], 0) * (partPoints[d.q] / partNeed[d.q]) : 0, en)}</strong></td>))}{groups.map((g) => <td key={g.key}><strong>{fmtPts(QTYPES.reduce((a, q) => a + (partNeed[q] > 0 && cells ? g.levels.reduce((b, l) => b + cells[l][q], 0) * (partPoints[q] / partNeed[q]) : 0), 0), en)}</strong></td>)}<td><strong>{fmtPts(totalPts, en)}</strong></td></tr>
              <tr style={{ background: '#ffff00' }}><td colSpan={3}><strong>{en ? 'Percentage' : 'Tỉ lệ %'}</strong></td>{DT_COLS.map((d) => <td key={d.q} colSpan={d.groups.length}><strong>{pct(partPoints[d.q]).replace('%', '')}</strong></td>)}<td colSpan={2}><strong>{pct(QTYPES.reduce((a, q) => a + (partNeed[q] > 0 && cells ? (cells.NB[q] + cells.TH[q]) * (partPoints[q] / partNeed[q]) : 0), 0)).replace('%', '')}</strong></td><td><strong>{pct(QTYPES.reduce((a, q) => a + (partNeed[q] > 0 && cells ? (cells.VD[q] + cells.VDC[q]) * (partPoints[q] / partNeed[q]) : 0), 0)).replace('%', '')}</strong></td><td><strong>100</strong></td></tr>
            </tbody></table></div>
            <p><em><strong>{en ? 'Note:' : 'Lưu ý:'}</strong> {en ? `DT1 (multiple choice): ${fmtPts(partNeed.single > 0 ? partPoints.single / partNeed.single : 0, true)} points/question; DT2 (true/false): ${fmtPts(partNeed.tf > 0 ? partPoints.tf / partNeed.tf / 4 : 0, true)} points/statement; DT3 (short answer): ${fmtPts(partNeed.short > 0 ? partPoints.short / partNeed.short : 0, true)} points/question; Free response: ${fmtPts(partNeed.essay > 0 ? partPoints.essay / partNeed.essay : 0, true)} points/question.` : `DT1 (Trắc nghiệm bốn lựa chọn): ${fmtPts(partNeed.single > 0 ? partPoints.single / partNeed.single : 0, false)} điểm/câu; DT2 (Trắc nghiệm Đúng/Sai): ${fmtPts(partNeed.tf > 0 ? partPoints.tf / partNeed.tf / 4 : 0, false)} điểm/ý; DT3 (Trắc nghiệm trả lời ngắn): ${fmtPts(partNeed.short > 0 ? partPoints.short / partNeed.short : 0, false)} điểm/câu; Tự luận: ${fmtPts(partNeed.essay > 0 ? partPoints.essay / partNeed.essay : 0, false)} điểm/câu.`}</em></p>
            <h3>{en ? `II. EXAM SPECIFICATION — GRADE ${mGrade} MATHEMATICS` : `II. BẢN ĐẶC TẢ MA TRẬN ĐỀ KIỂM TRA MÔN TOÁN - LỚP ${mGrade}`}</h3>
            <div style={{ overflowX: 'auto' }}><table className="dt-table"><thead>
              <tr><th rowSpan={3}>TT</th><th rowSpan={3}>{en ? 'Chapter/Topic' : 'Chương/Chủ đề'}</th><th rowSpan={3}>{en ? 'Content' : 'Nội dung'}</th><th rowSpan={3}>{en ? 'Learning outcomes' : 'Yêu cầu cần đạt'}</th><th colSpan={9}>{en ? 'Questions by level' : 'Số câu hỏi ở các mức độ đánh giá'}</th></tr>
              <tr>{DT_COLS.map((d) => <th key={d.q} colSpan={d.groups.length} style={{ background: `#${d.shade}` }}>{d.label}</th>)}</tr>
              <tr>{DT_COLS.flatMap((d) => d.groups.map((g) => <th key={`${d.q}${g}`} style={{ background: `#${d.shade}` }}>{groupLabel(g)}</th>))}</tr>
            </thead><tbody>
              {chapters.map((ch, ci) => ch.idx.map((i, ri) => (<tr key={i}>{ri === 0 && <td rowSpan={ch.idx.length}><strong>{ci + 1}</strong></td>}{ri === 0 && <td rowSpan={ch.idx.length}><strong>{en ? lessonEnName(ch.name) : ch.name}</strong></td>}<td><em>{en ? lessonEnName(lessons[i].name) : (lessonTitle(lessons[i].name) || lessons[i].name)}</em></td><td style={{ textAlign: 'left', whiteSpace: 'pre-line' }}>{groups.filter((g) => QTYPES.some((q) => (dist[i][`${q}|${g.key}`] ?? 0) > 0)).map((g) => yeuCau[g.key]).join('\n')}</td>{DT_COLS.flatMap((d) => d.groups.map((g) => <td key={`${d.q}${g}`} style={{ background: `#${d.shade}` }}>{(dist[i][`${d.q}|${g}`] ?? 0) * (d.q === 'tf' ? 4 : 1) || ''}</td>))}</tr>)))}
              <tr><td colSpan={4}><strong>{en ? 'Total prompts' : 'Tổng số lệnh hỏi'}</strong></td>{DT_COLS.flatMap((d) => d.groups.map((g) => <td key={`${d.q}${g}`} style={{ background: `#${d.shade}` }}><strong>{cells ? groupLevels(g).reduce((a, l) => a + cells[l][d.q], 0) * (d.q === 'tf' ? 4 : 1) || '' : ''}</strong></td>))}</tr>
              <tr><td colSpan={4}><strong>{en ? 'Total score' : 'Tổng điểm'}</strong></td>{DT_COLS.flatMap((d) => d.groups.map((g) => <td key={`${d.q}${g}`} style={{ background: `#${d.shade}` }}><strong>{fmtPts(partNeed[d.q] > 0 && cells ? groupLevels(g).reduce((b, l) => b + cells[l][d.q], 0) * (partPoints[d.q] / partNeed[d.q]) : 0, en)}</strong></td>))}</tr>
              <tr style={{ background: '#ffff00' }}><td colSpan={4}><strong>{en ? 'Percentage' : 'Tỉ lệ %'}</strong></td>{DT_COLS.map((d) => <td key={d.q} colSpan={d.groups.length}><strong>{pct(partPoints[d.q]).replace('%', '')}</strong></td>)}</tr>
            </tbody></table></div>
            {generated.length > 0 && (<>
            <h3>{en ? 'Question levels by exam code' : 'Mức độ từng câu theo mã đề'}</h3>
            <div style={{ overflowX: 'auto' }}><table><thead><tr>{questionLevelDetailRows()[0].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{questionLevelDetailRows().slice(1).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{j === 3 ? <strong>{c}</strong> : c}</td>)}</tr>)}</tbody></table></div>
            </>)}
          </>); })()}
          <div className="filters">
            <label>Tên đề<input value={examTitle} onChange={(e) => setExamTitle(e.target.value)} /></label>
            <label>Thời gian (phút)<input type="number" min={1} value={duration} onChange={(e) => setDuration(Math.max(1, Number(e.target.value)))} /></label>
            <label>Lớp giao bài<select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)}><option value="">Không gắn lớp</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name} — lớp {c.grade}</option>)}</select></label>
            <button className="primary" onClick={() => void saveGeneratedAsAssignment(false)} disabled={!generated.length}>Lưu đề</button>
            <button onClick={() => void saveGeneratedAsAssignment(true)} disabled={!generated.length}>Lưu & giao bài</button>
            <button className="primary" onClick={() => void downloadExamBundle()} disabled={!generated.length}>Tải đề + ma trận + đặc tả</button><button onClick={downloadMatrixOnly}>Tải ma trận</button><button onClick={downloadSpecOnly}>Tải bảng đặc tả</button>
            <button onClick={() => void exportDocx('de')} disabled={!generated.length}>Xuất đề DOCX</button>
            <button onClick={() => void exportDocx('dapan')} disabled={!generated.length}>Xuất đáp án DOCX</button>
            <button onClick={() => exportPdf('de')} disabled={!generated.length}>Xuất đề PDF</button>
            <button onClick={() => exportPdf('dapan')} disabled={!generated.length}>Xuất đáp án PDF</button>
            <button onClick={() => exportLatex('de')} disabled={!generated.length}>Xuất đề LaTeX</button>
            <button onClick={() => exportLatex('dapan')} disabled={!generated.length}>Xuất đáp án LaTeX</button>
          </div>
          {matrixMsg && <p className="notice">{matrixMsg}</p>}
          {generated.length > 0 && (
            <section className="card answer-key">
              <h3>{en ? 'Answer key' : 'Đáp án ở cuối đề'}</h3>
              <p className="muted">Kiểm tra nhanh đáp án ngay sau khi sinh đề để không bị sót trước khi lưu/giao bài. File đề cho học sinh vẫn tách riêng; file đáp án xuất riêng kèm lời giải.</p>
              {generated.map((code) => (
                <article className="question" key={code.code}>
                  <p><strong>{en ? 'Code' : 'Mã đề'} {String(code.code).padStart(2, '0')}</strong></p>
                  {QTYPES.map((qt) => {
                    const qs = code.questions.filter((q) => q.qtype === qt);
                    if (!qs.length) return null;
                    return <p key={qt}><strong>{partLabelOf(qt)}:</strong> {qs.map((q, i) => <span key={q.id}>{en ? 'Question' : 'Câu'} {i + 1}: <MathText text={q.correct} />{i < qs.length - 1 ? ' · ' : ''}</span>)}</p>;
                  })}
                </article>
              ))}
            </section>
          )}
          <section className="card">
            <h3>Đề đã lưu</h3>
            {!session && <p className="muted">Đăng nhập giáo viên để lưu và xem các đề đã tạo.</p>}
            {session && exams.length === 0 && <p className="muted">Chưa có đề nào được lưu. Sinh mã đề rồi bấm “Lưu đề” nhé.</p>}
            {session && exams.length > 0 && <div className="filters"><label>Tìm đề đã lưu<input value={examSearch} onChange={(e) => setExamSearch(e.target.value)} placeholder="Nhập tên đề, bài hoặc lớp…" /></label></div>}
            {session && exams.length > 0 && filteredExams.length === 0 && <p className="muted">Chưa có đề ở cấp đang chọn, hoặc không tìm thấy đề phù hợp.</p>}
            {session && filteredExams.map((ex) => (
              <article className="question" key={ex.id}>
                <p><strong>{ex.title}</strong> · Lớp {ex.grade} · {(ex.codes ?? []).length} mã đề · {ex.duration_minutes ?? 45} phút</p>
                <p className="meta">{ex.scope_lesson || ex.scope_chapter || 'Toàn khối'}{ex.created_at ? ` · ${new Date(ex.created_at).toLocaleString('vi-VN')}` : ''}</p>
                <div className="filters">
                  <button onClick={() => void openSavedExam(ex)}>Xem / In đề</button>
                  <button onClick={() => void assignSavedExam(ex)}>Giao bài</button>
                  <button onClick={() => void duplicateSavedExam(ex)}>Nhân bản</button>
                  <button onClick={() => void deleteSavedExam(ex)}>Xóa</button>
                </div>
              </article>
            ))}
          </section>
        </main>
      )}

      {tab === 'created' && !currentTabLockedForFree && (
        <main>
          <section className="card">
            <h3>Danh sách đề đã tạo</h3>
            {!session && <p className="muted">Đăng nhập giáo viên để xem các đề đã tạo và đã lưu.</p>}
            {session && exams.length === 0 && <p className="muted">Chưa có đề nào. Vào mục Tạo đề theo ma trận để sinh mã đề, đề sẽ tự lưu vào đây.</p>}
            {session && exams.length > 0 && <div className="filters"><label>Tìm đề đã tạo<input value={examSearch} onChange={(e) => setExamSearch(e.target.value)} placeholder="Nhập tên đề, bài hoặc lớp…" /></label></div>}
            {session && exams.length > 0 && filteredExams.length === 0 && <p className="muted">Chưa có đề ở cấp đang chọn, hoặc không tìm thấy đề phù hợp.</p>}
            {session && filteredExams.map((ex) => (
              <article className="question" key={ex.id}>
                <p><strong>{ex.title}</strong> · Lớp {ex.grade} · {(ex.codes ?? []).length} mã đề · {ex.duration_minutes ?? 45} phút</p>
                <p className="meta">{ex.scope_lesson || ex.scope_chapter || 'Toàn khối'}{ex.created_at ? ` · ${new Date(ex.created_at).toLocaleString('vi-VN')}` : ''}</p>
                <div className="filters">
                  <button className="primary" onClick={() => void openCreatedExam(ex)}>Xem ma trận & đáp án</button>
                  <button onClick={() => void openSavedExam(ex)}>In đề</button>
                  <button onClick={() => void assignSavedExam(ex)}>Giao bài</button>
                  <button onClick={() => void duplicateSavedExam(ex)}>Nhân bản</button>
                  <button onClick={() => void deleteSavedExam(ex)}>Xóa</button>
                </div>
              </article>
            ))}
          </section>
          {createdExam && createdCodes.length > 0 && (() => {
            const code = createdCodes[Math.min(createdCodeIdx, createdCodes.length - 1)];
            const bhvOf = (l: Level) => (l === 'NB' ? 'Biết' : l === 'TH' ? 'Hiểu' : 'VD');
            const bhvLabel = (g: string) => (en ? ({ 'Biết': 'Knowing', 'Hiểu': 'Understanding', 'VD': 'Applying' } as Record<string, string>)[g] ?? g : g);
            const partLabel: Record<QType, string> = en ? { single: 'Multiple choice', tf: 'True/False', short: 'Short answer', essay: 'Free response' } : { single: 'TN nhiều lựa chọn', tf: 'TN đúng - sai', short: 'TN trả lời ngắn', essay: 'Tự luận' };
            const partCode: Record<QType, string> = en ? { single: 'MC', tf: 'TF', short: 'SA', essay: 'FR' } : { single: 'TNNLC', tf: 'TNĐS', short: 'TLN', essay: 'TL' };
            const rowsMap = new Map<string, { chapter: string; lesson: string; qs: Question[] }>();
            for (const q of code.questions) {
              const lesson = (q.lesson ?? '').trim() || lessonTitle(q.chapter) || q.chapter;
              const key = lessonKey(`${baseChapter(q.chapter)} — ${lesson}`);
              if (!rowsMap.has(key)) rowsMap.set(key, { chapter: baseChapter(q.chapter), lesson, qs: [] });
              rowsMap.get(key)!.qs.push(q);
            }
            const order = ENGLISH_LESSONS[createdExam.grade] ?? [];
            const rows = [...rowsMap.values()].sort((a, b) => {
              const ia = order.indexOf(a.lesson); const ib = order.indexOf(b.lesson);
              if (ia >= 0 && ib >= 0) return ia - ib;
              if (ia >= 0) return -1;
              if (ib >= 0) return 1;
              return a.lesson.localeCompare(b.lesson, 'vi');
            });
            const totalPts = code.questions.reduce((a, q) => a + Number(q.points || 0), 0);
            const cnt = (qs: Question[], part: QType, g: string) => qs.filter((q) => q.qtype === part && bhvOf(q.level) === g).length;
            const pts = (qs: Question[]) => qs.reduce((a, q) => a + Number(q.points || 0), 0);
            return (
              <>
                <section className="card">
                  <h3>{createdExam.title} — {en ? `Grade ${createdExam.grade}` : `Lớp ${createdExam.grade}`}</h3>
                  <div className="filters">
                    {createdCodes.map((c, i) => <button key={c.code} className={i === createdCodeIdx ? 'primary' : ''} onClick={() => setCreatedCodeIdx(i)}>{en ? 'Code' : 'Mã đề'} {String(c.code).padStart(2, '0')}</button>)}
                    <button onClick={() => setTab('print')}>In đề / Xuất file</button>
                  </div>
                  <h4>{en ? `Quick view — Code ${String(code.code).padStart(2, '0')}` : `Xem nhanh đề — Mã ${String(code.code).padStart(2, '0')}`}</h4>
                  {QTYPES.map((qt) => {
                    const qs = code.questions.filter((q) => q.qtype === qt);
                    if (!qs.length) return null;
                    return (
                      <div key={qt}>
                        <h5>{partLabel[qt]}</h5>
                        {qs.map((q, i) => (
                          <article className="question" key={q.id}>
                            <p><strong>{en ? 'Question' : 'Câu'} {i + 1}.</strong> <span className="level-badge">{en ? 'Level' : 'Mức'} {q.level}</span> <MathText text={stripSourcePrefix(q.content)} /></p>
                            {q.image_url ? <img className="figure" src={q.image_url} alt="Hình minh họa" /> : <AutoFigure content={q.content} />}
                            {q.options?.length > 0 && <div className={`options-grid cols-${q.qtype === 'tf' ? 1 : optionLayout(q.options)}`}>{q.options.map((op, oi) => <span key={oi}><strong>{q.qtype === 'tf' ? `${'abcd'[oi] ?? oi + 1})` : `${'ABCD'[oi] ?? oi + 1}.`}</strong> <MathText text={stripOptionPrefix(op)} /></span>)}</div>}
                          </article>
                        ))}
                      </div>
                    );
                  })}
                  <h4>{en ? `Exam matrix (Code ${String(code.code).padStart(2, '0')})` : `Ma trận đề (Mã ${String(code.code).padStart(2, '0')})`}</h4>
                  <div className="tablewrap"><table className="matrix-table">
                    <thead><tr><th>{en ? 'No.' : 'TT'}</th><th>{en ? 'Chapter/Topic' : 'Chương/chủ đề'}</th><th>{en ? 'Content/Unit' : 'Nội dung/đơn vị kiến thức'}</th>{QTYPES.map((p) => <th key={p} colSpan={3}>{p === 'essay' ? (en ? 'Free response' : 'Tự luận') : `DT${QTYPES.indexOf(p) + 1}`}</th>)}<th>{en ? 'Score' : 'Tổng điểm'}</th><th>{en ? '%' : 'Tỉ lệ %'}</th></tr>
                    <tr><th colSpan={3}></th>{QTYPES.map((p) => <Fragment key={p}><th>{en ? 'Knowing' : 'Biết'}</th><th>{en ? 'Understanding' : 'Hiểu'}</th><th>{en ? 'Applying' : 'VD'}</th></Fragment>)}<th></th><th></th></tr></thead>
                    <tbody>
                      {rows.map((r, i) => (
                        <tr key={r.lesson}><td>{i + 1}</td><td>{en ? lessonEnName(r.lesson) : r.chapter}</td><td>{en ? lessonEnName(r.lesson) : r.lesson}</td>
                          {QTYPES.map((p) => <Fragment key={p}>{['Biết', 'Hiểu', 'VD'].map((g) => <td key={g}>{code.questions.filter((q) => q.qtype === p).map((q, qi) => ({ q, qi })).filter(({ q }) => r.qs.includes(q) && bhvOf(q.level) === g).map(({ qi }) => p === 'tf' ? `C${qi + 1}a-d` : `C${qi + 1}`).join(' ')}</td>)}</Fragment>)}
                          <td>{fmtPts(pts(r.qs), en)}</td><td>{totalPts > 0 ? `${((pts(r.qs) / totalPts) * 100).toFixed(1).replace('.', en ? '.' : ',')}%` : ''}</td></tr>
                      ))}
                      <tr><td colSpan={3}><strong>{en ? 'Total prompts' : 'Tổng số lệnh hỏi'}</strong></td>{QTYPES.map((p) => <Fragment key={p}><td>{cnt(code.questions, p, 'Biết') || ''}</td><td>{cnt(code.questions, p, 'Hiểu') || ''}</td><td>{cnt(code.questions, p, 'VD') || ''}</td></Fragment>)}<td><strong>{fmtPts(totalPts, en)}</strong></td><td><strong>100%</strong></td></tr>
                    </tbody>
                  </table></div>
                  <h4>{en ? 'Exam specification' : 'Bản đặc tả ma trận đề kiểm tra'}</h4>
                  <div className="tablewrap"><table className="matrix-table">
                    <thead><tr><th>{en ? 'No.' : 'STT'}</th><th>{en ? 'Chapter/Topic' : 'Chương/chủ đề'}</th><th>{en ? 'Content/Unit' : 'Nội dung/đơn vị kiến thức'}</th><th>{en ? 'Assessment level' : 'Mức độ kiểm tra, đánh giá'}</th><th>{en ? 'Questions by cognitive level' : 'Số câu hỏi theo mức độ nhận thức'}</th></tr></thead>
                    <tbody>
                      {rows.map((r, i) => (
                        <tr key={r.lesson}><td>{i + 1}</td><td>{en ? lessonEnName(r.lesson) : r.chapter}</td><td>{en ? lessonEnName(r.lesson) : r.lesson}</td>
                          <td>{[...new Set(r.qs.map((q) => `${q.dang} (${bhvLabel(bhvOf(q.level))})`))].join('; ')}</td>
                          <td>{QTYPES.flatMap((p) => ['Biết', 'Hiểu', 'VD'].map((g) => { const n = cnt(r.qs, p, g); return n ? `${n}${partCode[p]}-${bhvLabel(g)}` : ''; })).filter(Boolean).join(', ')}</td></tr>
                      ))}
                    </tbody>
                  </table></div>
                  <h4>{en ? `Question levels — Code ${String(code.code).padStart(2, '0')}` : `Mức độ từng câu — Mã ${String(code.code).padStart(2, '0')}`}</h4>
                  <div className="tablewrap"><table className="matrix-table">
                    <thead><tr><th>{en ? 'Part' : 'Phần'}</th><th>{en ? 'Question' : 'Câu'}</th><th>{en ? 'Level' : 'Mức độ'}</th><th>{en ? 'Lesson' : 'Bài'}</th><th>{en ? 'Type' : 'Dạng'}</th></tr></thead>
                    <tbody>
                      {QTYPES.flatMap((qt) => code.questions.filter((q) => q.qtype === qt).map((q, i) => (
                        <tr key={q.id}><td>{partLabel[qt]}</td><td>{en ? 'Question' : 'Câu'} {i + 1}</td><td><strong>{q.level}</strong></td><td>{en ? lessonEnName(q.lesson || q.chapter) : (lessonTitle(q.lesson || q.chapter) || q.lesson || q.chapter)}</td><td>{q.dang}</td></tr>
                      )))}
                    </tbody>
                  </table></div>
                </section>
                <section className="card">
                  <h3>{en ? `Answers & solutions — Code ${String(code.code).padStart(2, '0')}` : `Đáp án & lời giải — Mã đề ${String(code.code).padStart(2, '0')}`}</h3>
                  <div className="tablewrap"><table className="matrix-table">
                    <thead><tr><th>{en ? 'Question' : 'Câu'}</th><th>{en ? 'Part' : 'Phần'}</th><th>{en ? 'Level' : 'Mức'}</th><th>{en ? 'Answer' : 'Đáp án'}</th><th>{en ? 'Solution' : 'Lời giải'}</th></tr></thead>
                    <tbody>
                      {code.questions.map((q, i) => (
                        <tr key={q.id}><td>{i + 1}</td><td>{partLabel[q.qtype]}</td><td>{q.level}</td><td><MathText text={q.correct || '—'} /></td><td><MathText text={q.explanation || '—'} /></td></tr>
                      ))}
                    </tbody>
                  </table></div>
                </section>
              </>
            );
          })()}
        </main>
      )}

      {tab === 'print' && !currentTabLockedForFree && (
        <main>
          <div className="no-print filters">
            <button className="primary" onClick={() => void downloadExamBundle()} disabled={!generated.length}>Tải đề + ma trận + đặc tả</button><button onClick={downloadMatrixOnly}>Tải ma trận</button><button onClick={downloadSpecOnly}>Tải bảng đặc tả</button>
            <button className="primary" onClick={() => exportPdf('de')}>In đề / Xuất PDF</button>
            <button onClick={() => exportPdf('dapan')}>In đáp án / Xuất PDF</button>
            <button onClick={() => void exportDocx('de')} disabled={!generated.length}>Xuất đề DOCX</button>
            <button onClick={() => void exportDocx('dapan')} disabled={!generated.length}>Xuất đáp án DOCX</button>
            <button onClick={() => exportLatex('de')} disabled={!generated.length}>Xuất đề LaTeX</button>
            <button onClick={() => exportLatex('dapan')} disabled={!generated.length}>Xuất đáp án LaTeX</button>
            <label className="check"><input type="checkbox" checked={showAnswers} onChange={(e) => setShowAnswers(e.target.checked)} /> In kèm đáp án/lời giải</label>
          </div>
          {generated.length === 0 && <p className="muted">Chưa có mã đề. Hãy vào mục Tạo đề để sinh mã.</p>}
          {generated.map((code) => (
            <section className="exam" key={code.code}>
              <h2>{en ? `${mGrade === 13 ? 'University Entrance Math Exam' : `Grade ${mGrade} Math Exam`} — Code ${String(code.code).padStart(2, '0')}` : `${mGrade === 13 ? 'Đề Ôn thi đại học' : `Đề Toán lớp ${mGrade}`} — Mã đề ${String(code.code).padStart(2, '0')}`}</h2>
              <p className="meta">{en ? `Time: ${duration} minutes · Total score: ${fmtPts(code.rawPoints, true)} points · ${examDateTime(true)}` : `Thời gian: ${duration} phút · Tổng điểm: ${fmtPoints(code.rawPoints)} điểm · ${examDateTime()}`}</p>
              {QTYPES.map((qt) => {
                const qs = code.questions.filter((q) => q.qtype === qt);
                if (!qs.length) return null;
                return (
                  <div key={qt}>
                    <h3>{partLabelOf(qt)}</h3>
                    {qs.map((q, i) => (
                      <article className="question" key={q.id}>
                        <p><strong>{en ? 'Question' : 'Câu'} {i + 1}.</strong> <span className="level-badge">{en ? 'Level' : 'Mức'} {q.level}</span> <MathText text={stripSourcePrefix(q.content)} /></p>
                        {q.image_url ? <img className="figure" src={q.image_url} alt="Hình minh họa" /> : <AutoFigure content={q.content} />}
                        {q.options?.length > 0 && <div className={`options-grid cols-${q.qtype === 'tf' ? 1 : optionLayout(q.options)}`}>{q.options.map((op, oi) => <span key={oi}><strong>{q.qtype === 'tf' ? `${'abcd'[oi] ?? oi + 1})` : `${'ABCD'[oi] ?? oi + 1}.`}</strong> <MathText text={stripOptionPrefix(op)} /></span>)}</div>}
                        {showAnswers && <div className="answer"><p><strong>{en ? 'Answer' : 'Đáp án'}:</strong> <MathText text={q.correct} /></p>{q.explanation && <p><strong>{en ? 'Solution' : 'Lời giải'}:</strong> <MathText text={q.explanation} /></p>}</div>}
                      </article>
                    ))}
                  </div>
                );
              })}
              <div className="answer answer-key no-print">
                <h3>{en ? `Answer key — Code ${String(code.code).padStart(2, '0')}` : `Đáp án ở cuối đề — Mã đề ${String(code.code).padStart(2, '0')}`}</h3>
                <p className="muted">{en ? 'Shown on screen for checking before saving/printing; the student paper will not include the answers.' : 'Phần này hiện trên màn hình để kiểm tra trước khi lưu/in; khi in đề cho học sinh sẽ không in kèm đáp án.'}</p>
                {QTYPES.map((qt) => {
                  const qs = code.questions.filter((q) => q.qtype === qt);
                  if (!qs.length) return null;
                  return <p key={qt}><strong>{partLabelOf(qt)}:</strong> {qs.map((q, i) => <span key={q.id}>{en ? 'Question' : 'Câu'} {i + 1}: <MathText text={q.correct} />{i < qs.length - 1 ? ' · ' : ''}</span>)}</p>;
                })}
              </div>
            </section>
          ))}
        </main>
      )}

      {tab === 'assign' && !currentTabLockedForFree && (
        <main>
          <section className="card no-print">
            <h2>Lớp và học sinh</h2>
            {!canTeach && <p className="notice">Tính năng này dành cho giáo viên đã được cấp full tính năng (hoặc đang trong thời hạn full tính năng).</p>}
            <div className="filters">
              <label>Tên lớp<input value={className} onChange={(e) => setClassName(e.target.value)} placeholder="VD: 12A1" /></label>
              <label>Khối<select value={classGrade} onChange={(e) => setClassGrade(Number(e.target.value))}>{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}</select></label>
            </div>
            <label className="field">Danh sách học sinh, mỗi dòng một tên<textarea value={studentNames} onChange={(e) => setStudentNames(e.target.value)} rows={5} /></label>
            <button className="primary" onClick={() => void createClassAndStudents()}>Tạo lớp</button>
            <div className="grid">
              {classes.map((c) => <section className="card" key={c.id}><h3>{c.name}</h3><p className="meta">Khối {c.grade} · {students.filter((s) => s.class_id === c.id).length} học sinh</p>{students.filter((s) => s.class_id === c.id).slice(0, 8).map((s) => <p key={s.id}>{s.full_name}</p>)}</section>)}
            </div>
          </section>
          <section className="card no-print">
            <h2>Bài đã giao</h2>
            <button onClick={() => void loadTeacherData()}>Tải lại</button>
            {assignments.map((a) => {
              const ex = exams.find((e) => e.id === a.exam_id);
              return <article className="question" key={a.id}><p><strong>{a.title || ex?.title || 'Bài giao'}</strong> · Mã vào làm: <strong>{a.join_code}</strong> · {a.duration_minutes ?? ex?.duration_minutes ?? 45} phút</p><p className="meta">Đề #{a.exam_id} · {a.is_open ? 'Đang mở' : 'Đã đóng'} · {a.created_at ?? ''}</p><button onClick={() => { setJoinCode(a.join_code); setTab('take'); }}>Mở trang làm bài</button> <button onClick={() => { setResultAssignmentId(String(a.id)); setTab('results'); }}>Xem kết quả</button></article>;
            })}
          </section>
        </main>
      )}

      {tab === 'take' && (
        <main>
          <section className="card no-print">
            <h2>Học sinh làm bài</h2>
            <div className="filters">
              <label>Mã giao bài<input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} placeholder="VD: ABC234" /></label>
              <label>Họ tên<input value={studentName} onChange={(e) => setStudentName(e.target.value)} /></label>
              <label>Lớp<input value={takeClassName} onChange={(e) => setTakeClassName(e.target.value)} placeholder="VD: 12A1" /></label>
              <button className="primary" onClick={() => void startTake()}>Vào làm bài</button>
            </div>
            {takeExam && <p className="notice">{takeExam.title} · Mã đề {takeCodeIndex + 1} · Thời gian {takeAssignment?.duration_minutes ?? takeExam.duration_minutes ?? 45} phút{takeSecondsLeft !== null && !takeSubmitted ? ` · Còn lại ${String(Math.floor(takeSecondsLeft / 60)).padStart(2, '0')}:${String(takeSecondsLeft % 60).padStart(2, '0')}` : ''}</p>}
            {takeResult && <p className="notice">{takeResult}</p>}
          </section>
          {takeQuestions.map((q, i) => (
            <article className="card" key={q.id}>
              <p className="meta">Câu {i + 1} · {QTYPE_LABEL[q.qtype]} · {fmtPoints(Number(q.points || 0))} điểm</p>
              <div className="content"><MathText text={q.content} /></div>
              {q.image_url ? <img className="figure" src={q.image_url} alt="Hình minh họa" /> : <AutoFigure content={q.content} />}
              {q.qtype === 'single' && <div className="choices">{(q.options ?? []).map((op, oi) => <label className="check" key={oi}><input type="radio" name={`q-${q.id}`} checked={Number(answers[String(q.id)]) === oi} onChange={() => setAnswers({ ...answers, [String(q.id)]: oi })} /> <strong>{'ABCD'[oi] ?? oi + 1}.</strong> <MathText text={stripOptionPrefix(op)} /></label>)}</div>}
              {q.qtype === 'tf' && (q.options?.length ?? 0) > 0 && <div className="options-grid cols-1">{(q.options ?? []).map((op, oi) => <span key={oi}><strong>{'abcd'[oi] ?? oi + 1})</strong> <MathText text={stripOptionPrefix(op)} /></span>)}</div>}
              {q.qtype === 'tf' && <div className="filters">{['a', 'b', 'c', 'd'].map((k) => <label key={k}>Ý {k}<select value={String(((answers[String(q.id)] as Record<string, string> | undefined)?.[k]) ?? '')} onChange={(e) => setAnswers({ ...answers, [String(q.id)]: { ...((answers[String(q.id)] as Record<string, string> | undefined) ?? {}), [k]: e.target.value } })}><option value="">Chọn</option><option>Đúng</option><option>Sai</option></select></label>)}</div>}
              {q.qtype === 'short' && <label className="field">Đáp án<input value={String(answers[String(q.id)] ?? '')} onChange={(e) => setAnswers({ ...answers, [String(q.id)]: e.target.value })} /></label>}
              {q.qtype === 'essay' && <label className="field">Bài làm tự luận<textarea rows={6} value={String(answers[String(q.id)] ?? '')} onChange={(e) => setAnswers({ ...answers, [String(q.id)]: e.target.value })} /></label>}
            </article>
          ))}
          {takeQuestions.length > 0 && <button className="primary no-print" disabled={takeSubmitted} onClick={() => void submitTake()}>{takeSubmitted ? 'Đã nộp bài' : 'Nộp bài'}</button>}
        </main>
      )}

      {tab === 'results' && !currentTabLockedForFree && (
        <main className="card no-print">
          <h2>Kết quả và thống kê</h2>
          {!canTeach && <p className="notice">Tính năng này dành cho giáo viên đã được cấp full tính năng (hoặc đang trong thời hạn full tính năng).</p>}
          <div className="filters">
            <label>Bài giao<select value={resultAssignmentId} onChange={(e) => setResultAssignmentId(e.target.value)}>{assignments.map((a) => <option key={a.id} value={a.id}>{a.title || `Bài ${a.id}`} — {a.join_code}</option>)}</select></label>
            <button onClick={() => void loadSubmissions()}>Tải kết quả</button>
            <button onClick={exportResultsCsv} disabled={!submissions.length}>Xuất CSV</button>
          </div>
          {submissions.length > 0 && <p className="notice">Số bài nộp: {submissions.length} · Điểm trung bình: {(submissions.reduce((s, x) => s + Number(x.score ?? 0), 0) / submissions.length).toFixed(2)}</p>}
          <div className="tablewrap"><table><thead><tr><th>Học sinh</th><th>Lớp</th><th>Mã đề</th><th>Điểm</th><th>Tự luận</th><th>Trạng thái</th><th>Chấm tự luận</th></tr></thead><tbody>{submissions.map((s) => <tr key={s.id}><td>{s.student_name}</td><td>{s.class_name ?? ''}</td><td>{s.code_index + 1}</td><td>{s.score ?? '—'}</td><td>{s.essay_score ?? '—'}</td><td>{s.status ?? ''}</td><td><input type="number" step="0.25" value={essayScores[String(s.id)] ?? ''} onChange={(e) => setEssayScores({ ...essayScores, [String(s.id)]: e.target.value })} /> <button onClick={() => void gradeEssay(s)}>Lưu</button></td></tr>)}</tbody></table></div>
        </main>
      )}

      {tab === 'news' && (
        <main>
          <section className="filters no-print">
            <label>Tìm tin<input value={newsQuery} onChange={(e) => setNewsQuery(e.target.value)} placeholder="Nhập từ khóa…" /></label>
          </section>
          {NEWS_ITEMS.filter((n) => !newsQuery.trim() || `${n.title} ${n.desc} ${n.tag}`.toLowerCase().includes(newsQuery.trim().toLowerCase())).map((n) => (
            <article className="card" key={n.title}>
              <p className="meta">{n.date} · {n.tag}</p>
              <h2>{n.title}</h2>
              <p>{n.desc}</p>
              <a href={n.url} target="_blank" rel="noreferrer">Đọc tại nguồn Bộ GDĐT</a>
            </article>
          ))}
          {NEWS_ITEMS.filter((n) => !newsQuery.trim() || `${n.title} ${n.desc} ${n.tag}`.toLowerCase().includes(newsQuery.trim().toLowerCase())).length === 0 && <section className="notice">Chưa có tin khớp từ khóa.</section>}
          <section className="card">
            <h3>Nguồn tin chính thức</h3>
            {NEWS_SOURCES.map((src) => (
              <article className="question" key={src.url}>
                <p><strong>{src.title}</strong></p>
                <p className="meta">{src.desc}</p>
                <a href={src.url} target="_blank" rel="noreferrer">Mở nguồn</a>
              </article>
            ))}
          </section>
        </main>
      )}

      {tab === 'practice' && !currentTabLockedForFree && (
        <main>
          <section className="card"><h2>Tự luyện trắc nghiệm</h2>
            <div className="filters">
              <button className={practiceMode === 'vi' ? 'primary' : ''} onClick={() => setPracticeMode('vi')}>Toán tiếng Việt</button>
              <button className={practiceMode === 'en' ? 'primary' : ''} onClick={() => setPracticeMode('en')}>Toán tiếng Anh</button>
              <label>Lớp<select value={practiceGrade} onChange={(e) => setPracticeGrade(e.target.value)}>{levelGrades.map((g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}</select></label>
              <label>Bài<select value={practiceLesson} onChange={(e) => setPracticeLesson(e.target.value)}><option value="">Tất cả bài</option>{ENGLISH_LESSONS[Number(practiceGrade)].map((l) => <option key={l} value={l}>{l}</option>)}</select></label>
              <label>Mức độ<select value={practiceLevel} onChange={(e) => setPracticeLevel(e.target.value)}><option value="">Tất cả</option>{LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}</select></label>
              <label>Số câu<select value={practiceCount} onChange={(e) => setPracticeCount(Number(e.target.value))}><option value={10}>10 câu</option><option value={20}>20 câu</option><option value={30}>30 câu</option></select></label>
              <button className="primary" onClick={() => void startPractice()}>Bắt đầu {practiceCount} câu</button>
            </div>
            {practiceMode === 'en' && !hasEnglish && <p className="notice">Toán tiếng Anh cần full tính năng còn hạn hoặc được quản trị cấp quyền.</p>}
            {practiceQs.length > 0 && <p className="notice">Thời gian: {String(Math.floor(practiceSeconds / 60)).padStart(2, '0')}:{String(practiceSeconds % 60).padStart(2, '0')} • Đã làm {Object.keys(practiceAnswers).length}/{practiceQs.length} câu</p>}
            {practiceChecked && <p className="notice">Kết quả: {practiceQs.filter((q, i) => practiceAnswers[i] === q.correctIndex).length}/{practiceQs.length} câu đúng.</p>}
            {practiceHistory.length > 0 && <p>Lịch sử luyện tập gần nhất: {practiceHistory.slice(0, 3).map((h) => `${h.mode} lớp ${h.grade}: ${h.correct}/${h.total}`).join(' • ')}</p>}
          </section>
          {practiceQs.map((q, i) => ({ q, i })).filter(({ q, i }) => !practiceWrongOnly || practiceAnswers[i] !== q.correctIndex).map(({ q, i }) => (
            <section className="card" key={i}>
              <p><strong>Câu {i + 1}.</strong> <MathText text={q.content} /></p>
              {q.meta && <p className="muted">{q.meta}</p>}
              {practiceMode === 'en' && <button onClick={() => { const u = new SpeechSynthesisUtterance(q.content.replace(/\$/g, '')); u.lang = 'en-US'; u.rate = 0.9; speechSynthesis.speak(u); }}>🔊 Nghe câu hỏi</button>}
              {q.options.map((op, oi) => (
                <label className="check" key={oi} style={practiceChecked ? { fontWeight: oi === q.correctIndex ? 700 : 400 } : undefined}>
                  <input type="radio" name={`pq-${i}`} checked={practiceAnswers[i] === oi} disabled={practiceChecked} onChange={() => setPracticeAnswers({ ...practiceAnswers, [i]: oi })} /> {'ABCD'[oi]}. <MathText text={op} />{practiceChecked && oi === q.correctIndex ? ' ✓' : practiceChecked && practiceAnswers[i] === oi ? ' ✗' : ''}
                </label>
              ))}
              {practiceChecked && <p><strong>Lời giải:</strong> <MathText text={q.explanation} /></p>}
            </section>
          ))}
          {practiceQs.length > 0 && !practiceChecked && <button className="primary" onClick={submitPractice}>Nộp bài</button>}
          {practiceChecked && <div className="filters"><button onClick={() => void startPractice()}>Làm bộ mới</button><button onClick={() => setPracticeWrongOnly(!practiceWrongOnly)}>{practiceWrongOnly ? 'Xem tất cả' : 'Chỉ xem câu sai'}</button><button onClick={retryWrong}>Luyện lại câu sai</button></div>}
        </main>
      )}

      {tab === 'games' && !currentTabLockedForFree && (
        <main className="card no-print">
          <h2>Trò chơi Toán học</h2>
          <p className="muted">Trò chơi có trang riêng để mở toàn màn hình khi dạy trên lớp.</p>
          <div className="filters"><a className="primary button-link" href="/games.html" target="_blank" rel="noreferrer">🎮 Mở trang trò chơi</a></div>
          <iframe title="Trò chơi Toán học" src="/games.html" style={{ width: '100%', height: '85vh', border: '1px solid var(--border, #ddd)', borderRadius: 12 }} />
        </main>
      )}
      {tab === 'referral' && (
        <main>
          <section className="card">
            <h2>Giới thiệu người dùng</h2>
            {!session ? <p className="notice">Bạn đăng nhập trước để xem mã giới thiệu của mình nhé.</p> : !profile?.referral_code ? <p className="notice">Đang tải mã giới thiệu của bạn…</p> : <>
              <p className="muted">Chia sẻ mã hoặc link dưới đây cho bạn bè. Bạn của bạn đăng ký và nhập đúng mã trong 7 ngày đầu sẽ được thêm 3 ngày full tính năng, bạn cũng được thêm 3 ngày.</p>
              <p>Mã giới thiệu của bạn: <span className="payment-code">{profile.referral_code}</span></p>
              <p className="meta">Link giới thiệu: {`${window.location.origin}${window.location.pathname}?ref=${profile.referral_code}`}</p>
              <div className="filters">
                <button className="primary" onClick={() => void shareReferral()}>Chia sẻ link giới thiệu</button>
                <button onClick={() => void copyReferralText(profile.referral_code!, 'mã giới thiệu')}>Sao chép mã</button>
                <button onClick={() => void copyReferralText(`${window.location.origin}${window.location.pathname}?ref=${profile.referral_code}`, 'link giới thiệu')}>Sao chép link</button>
              </div>
              <div className="grid">
                <section className="card"><h3>Đã giới thiệu</h3><p className="big">{referralStats?.total ?? profile.referral_count ?? 0} người</p></section>
                <section className="card"><h3>Lượt được thưởng</h3><p className="big">{referralStats?.rewarded ?? 0} lượt</p></section>
                <section className="card"><h3>Ngày full đã nhận</h3><p className="big">{referralStats?.days_earned ?? 0} ngày</p></section>
                <section className="card"><h3>Lượt thưởng còn lại</h3><p className="big">{Math.max(0, 10 - (referralStats?.rewarded ?? 0))} lượt</p></section>
              </div>
            </>}
            {referralMsg && <p className="notice">{referralMsg}</p>}
          </section>
          {session && profile && !profile.referred_by && <section className="card"><h3>Bạn được người khác giới thiệu?</h3><p className="muted">Nhập mã của người giới thiệu bạn trong 7 ngày đầu sau đăng ký để được thêm 3 ngày full tính năng. Mỗi tài khoản chỉ dùng mã một lần.</p><div className="filters"><label>Mã giới thiệu<input value={referralInput} onChange={(e) => setReferralInput(e.target.value)} placeholder="Nhập mã của người giới thiệu" /></label><button className="primary" onClick={() => void applyReferralCode(referralInput)}>Áp dụng mã</button></div></section>}
          {session && profile?.referred_by && <section className="card"><h3>Mã giới thiệu đã dùng</h3><p className="muted">Tài khoản của bạn đã dùng mã giới thiệu và nhận thêm 3 ngày full tính năng.</p></section>}
          <section className="card">
            <h3>Quy tắc nhận thưởng</h3>
            <p className="muted">Người mới nhập đúng mã được thêm 3 ngày full tính năng; người giới thiệu cũng được thêm 3 ngày, tối đa 10 lượt nhận thưởng (30 ngày). Mỗi tài khoản chỉ dùng mã một lần, trong 7 ngày đầu sau đăng ký, và không dùng mã của chính mình. Hệ thống ghi IP đăng nhập để chống tài khoản ảo: nếu người dùng mã trùng IP với người giới thiệu, người giới thiệu không nhận thưởng ở lượt đó.</p>
          </section>
          <section className="card">
            <h3>Người bạn đã giới thiệu</h3>
            {!referralStats || referralStats.items.length === 0 ? <p className="muted">Chưa có ai dùng mã giới thiệu của bạn. Hãy chia sẻ link ở trên cho bạn bè nhé.</p> : referralStats.items.map((item, idx) => (
              <article className="question" key={idx}>
                <p><strong>{item.email_masked}</strong> · {item.role === 'teacher' ? 'Giáo viên' : item.role === 'admin' ? 'Quản trị' : 'Học sinh'}</p>
                <p className="meta">Đăng ký {new Date(item.created_at).toLocaleDateString('vi-VN')} · {item.rewarded ? 'Bạn đã nhận +3 ngày full từ lượt này' : 'Lượt này không nhận thưởng (trùng IP hoặc đã hết lượt thưởng)'}</p>
              </article>
            ))}
          </section>
        </main>
      )}
      {tab === 'payment' && (
        <main>
          <section className="card">
            <h2>Thanh toán / Gia hạn gói</h2>
            <p className="muted">Tài khoản mới được dùng thử 3 ngày full tính năng. Hết hạn, bạn chọn gói gia hạn để tiếp tục dùng full tính năng. Sau khi đăng nhập và tạo giao dịch, app tự kiểm tra thanh toán mỗi 10 giây; khi thanh toán hoàn thành, full tính năng tự động mở ngay và hệ thống ghi sổ giao dịch.</p>
            {session ? <p><strong>{session.user?.email}</strong> · {isAdmin ? 'Quản trị toàn quyền' : profile?.full_access ? 'Đã được cấp full tính năng' : inTrial ? `Đang dùng full tính năng đến ${new Date(profile!.trial_ends_at).toLocaleDateString('vi-VN')}` : 'Tài khoản đang giới hạn'}</p> : <p className="notice">Bạn đăng nhập hoặc tạo tài khoản trước, sau đó chọn gói gia hạn tại đây.</p>}
            <section className="notice">
              {promoDaysLeft > 0 ? <><strong>Hiện đang giảm giá — còn {promoDaysLeft} ngày:</strong> Gói 7 ngày <strong>49.000đ</strong> và Gói 30 ngày <strong>99.000đ</strong>, giảm <strong>38–41%</strong> so với giá chính thức. Từ 25/12, giá chính thức là Gói 7 ngày <strong>79.000đ</strong>, Gói 30 ngày <strong>169.000đ</strong>; app tự áp giá chính thức khi tạo giao dịch.</> : <><strong>Giá chính thức từ 25/12:</strong> Gói 7 ngày <strong>79.000đ</strong>, Gói 30 ngày <strong>169.000đ</strong>.</>}
            </section>
            <div className="grid">
              {PAYMENT_PACKAGES.map((pack) => {
                const price = paymentPackagePrice(pack);
                const officialActive = Date.now() >= OFFICIAL_PRICE_START;
                const weeklyPrice = paymentPackagePrice(PAYMENT_PACKAGES[0]);
                const savings = Math.round(weeklyPrice / 7 * pack.days - price);
                return (
                <article className={`card package-card ${paymentPackage === pack.days ? 'selected' : ''}`} key={pack.days}>
                  <h3>{pack.label}</h3>
                  <p className="big">{price.toLocaleString('vi-VN')}đ</p>
                  {officialActive ? <p className="meta">Giá chính thức từ 25/12</p> : <p className="meta">Đang giảm {paymentDiscountPercent(pack)}% · Tiết kiệm {(pack.officialAmount - pack.amount).toLocaleString('vi-VN')}đ · Giá chính thức từ 25/12: {pack.officialAmount.toLocaleString('vi-VN')}đ</p>}
                  <p className="muted">{pack.desc}</p>
                  <p className="meta">≈ {Math.round(price / pack.days).toLocaleString('vi-VN')}đ/ngày{pack.days > 7 ? ` · Tiết kiệm ${savings.toLocaleString('vi-VN')}đ so với mua bằng gói tuần` : ''}</p>
                  <button className={paymentPackage === pack.days ? 'primary' : ''} onClick={() => setPaymentPackage(pack.days)}>{paymentPackage === pack.days ? 'Đang chọn' : 'Chọn gói này'}</button>
                </article>
                );
              })}
            </div>
            {session && <div className="filters"><button className="primary" onClick={() => void createPaymentRequest()}>Tạo giao dịch gia hạn {paymentPackage} ngày</button><button onClick={() => void checkPaymentNow()}>Kiểm tra thanh toán ngay</button><span className="muted">Sau khi tạo giao dịch, quét QR bên dưới để chuyển đúng số tiền và đúng mã giao dịch. App tự kiểm tra mỗi 10 giây; thanh toán hoàn thành là full tính năng mở ngay.</span></div>}
            <h3>Gói token Muse AI</h3>
            <p className="muted">Mua token để dùng Muse Spark 1.3 theo lượng token thật. Thanh toán hoàn thành, hệ thống tự cộng token và mở quyền Muse Spark cho tài khoản. Token không hết hạn theo gói ngày. Muse Wonder chỉ dành cho quản trị.</p>
            <div className="grid">
              {MUSE_TOKEN_PACKAGES.map((pack) => (
                <article className={`card package-card ${museTokenPackage === pack.tokens ? 'selected' : ''}`} key={pack.tokens}>
                  <h3>{pack.label}</h3>
                  <p className="big">{pack.amount.toLocaleString('vi-VN')}đ</p>
                  <p className="muted">{pack.desc}</p>
                  <p className="meta">≈ {Math.round(pack.amount / (pack.tokens / 10000)).toLocaleString('vi-VN')}đ / 10.000 token</p>
                  <button className={museTokenPackage === pack.tokens ? 'primary' : ''} onClick={() => setMuseTokenPackage(pack.tokens)}>{museTokenPackage === pack.tokens ? 'Đang chọn' : 'Chọn gói token này'}</button>
                </article>
              ))}
            </div>
            {session && <div className="filters"><button className="primary" onClick={() => void createPaymentRequest('muse_tokens')}>Tạo giao dịch mua {museTokenPackage.toLocaleString('vi-VN')} token Muse</button><span className="muted">Số dư token Muse hiện tại: {isAdmin ? 'Quản trị không giới hạn' : `${museTokenBalance.toLocaleString('vi-VN')} token`}.</span></div>}
            {session && (() => { const own = isAdmin ? paymentRequests : paymentRequests.filter((r) => r.user_id === session.user?.id); const paidTotal = own.filter((r) => r.status === 'paid' || r.status === 'approved').reduce((sum, r) => sum + Number(r.amount || 0), 0); const pending = own.filter((r) => r.status === 'pending').length; const daysLeft = profile ? Math.max(0, Math.ceil((new Date(profile.trial_ends_at).getTime() - Date.now()) / 86400000)) : 0; return <div className="grid"><section className="card"><h3>Số dư đã thanh toán</h3><p className="big">{paidTotal.toLocaleString('vi-VN')}đ</p></section><section className="card"><h3>Thời hạn full còn lại</h3><p className="big">{isAdmin || profile?.full_access ? 'Vĩnh viễn' : `${daysLeft} ngày`}</p></section><section className="card"><h3>Giao dịch chờ hoàn thành</h3><p className="big">{pending}</p><p className="muted">Kiểm tra lần cuối: {paymentLastCheck || '—'}</p></section><section className="card"><h3>Token Muse còn lại</h3><p className="big">{isAdmin ? 'Không giới hạn' : museTokenBalance.toLocaleString('vi-VN')}</p></section></div>; })()}
            <section className="card"><h3>Cần hỗ trợ thanh toán hoặc tài khoản?</h3><p className="muted">Nhắn admin qua Zalo để được hỗ trợ gia hạn, mua token Muse, cấp quyền hoặc xử lý lỗi tài khoản.</p><img className="zalo-qr" src={ADMIN_ZALO_QR} alt="Mã QR Zalo của admin" /><div className="filters"><button className="zalo-btn" onClick={openAdminZalo}>Liên hệ admin qua Zalo</button></div></section>
            {session && profile?.referral_code && <section className="card"><h3>Giới thiệu bạn bè — cả hai cùng được thêm 3 ngày full</h3><p>Mã giới thiệu của bạn: <span className="payment-code">{profile.referral_code}</span></p><p className="muted">Bạn bè đăng ký và nhập đúng mã của bạn trong 7 ngày đầu sẽ được thêm 3 ngày full tính năng, bạn cũng được thêm 3 ngày (tối đa 10 lượt nhận thưởng). Đã giới thiệu: {profile.referral_count ?? 0} người.</p><div className="filters"><button onClick={() => void copyReferralText(profile.referral_code!, 'mã giới thiệu')}>Sao chép mã</button><button onClick={() => void copyReferralText(`${window.location.origin}${window.location.pathname}?ref=${profile.referral_code}`, 'link giới thiệu')}>Sao chép link giới thiệu</button></div>{!profile.referred_by && <div className="filters"><label>Mã giới thiệu của người giới thiệu bạn<input value={referralInput} onChange={(e) => setReferralInput(e.target.value)} placeholder="Nhập mã để được thêm 3 ngày full" /></label><button className="primary" onClick={() => void applyReferralCode(referralInput)}>Áp dụng mã</button></div>}{referralMsg && <p className="notice">{referralMsg}</p>}</section>}
            {session && (() => { const ownPending = paymentRequests.find((r) => r.user_id === session.user?.id && r.status === 'pending'); if (!ownPending) return null; const code = ownPending.transfer_code || ownPending.note; const qrUrl = paymentQrUrl(paymentSettings, ownPending); const maskedAccount = paymentSettings?.account_number ? `••••${paymentSettings.account_number.slice(-4)}` : ''; return <section className="card payment-qr"><h3>Quét QR để thanh toán</h3>{qrUrl ? <><img src={qrUrl} alt={`QR thanh toán ${code}`} /><p><strong>{ownPending.amount.toLocaleString('vi-VN')}đ</strong> · {paymentProductLabel(ownPending)}</p><p className="meta">{paymentSettings?.bank_id} · {maskedAccount}{paymentSettings?.account_name ? ` · ${paymentSettings.account_name}` : ''}</p><p>Nội dung chuyển khoản: <span className="payment-code">{paymentContent(code)}</span></p><div className="filters"><button onClick={() => void navigator.clipboard?.writeText(paymentContent(code))}>Sao chép nội dung</button><button onClick={() => void checkPaymentNow()}>Kiểm tra thanh toán ngay</button></div></> : <p className="notice">QR chưa sẵn sàng vì quản trị chưa nhập tài khoản nhận tiền. Giao dịch vẫn chờ với mã <span className="payment-code">{code}</span>.</p>}</section>; })()}
            {isAdmin && <section className="card"><h3>Cấu hình QR nhận tiền</h3><div className="filters"><label>Mã ngân hàng<input value={paymentBankId} onChange={(e) => setPaymentBankId(e.target.value)} placeholder="TPB" /></label><label>Số tài khoản nhận tiền<input value={paymentAccountNumber} onChange={(e) => setPaymentAccountNumber(e.target.value)} placeholder="Nhập số tài khoản TPBank" inputMode="numeric" /></label><label>Tên chủ tài khoản<input value={paymentAccountName} onChange={(e) => setPaymentAccountName(e.target.value)} placeholder="Y DOI BOL" /></label><button className="primary" onClick={() => void savePaymentSettings()}>Lưu cấu hình QR</button></div>{paymentSettingsMsg && <p className="notice">{paymentSettingsMsg}</p>}</section>}
            {paymentMsg && <p className="notice">{paymentMsg}</p>}
          </section>
          <section className="card">
            <h3>{isAdmin ? 'Yêu cầu thanh toán/gia hạn' : 'Lịch sử yêu cầu của bạn'}</h3>
            {!session && <p className="muted">Đăng nhập để xem lịch sử yêu cầu gia hạn.</p>}
            {session && paymentRequests.length === 0 && <p className="muted">Chưa có yêu cầu gia hạn nào.</p>}
            {paymentTransactions.length > 0 && <><h3>Sổ giao dịch</h3><div className="filters"><button onClick={exportPaymentsCsv}>Xuất CSV giao dịch</button></div>{paymentTransactions.map((tx) => <article className="question" key={tx.id}><p><strong>{tx.email}</strong> · +{Number(tx.amount).toLocaleString('vi-VN')}đ · {paymentProductLabel(tx)} · {tx.status === 'paid' ? 'Hoàn thành' : tx.status}</p><p className="meta">{new Date(tx.created_at).toLocaleString('vi-VN')} · Mã: {tx.transfer_code || '—'} · Số dư sau giao dịch: {tx.balance_after ? `${Number(tx.balance_after).toLocaleString('vi-VN')}đ` : '—'}</p></article>)}</>}
            {paymentRequests.map((req) => (
              <article className="question" key={req.id}>
                <p><strong>{req.email}</strong> · {paymentProductLabel(req)} · {req.amount.toLocaleString('vi-VN')}đ · {req.status === 'pending' ? 'Chờ xác nhận' : req.status === 'approved' ? 'Đã gia hạn' : req.status === 'paid' ? 'Đã thanh toán' : 'Đã từ chối'}</p>
                <p className="meta">{new Date(req.created_at).toLocaleString('vi-VN')} · Mã giao dịch: {req.transfer_code || req.note}{req.balance_after ? ` · Số dư sau giao dịch: ${Number(req.balance_after).toLocaleString('vi-VN')}đ` : ''}</p>
                {isAdmin && req.status === 'pending' && <div className="filters"><button className="primary" onClick={() => void approvePaymentRequest(req)}>Xác nhận đã nhận tiền</button><button onClick={() => void rejectPaymentRequest(req)}>Từ chối</button></div>}
              </article>
            ))}
          </section>
        </main>
      )}

      {tab === 'users' && (
        <main>
          {!isAdmin ? <section className="card"><h2>Quản lý người dùng</h2><p>Chỉ quản trị mới vào được mục này.</p></section> : (<>
          <section className="card"><h2>Quản lý người dùng</h2>
            <p>Tổng {profiles.length} tài khoản · Full có hạn {profiles.filter((pr) => new Date(pr.trial_ends_at).getTime() > Date.now() && !pr.full_access).length} · Full vĩnh viễn {profiles.filter((pr) => pr.full_access || pr.role === 'admin').length} · Yêu cầu tiếng Anh {profiles.filter((pr) => pr.english_requested).length} · Được dùng Muse AI {profiles.filter((pr) => pr.muse_ai_access || pr.role === 'admin').length}</p>
            <section className="card"><h3>Giới hạn Muse AI</h3><p className="muted">Muse AI chỉ mở cho tài khoản được quản trị cấp quyền ở từng thẻ tài khoản bên dưới. Mỗi tài khoản được cấp có giới hạn lượt Muse AI mỗi ngày; quản trị không bị giới hạn. Tài khoản chưa được cấp vẫn dùng được Gemini.</p></section>
            <p className="muted">Cấp full theo ngày sẽ cộng vào hạn còn lại nếu tài khoản vẫn đang dùng thử; nếu đã hết hạn thì tính từ hôm nay.</p>
            {adminUserMsg && <p className="notice">{adminUserMsg}</p>}
            <div className="filters">
              <label>Tìm email<input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Nhập email…" /></label>
              <label>Lọc<select value={userFilter} onChange={(e) => setUserFilter(e.target.value as typeof userFilter)}><option value="all">Tất cả</option><option value="student">Học sinh</option><option value="teacher">Giáo viên</option><option value="trial">Full có hạn</option><option value="full">Full</option><option value="english">Có tiếng Anh</option><option value="requested">Đang yêu cầu tiếng Anh</option><option value="limited">Giới hạn</option><option value="muse">Có Muse AI</option></select></label>
              <button onClick={() => void loadProfiles()}>Tải lại</button>
              <button onClick={exportUsersCsv}>Xuất CSV người dùng</button>
              <button onClick={exportPaymentsCsv} disabled={!paymentTransactions.length}>Xuất CSV giao dịch</button>
            </div>
          </section>
          {(() => {
            const now = Date.now();
            const dayMs = 86400000;
            const within = (iso: string, days: number) => now - new Date(iso).getTime() <= days * dayMs;
            const paidReqs = paymentRequests.filter((r) => r.status === 'paid' || r.status === 'approved');
            const paidUsers = new Set(paidReqs.map((r) => r.user_id));
            const revenue = paidReqs.reduce((sum, r) => sum + Number(r.amount || 0), 0);
            const revenue30 = paidReqs.filter((r) => within(r.paid_at || r.created_at, 30)).reduce((sum, r) => sum + Number(r.amount || 0), 0);
            const expiringSoon = profiles.filter((pr) => !pr.full_access && pr.role !== 'admin' && new Date(pr.trial_ends_at).getTime() > now && new Date(pr.trial_ends_at).getTime() - now <= 3 * dayMs);
            const recentUsers = [...profiles].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 5);
            const topReferrers = [...profiles].filter((pr) => (pr.referral_count ?? 0) > 0).sort((a, b) => (b.referral_count ?? 0) - (a.referral_count ?? 0)).slice(0, 5);
            return (<>
              <section className="card"><h3>Thống kê đăng ký & gia hạn</h3>
                <div className="grid">
                  <section className="card"><h3>Đăng ký 7 ngày</h3><p className="big">{profiles.filter((pr) => within(pr.created_at, 7)).length}</p></section>
                  <section className="card"><h3>Đăng ký 30 ngày</h3><p className="big">{profiles.filter((pr) => within(pr.created_at, 30)).length}</p></section>
                  <section className="card"><h3>Tài khoản đã thanh toán</h3><p className="big">{paidUsers.size}</p></section>
                  <section className="card"><h3>Doanh thu 30 ngày</h3><p className="big">{revenue30.toLocaleString('vi-VN')}đ</p></section>
                  <section className="card"><h3>Doanh thu tổng</h3><p className="big">{revenue.toLocaleString('vi-VN')}đ</p></section>
                  <section className="card"><h3>Giao dịch đang chờ</h3><p className="big">{paymentRequests.filter((r) => r.status === 'pending').length}</p></section>
                  <section className="card"><h3>Gói 7 ngày đã bán</h3><p className="big">{paidReqs.filter((r) => r.package_days === 7).length}</p></section>
                  <section className="card"><h3>Gói 30 ngày đã bán</h3><p className="big">{paidReqs.filter((r) => r.package_days === 30).length}</p></section>
                  <section className="card"><h3>Gói token Muse đã bán</h3><p className="big">{paidReqs.filter((r) => r.product_type === 'muse_tokens').length}</p><p className="muted">{paidReqs.filter((r) => r.product_type === 'muse_tokens').reduce((sum, r) => sum + (r.token_amount ?? 0), 0).toLocaleString('vi-VN')} token</p></section>
                  <section className="card"><h3>Sắp hết hạn (≤3 ngày)</h3><p className="big">{expiringSoon.length}</p></section>
                  <section className="card"><h3>Đăng ký qua giới thiệu</h3><p className="big">{profiles.filter((pr) => pr.referred_by).length}</p></section>
                </div>
                <p className="muted">Tỉ lệ chuyển đổi thanh toán: {profiles.length ? Math.round((paidUsers.size / profiles.length) * 100) : 0}% tài khoản đã thanh toán ít nhất một lần.</p>
              </section>
              <section className="card"><h3>Đăng ký gần nhất</h3>
                {recentUsers.length === 0 ? <p className="muted">Chưa có tài khoản nào.</p> : recentUsers.map((pr) => <p key={pr.user_id}>{pr.email} · {new Date(pr.created_at).toLocaleString('vi-VN')}{pr.referred_by ? ' · qua giới thiệu' : ''}</p>)}
              </section>
              <section className="card"><h3>Giới thiệu nhiều nhất</h3>
                {topReferrers.length === 0 ? <p className="muted">Chưa có lượt giới thiệu được ghi nhận.</p> : topReferrers.map((pr) => <p key={pr.user_id}>{pr.email} · {pr.referral_count ?? 0} người · mã {pr.referral_code ?? '—'}</p>)}
              </section>
              {expiringSoon.length > 0 && <section className="card"><h3>Tài khoản sắp hết hạn</h3>{expiringSoon.map((pr) => <p key={pr.user_id}>{pr.email} · hết hạn {new Date(pr.trial_ends_at).toLocaleString('vi-VN')}</p>)}</section>}
            </>);
          })()}
          {profiles.filter((pr) => {
            const trial = new Date(pr.trial_ends_at).getTime() > Date.now();
            const full = pr.full_access || pr.role === 'admin';
            const eng = pr.english_access || full || trial;
            if (userSearch.trim() && !pr.email.toLowerCase().includes(userSearch.trim().toLowerCase())) return false;
            if (userFilter === 'student') return pr.role === 'student';
            if (userFilter === 'teacher') return pr.role === 'teacher';
            if (userFilter === 'trial') return trial && !full;
            if (userFilter === 'full') return full || trial;
            if (userFilter === 'english') return eng;
            if (userFilter === 'requested') return pr.english_requested;
            if (userFilter === 'limited') return !full && !trial;
            if (userFilter === 'muse') return Boolean(pr.muse_ai_access || pr.role === 'admin');
            return true;
          }).map((pr) => {
            const trial = new Date(pr.trial_ends_at).getTime() > Date.now();
            const daysLeft = Math.max(0, Math.ceil((new Date(pr.trial_ends_at).getTime() - Date.now()) / 86400000));
            return (
            <section className="card" key={pr.user_id}>
              <p><strong>{pr.email}</strong> · {pr.role === 'admin' ? 'Quản trị' : pr.role === 'teacher' ? 'Giáo viên' : 'Học sinh'}</p>
              <p className="muted">Đăng ký {new Date(pr.created_at).toLocaleDateString('vi-VN')} · {pr.full_access || pr.role === 'admin' ? 'Full tính năng vĩnh viễn' : trial ? `Full tính năng còn ${daysLeft} ngày (đến ${new Date(pr.trial_ends_at).toLocaleString('vi-VN')})` : 'Giới hạn'} · Tiếng Anh: {pr.english_access || pr.full_access || pr.role === 'admin' ? 'Có' : pr.english_requested ? 'Đang yêu cầu' : 'Chưa'} · Muse AI: {pr.role === 'admin' ? 'Quản trị (không giới hạn)' : pr.muse_ai_access || (pr.muse_token_balance ?? 0) > 0 ? `Có · giới hạn ${pr.muse_daily_limit ?? 20} lượt/ngày · token còn ${(pr.muse_token_balance ?? 0).toLocaleString('vi-VN')}` : 'Chưa được phép'} · Mã giới thiệu: {pr.referral_code ?? '—'} · Đã giới thiệu {pr.referral_count ?? 0} người · IP gần nhất: {pr.last_ip ?? '—'}</p>
              {pr.role !== 'admin' && <div className="filters">
                <button onClick={() => void updateProfile(pr.user_id, { full_access: !pr.full_access })}>{pr.full_access ? 'Thu hồi full vĩnh viễn' : 'Cấp full vĩnh viễn'}</button>
                <button onClick={() => void updateProfile(pr.user_id, { english_access: !pr.english_access, english_requested: false })}>{pr.english_access ? 'Thu hồi tiếng Anh' : 'Cấp tiếng Anh'}</button>
                <button onClick={() => void updateProfile(pr.user_id, { muse_ai_access: !pr.muse_ai_access })}>{pr.muse_ai_access ? 'Thu hồi Muse AI' : 'Cấp Muse AI'}</button>
                <label>Giới hạn Muse/ngày<input type="number" min={0} max={500} value={museLimits[pr.user_id] ?? String(pr.muse_daily_limit ?? 20)} onChange={(e) => setMuseLimits({ ...museLimits, [pr.user_id]: e.target.value })} /></label>
                <button onClick={() => void updateProfile(pr.user_id, { muse_daily_limit: Math.max(0, Math.min(500, Number(museLimits[pr.user_id] ?? pr.muse_daily_limit ?? 20) || 0)) })}>Lưu giới hạn Muse</button>
                <label>Cộng token Muse<input type="number" min={0} max={10000000} value={museTokenAdds[pr.user_id] ?? '100000'} onChange={(e) => setMuseTokenAdds({ ...museTokenAdds, [pr.user_id]: e.target.value })} /></label>
                <button onClick={() => void updateProfile(pr.user_id, { muse_ai_access: true, muse_token_balance: (pr.muse_token_balance ?? 0) + Math.max(0, Math.min(10000000, Number(museTokenAdds[pr.user_id] ?? 100000) || 0)) })}>Cộng token</button>
                <button onClick={() => void updateProfile(pr.user_id, { role: pr.role === 'teacher' ? 'student' : 'teacher' })}>Đổi vai trò</button>
                <button disabled={pr.full_access} onClick={() => void extendFullDays(pr, 3)}>Cấp full 3 ngày</button>
                <button disabled={pr.full_access} onClick={() => void extendFullDays(pr, 7)}>Gia hạn +7 ngày</button>
                <button disabled={pr.full_access} onClick={() => void extendFullDays(pr, 30)}>Gia hạn +30 ngày</button>
                <label>Số ngày<input type="number" min={1} max={365} value={grantDays[pr.user_id] ?? '3'} disabled={pr.full_access} onChange={(e) => setGrantDays({ ...grantDays, [pr.user_id]: e.target.value })} /></label>
                <button disabled={pr.full_access} onClick={() => void extendFullDays(pr, Number(grantDays[pr.user_id] ?? 3))}>Cấp theo số ngày</button>
                <button onClick={() => void updateProfile(pr.user_id, { full_access: false, english_access: false, muse_ai_access: false, trial_ends_at: new Date(Date.now() - 1000).toISOString() })}>Khóa tài khoản</button>
              </div>}
            </section>);
          })}
          </>)}
        </main>
      )}

      {tab === 'admin' && !currentTabLockedForFree && (
        <main className="card no-print">
          {isAdmin && <p className="notice">Quản lý tài khoản ở mục <button onClick={() => setTab('users')}>Quản lý người dùng</button>.</p>}
          <h2>Quản trị câu hỏi</h2>
          {!canTeach && <p className="notice">Tính năng này dành cho giáo viên đã được cấp full tính năng (hoặc đang trong thời hạn full tính năng).</p>}
          <div className="filters">
            <label>ID câu<input value={adminForm.id} onChange={(e) => setAdminForm({ ...adminForm, id: e.target.value })} placeholder="Để trống để thêm mới" /></label>
            <button onClick={() => void loadAdminQuestion()}>Tải câu</button>
            <label>Lớp<select value={adminForm.grade} onChange={(e) => setAdminForm({ ...adminForm, grade: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}</select></label>
            <label>Mức<select value={adminForm.level} onChange={(e) => setAdminForm({ ...adminForm, level: e.target.value })}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
            <label>Loại<select value={adminForm.qtype} onChange={(e) => setAdminForm({ ...adminForm, qtype: e.target.value })}>{QTYPES.map((q) => <option key={q} value={q}>{QTYPE_LABEL[q]}</option>)}</select></label>
            <label>Điểm<input type="number" step="0.25" value={adminForm.points} onChange={(e) => setAdminForm({ ...adminForm, points: Number(e.target.value) })} /></label>
          </div>
          <label className="field">Chương<input value={adminForm.chapter} onChange={(e) => setAdminForm({ ...adminForm, chapter: e.target.value })} /></label>
          <label className="field">Dạng<input value={adminForm.dang} onChange={(e) => setAdminForm({ ...adminForm, dang: e.target.value })} /></label>
          <label className="field">Nội dung<textarea rows={5} value={adminForm.content} onChange={(e) => setAdminForm({ ...adminForm, content: e.target.value })} /></label>
          <label className="field">Phương án, mỗi dòng một phương án<textarea rows={5} value={adminForm.options} onChange={(e) => setAdminForm({ ...adminForm, options: e.target.value })} /></label>
          <label className="field">Đáp án<input value={adminForm.correct} onChange={(e) => setAdminForm({ ...adminForm, correct: e.target.value })} /></label>
          <label className="field">Lời giải<textarea rows={5} value={adminForm.explanation} onChange={(e) => setAdminForm({ ...adminForm, explanation: e.target.value })} /></label>
          <div className="filters"><button className="primary" onClick={() => void saveAdminQuestion()}>Lưu câu hỏi</button><button onClick={() => void deleteAdminQuestion()}>Xóa câu</button></div>
          <section className="card" style={{ marginTop: 16 }}>
            <h3>Nhập câu hỏi từ file PDF / Word bằng AI</h3>
            <p className="muted">Tải file lên, AI tự tách câu, phân loại mức độ NB/TH/VD/VDC, dạng bài và đưa vào ngân hàng. File dài sẽ được chia đoạn xử lí lần lượt tới hết file (tối đa 60 trang đầu), câu trùng bị loại. Câu thiếu dữ kiện hoặc đáp án không chắc sẽ bị bỏ.</p>
            <div className="filters">
              <label>Lớp nhập vào<select value={importGrade} onChange={(e) => setImportGrade(Number(e.target.value))}>{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}</select></label>
              <label className="primary" style={{ cursor: 'pointer', padding: '10px 16px', borderRadius: 12 }}>Tải file PDF / Word<input type="file" accept=".pdf,.docx" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFileWithAi(f); e.target.value = ''; }} /></label>
            </div>
            {importMsg && <p className="notice">{importMsg}</p>}
          </section>
          {matrixMsg && <p className="notice">{matrixMsg}</p>}
        </main>
      )}

      <footer className="app-footer no-print">
        <div>
          <strong>∑ Toán Thầy Đôi - Love Math</strong>
          <p>Ngân hàng câu hỏi · Ma trận đề · Lớp học trực tuyến cho Toán lớp 1–12 và Ôn thi đại học.</p>
        </div>
        <div className="footer-links">
          {!isFreeLimited && <button onClick={() => goTab('matrix')}>Tạo đề</button>}
          {!isFreeLimited && <button onClick={() => goTab('bank')}>Ngân hàng</button>}
          <button onClick={() => goTab('english')}>Toán tiếng Anh</button>
          <button onClick={() => goTab('payment')}>Gia hạn</button>
          <button className="zalo-btn" onClick={openAdminZalo}>Liên hệ admin qua Zalo</button>
        </div>
      </footer>
      <nav className="bottom-nav no-print" aria-label="Điều hướng chính">
        <button className={tab === 'overview' ? 'active' : ''} onClick={() => goTab('overview')}><span>⌂</span>Trang chủ</button>
        {isFreeLimited ? <button className={tab === 'take' ? 'active' : ''} onClick={() => goTab('take')}><span>◎</span>Làm bài</button> : <button className={tab === 'matrix' ? 'active' : ''} onClick={() => goTab('matrix')}><span>✎</span>Tạo đề</button>}
        {isFreeLimited ? <button className={tab === 'theory' ? 'active' : ''} onClick={() => goTab('theory')}><span>▦</span>Lý thuyết</button> : <button className={tab === 'bank' ? 'active' : ''} onClick={() => goTab('bank')}><span>▦</span>Ngân hàng</button>}
        {isFreeLimited ? <button className={tab === 'payment' ? 'active' : ''} onClick={() => goTab('payment')}><span>★</span>Gia hạn</button> : <button className={tab === 'assign' ? 'active' : ''} onClick={() => goTab('assign')}><span>◎</span>Lớp học</button>}
        <button className={showMobileMenu ? 'active' : ''} onClick={() => { setShowMobileMenu(!showMobileMenu); setShowAccountMenu(false); }}><span>☰</span>Thêm</button>
      </nav>
      <button className="ai-bubble no-print" onClick={() => setAiOpen(!aiOpen)} aria-label="Mở chat AI">💬</button>
      {aiOpen && (
        <section className={`ai-panel no-print ${aiExpanded ? 'expanded' : ''}`}>
          <div className="ai-head"><strong>Chat AI Toán</strong><span>{aiStatus}</span><button onClick={() => setAiExpanded(!aiExpanded)} title={aiExpanded ? 'Thu gọn' : 'Mở rộng'}>{aiExpanded ? '🗗' : '⛶'}</button><button onClick={() => setAiOpen(false)}>×</button></div>
          <div className="ai-exam-actions"><button onClick={() => runAiExamAction(false)}>AI xây ma trận chuẩn</button><button className="primary" onClick={() => runAiExamAction(true)}>AI tạo đề theo ma trận</button><button onClick={() => { setAiOpen(false); goTab('matrix'); }}>Mở mục Tạo đề</button></div>
          <label className="ai-model-picker">Mô hình AI
            <select value={aiModel} onChange={(e) => { setAiModel(e.target.value); if (e.target.value === 'muse-ai') setAiStatus('AI: Muse.ai — bấm Gửi để mở trang Muse'); try { localStorage.setItem('toan-thpt-ai-model', e.target.value); } catch { /* ignore */ } }}>
              <option value="auto">Tự động (Muse nếu được phép, không thì Gemini)</option>
              <option value="muse-ai">Muse.ai (mở trang Muse để hỏi sâu hơn)</option>
              {aiModels.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
          <div className="filters"><button onClick={() => openMuseAi(aiInput.trim())}>Mở Muse.ai</button></div>
          {!canUseMuseAi ? <><p className="muted">Muse AI chỉ dành cho tài khoản được quản trị cho phép hoặc đã mua token Muse. Bạn vẫn dùng được Gemini và AI miễn phí.</p><div className="filters"><button onClick={() => { setAiOpen(false); goTab('payment'); }}>Mua token Muse</button></div></> : !isAdmin ? <><p className="muted">Muse Spark: token còn {(aiMuseUsage?.token_balance ?? museTokenBalance).toLocaleString('vi-VN')} · giới hạn {museDailyLimit} lượt/ngày{aiMuseUsage?.remaining != null ? ` · còn ${aiMuseUsage.remaining} lượt hôm nay` : ''}{aiMuseUsage?.tokens_charged ? ` · vừa trừ ${aiMuseUsage.tokens_charged.toLocaleString('vi-VN')} token` : ''}.</p>{(aiMuseUsage?.token_balance ?? museTokenBalance) <= 5000 && <div className="filters"><button onClick={() => { setAiOpen(false); goTab('payment'); }}>Mua thêm token</button></div>}</> : <p className="muted">Muse AI: quản trị không bị giới hạn lượt.</p>}
          <div className="ai-messages">{aiMessages.map((m, i) => <div key={i} className={`ai-msg ${m.role}`}><MathText text={m.content} /></div>)}{aiBusy && <div className="ai-msg assistant">AI đang trả lời…</div>}</div>
          {aiImage && <div className="ai-preview"><img src={aiImage.preview} alt="Ảnh bài tập" style={{ maxWidth: 120, borderRadius: 8 }} /><button onClick={() => setAiImage(null)}>Bỏ ảnh</button></div>}<div className="ai-input"><label className="ai-attach">📷 Ảnh<input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) pickAiImage(f); e.target.value = ''; }} /></label><textarea rows={2} value={aiInput} onChange={(e) => setAiInput(e.target.value)} placeholder="Hỏi AI, hoặc bảo: xây ma trận Toán 11 Hàm số liên tục / tạo đề 4 mã…" onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void sendAi(); } }} /><button className="primary" onClick={() => void sendAi()} disabled={aiBusy}>Gửi</button></div>
        </section>
      )}
    </div>
  );
}

// Hình minh họa tự vẽ cho câu hình học không gian chưa có ảnh gắn kèm:
// chỉ vẽ khối cơ bản đúng nhãn đỉnh đọc được từ đề (tứ diện, hình chóp, lăng trụ, hộp/lập phương),
// cạnh khuất vẽ nét đứt; không thêm điểm phụ nào ngoài đề.
function AutoFigure({ content }: { content: string }) {
  const text = content.replace(/\$/g, ' ').replace(/\\[a-zA-Z]+/g, ' ');
  const label = (x: number, y: number, t: string) => <text key={t + x} x={x} y={y} fontSize="18" fontWeight="700" fill="#111827" stroke="#ffffff" strokeWidth="4" paintOrder="stroke">{t}</text>;
  const line = (x1: number, y1: number, x2: number, y2: number, dashed = false) => <line key={`${x1}-${y1}-${x2}-${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1e293b" strokeWidth="2.4" strokeDasharray={dashed ? '6 5' : undefined} strokeLinecap="round" />;
  const wrap = (title: string, children: React.ReactNode) => (
    <figure className="auto-figure">
      <svg viewBox="0 0 340 250" role="img" aria-label={title}>{children}</svg>
      <figcaption>Hình minh họa tự vẽ theo đề</figcaption>
    </figure>
  );

  const box = text.match(/([A-Z])([A-Z])([A-Z])([A-Z])\s*\.\s*\1'\2'\3'\4'/);
  if (box && /(lập phương|hình hộp|lăng trụ)/i.test(text)) {
    const [, a, b, c, d] = box;
    const A = [70, 210], B = [230, 210], C = [282, 150], D = [122, 150], A2 = [70, 92], B2 = [230, 92], C2 = [282, 36], D2 = [122, 36];
    return wrap('Hình hộp', <>
      {line(A[0], A[1], D[0], D[1], true)}{line(D[0], D[1], D2[0], D2[1], true)}{line(D[0], D[1], C[0], C[1], true)}
      {line(A[0], A[1], B[0], B[1])}{line(B[0], B[1], C[0], C[1])}{line(A[0], A[1], A2[0], A2[1])}{line(B[0], B[1], B2[0], B2[1])}{line(C[0], C[1], C2[0], C2[1])}
      {line(A2[0], A2[1], B2[0], B2[1])}{line(B2[0], B2[1], C2[0], C2[1])}{line(C2[0], C2[1], D2[0], D2[1])}{line(D2[0], D2[1], A2[0], A2[1])}
      {label(A[0] - 18, A[1] + 16, a)}{label(B[0] + 6, B[1] + 16, b)}{label(C[0] + 8, C[1] + 6, c)}{label(D[0] - 20, D[1] + 4, d)}
      {label(A2[0] - 22, A2[1] - 6, `${a}'`)}{label(B2[0] + 6, B2[1] - 6, `${b}'`)}{label(C2[0] + 8, C2[1] - 4, `${c}'`)}{label(D2[0] - 8, D2[1] - 10, `${d}'`)}
    </>);
  }

  const prism = text.match(/([A-Z])([A-Z])([A-Z])\s*\.\s*\1'\2'\3'/);
  if (prism && /lăng trụ/i.test(text)) {
    const [, a, b, c] = prism;
    const A = [70, 208], B = [232, 208], C = [172, 132], A2 = [112, 104], B2 = [274, 104], C2 = [214, 34];
    return wrap('Hình lăng trụ', <>
      {line(A[0], A[1], C[0], C[1], true)}{line(A[0], A[1], B[0], B[1])}{line(B[0], B[1], C[0], C[1])}
      {line(A[0], A[1], A2[0], A2[1])}{line(B[0], B[1], B2[0], B2[1])}{line(C[0], C[1], C2[0], C2[1])}
      {line(A2[0], A2[1], B2[0], B2[1])}{line(B2[0], B2[1], C2[0], C2[1])}{line(C2[0], C2[1], A2[0], A2[1])}
      {label(A[0] - 18, A[1] + 16, a)}{label(B[0] + 6, B[1] + 16, b)}{label(C[0] + 8, C[1] + 6, c)}
      {label(A2[0] - 24, A2[1] - 6, `${a}'`)}{label(B2[0] + 6, B2[1] - 6, `${b}'`)}{label(C2[0] + 4, C2[1] - 8, `${c}'`)}
    </>);
  }

  const pyramid4 = text.match(/hình chóp\s+([A-Z])\s*\.\s*([A-Z])([A-Z])([A-Z])([A-Z])/i);
  if (pyramid4) {
    const [, s, a, b, c, d] = pyramid4;
    const A = [58, 208], B = [238, 216], C = [286, 140], D = [106, 132], S = [172, 38];
    return wrap('Hình chóp', <>
      {line(C[0], C[1], D[0], D[1], true)}{line(A[0], A[1], D[0], D[1], true)}
      {line(A[0], A[1], B[0], B[1])}{line(B[0], B[1], C[0], C[1])}
      {line(S[0], S[1], A[0], A[1])}{line(S[0], S[1], B[0], B[1])}{line(S[0], S[1], C[0], C[1])}{line(S[0], S[1], D[0], D[1])}
      {label(S[0] - 6, S[1] - 10, s)}{label(A[0] - 18, A[1] + 16, a)}{label(B[0] + 4, B[1] + 16, b)}{label(C[0] + 8, C[1] + 6, c)}{label(D[0] - 22, D[1] + 4, d)}
    </>);
  }

  const pyramid3 = text.match(/hình chóp\s+([A-Z])\s*\.\s*([A-Z])([A-Z])([A-Z])(?![A-Z])/i);
  if (pyramid3) {
    const [, s, a, b, c] = pyramid3;
    const A = [58, 208], B = [262, 208], C = [202, 126], S = [148, 40];
    return wrap('Hình chóp', <>
      {line(A[0], A[1], C[0], C[1], true)}{line(A[0], A[1], B[0], B[1])}{line(B[0], B[1], C[0], C[1])}
      {line(S[0], S[1], A[0], A[1])}{line(S[0], S[1], B[0], B[1])}{line(S[0], S[1], C[0], C[1])}
      {label(S[0] - 6, S[1] - 10, s)}{label(A[0] - 18, A[1] + 16, a)}{label(B[0] + 6, B[1] + 16, b)}{label(C[0] + 8, C[1] + 6, c)}
    </>);
  }

  const tetra = text.match(/tứ diện\s+([A-Z])([A-Z])([A-Z])([A-Z])/i);
  if (tetra) {
    const [, a, b, c, d] = tetra;
    const A = [58, 206], B = [264, 210], C = [188, 128], D = [118, 42];
    return wrap('Tứ diện', <>
      {line(A[0], A[1], C[0], C[1], true)}{line(A[0], A[1], B[0], B[1])}{line(B[0], B[1], C[0], C[1])}
      {line(D[0], D[1], A[0], A[1])}{line(D[0], D[1], B[0], B[1])}{line(D[0], D[1], C[0], C[1])}
      {label(D[0] - 6, D[1] - 10, d)}{label(A[0] - 18, A[1] + 16, a)}{label(B[0] + 6, B[1] + 16, b)}{label(C[0] + 8, C[1] + 6, c)}
    </>);
  }

  return null;
}

function QuestionCard({ q, showAnswers }: { q: Question; showAnswers: boolean }) {
  return (
    <article className="card question-card">
      <p className="meta">ID {q.id} · Lớp {q.grade} · {q.chapter} · Bài: {q.lesson || '—'} · Dạng: {q.dang} · {q.level} · {QTYPE_LABEL[q.qtype]} · {q.points} điểm</p>
      <div className="content"><MathText text={q.content} /></div>
      {q.image_url ? <img className="figure" src={q.image_url} alt="Hình minh họa" /> : <AutoFigure content={q.content} />}
      {q.options?.length > 0 && <div className={`options-grid cols-${q.qtype === 'tf' ? 1 : optionLayout(q.options)}`}>{q.options.map((op, i) => <span key={i}><strong>{q.qtype === 'tf' ? `${'abcd'[i] ?? i + 1})` : `${'ABCD'[i] ?? i + 1}.`}</strong> <MathText text={stripOptionPrefix(op)} /></span>)}</div>}
      {showAnswers && (
        <div className="answer">
          <p><strong>Đáp án:</strong> <MathText text={q.correct} /></p>
          <div><MathText text={q.explanation} /></div>
        </div>
      )}
    </article>
  );
}
