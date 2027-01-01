// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-31 09:09 PM Johnny Chu - Chu Hoàng Anh] L1-MAT-MANG-3, MM-7 — quầy QUETMAT, MATHAI, MATKM, MATCA và mặt hàng GANGTAY.
// [2027-01-01 12:17 PM Johnny Chu - Chu Hoàng Anh] L2-DON-DAY-DU, L2-GUI-LAI-Z — quầy DAYDU, KMLO, GUILAIZ.
// [2026-12-27 11:20 AM Johnny Chu - Chu Hoàng Anh] P3-2 — dữ liệu mẫu và thao tác chung của E2E màn bán. Mỗi bài dùng một quầy riêng để đếm đơn độc lập.
import { expect, type APIRequestContext, type Locator, type Page, type Request } from '@playwright/test';
import { query } from './csdl';

export const MAT_KHAU = 'Mat-khau-e2e-123!';
export const QUAY = ['TIEN', 'BAMDOI', 'TAILAI', 'MATMANG', 'CHIA', 'GIO', 'GIADOI', 'THIEUTON', 'CHUABAN', 'HOADON', 'DONG', 'BANG', 'DUTMAI', 'BILL', 'DON', 'TRONG', 'KHACH', 'NO', 'GIAM', 'QUA', 'QR', 'QRCHIA', 'QRHUY', 'DSACH', 'BILLXEM', 'CA', 'CADO', 'CALECH', 'CABUOC', 'CHAM', 'CHAMDOI', 'KHMOI', 'KHMAN', 'KMGIAM', 'KMQUA', 'KMMA', 'KMDOI', 'KMENTER', 'TRAHANG', 'TRAMAT', 'TRACHAM', 'TRADS', 'TRAKH', 'TRAQUA', 'DOICAO', 'DOITHAP', 'DOINO', 'QUYA', 'QUYB', 'CTA', 'CKA', 'CKB', 'KHOA', 'KHOB', 'KETOAN', 'GHICHU', 'NGUON', 'DONGHO', 'TONGHOP', 'CAPGIA', 'NHACTT', 'DONGHD', 'MATGIA', 'GUILAI', 'KHACHDUA', 'CHIALAI', 'QRNGOAI', 'TOANCANH', 'BILLZ', 'QUATHUE', 'BILLBO', 'THUNO', 'SUAHT', 'KIEMTON', 'KIEMGIA', 'KIEMHET', 'KIEMMANG', 'KIEMTHEM', 'XDCA', 'MATQUY', 'MATNHAN', 'MATTRA', 'MATDOI', 'CTZ', 'CTKM', 'KQTHEM', 'KQSUA', 'KQNO', 'DDQUA', 'DDVOU', 'VATTU', 'VATMO', 'VCHANG', 'VCMA', 'THUE', 'KEA', 'KEB', 'KHUNG', 'KHUNGCA', 'TRACUU', 'TRACUUB', 'HANA', 'INBILL', 'VATLOI', 'VATNHAN', 'KMKENH', 'KMKHACH', 'KMKHOA', 'DNA', 'NKA', 'NKB', 'DMA', 'CHQR', 'BCA', 'CTC', 'CTD', 'TIMHANG', 'GDTIEN', 'GDXEM', 'VCMAN', 'DIEMMAN', 'KMMAN', 'NGMAN', 'VCBC', 'DHQL', 'PHKT', 'DVIEC', 'OLA', 'OLB', 'TONA', 'TONB', 'TONC', 'QRKHOA', 'QRCHUA', 'DOICK', 'QRGIO', 'SOLE', 'OKHACH', 'QUATAY', 'KHAITHUE', 'HETGIO', 'HANMUC', 'HANMUCB', 'TRAQA', 'TRAQB', 'SHIP', 'HAQUA', 'HAQUYEN', 'DCKHACH', 'DCBANTIEP', 'DCGIO', 'KHONGGIA', 'BANGKM', 'DOICHIEU2', 'VCGIAY', 'SHIPTHU', 'DUYETNHOM', 'QUETLO', 'DOIKHAC', 'DONONL', 'OLTHU', 'OLNHIEU', 'OLMAT', 'OLHAI', 'OLSHIP', 'VATLAI', 'HIEUUNG', 'OLTAB', 'KHOQUA', 'CTKA', 'CTKB', 'DOIDA', 'DOIDB', 'MENUMOI', 'BANGHANG', 'VCGMAN', 'GIUGIO', 'GIUGIOB', 'GIAMNGUOI', 'BAOZALO', 'CHONQUA', 'HOIHT', 'BANGDIEM', 'OLCA', 'TONZ', 'DAGHI', 'MATDUT', 'MATSO', 'MATDOIA', 'MATDOIB', 'QUETMAT', 'MATHAI', 'MATKM', 'MATCA', 'CACHO', 'DMMA', 'DMMB', 'CHOXN', 'GOMA', 'DAYDU', 'KMLO', 'GUILAIZ'] as const;
/** Tệp giao dịch của ngân hàng giả lập (may-chu.ts đọc, ca giao-dich ghi). */
export const NGAN_HANG_GIA = 'output/e2e-ngan-hang.json';
export const KHACH = { code: 'KH-HOA', name: 'Chị Hoa', phone: '0900000111' } as const;
export const HANG = {
  sua: { sku: 'SUA900', name: 'Sữa bột 900g', unit: 'Lon', barcode: '8930000000017', tax: 'R08', price: '430000', stock: '500' },
  ta: { sku: 'TAM40', name: 'Tã dán M40', unit: 'Gói', barcode: '8930000000024', tax: 'R10', price: '215000', stock: '500' },
  khan: { sku: 'KHAN100', name: 'Khăn ướt 100 tờ', unit: 'Gói', barcode: '8930000000031', tax: 'R08', price: '35000', stock: '500' },
  binh: { sku: 'BINH240', name: 'Bình sữa 240ml', unit: 'Cái', barcode: '8930000000048', tax: 'R10', price: '189000', stock: '500' },
  cuoi: { sku: 'XEDAY', name: 'Xe đẩy', unit: 'Cái', barcode: '8930000000055', tax: 'R10', price: '1850000', stock: '2' },
  loc: { sku: 'SUATUOI', name: 'Sữa tươi 180ml', unit: 'Hộp', barcode: '8930000000086', tax: 'R08', price: '8000', stock: '10', loc: { unit: 'Lốc', ratio: 4, price: '30000' } },
  ao: { sku: 'AOSOMI', name: 'Áo sơ mi bé', unit: 'Cái', barcode: '8930000000116', tax: 'R08', price: '100000', stock: '500' },
  gau: { sku: 'GAUBONG', name: 'Gấu bông', unit: 'Con', barcode: '8930000000123', tax: 'R08', price: '60000', stock: '3' },
  mu: { sku: 'MULEN', name: 'Mũ len', unit: 'Cái', barcode: '8930000000130', tax: 'R08', price: '40000', stock: '500' },
  het: { sku: 'HETHANG', name: 'Bỉm hết hàng', unit: 'Gói', barcode: '8930000000093', tax: 'R08', price: '99000', stock: '0' },
  doiGia: { sku: 'YEMAN', name: 'Yếm ăn vải', unit: 'Cái', barcode: '8930000000109', tax: 'R08', price: '35000', stock: '50' },
  chuaThue: { sku: 'MOI01', name: 'Hàng mới chưa khai thuế', unit: 'Cái', barcode: '8930000000062', tax: '', price: '10000', stock: '5' },
  chuaGia: { sku: 'MOI02', name: 'Hàng mới chưa có giá', unit: 'Cái', barcode: '8930000000079', tax: 'R08', price: '', stock: '5' },
} as const;

// [2026-12-27 06:53 PM Johnny Chu - Chu Hoàng Anh] L1-BILLZ-DON — ca nào đổi giá, tồn, thuế thẳng trong CSDL hoặc bật chương trình khuyến mại thì dùng mặt hàng riêng: tiến trình bị dừng giữa ca (L-189) thì không ca nào khác hỏng theo.
/** Mỗi mặt hàng chỉ một ca dùng, ghi theo tên quầy của ca đó; ca khác không được dùng. */
export const HANG_RIENG = {
  GIADOI: { sku: 'NOIDIEN', name: 'Nôi điện', unit: 'Cái', barcode: '8930000000147', tax: 'R10', price: '189000', stock: '500' },
  CAPGIA: { sku: 'QUANDAI', name: 'Quần dài bé', unit: 'Cái', barcode: '8930000000154', tax: 'R08', price: '100000', stock: '500' },
  KIEMTON: { sku: 'NUOCEP', name: 'Nước ép táo', unit: 'Hộp', barcode: '8930000000161', tax: 'R08', price: '8000', stock: '10', loc: { unit: 'Lốc', ratio: 4, price: '30000' } },
  KIEMGIA: { sku: 'VAYHOA', name: 'Váy hoa bé', unit: 'Cái', barcode: '8930000000178', tax: 'R08', price: '100000', stock: '500' },
  KIEMHET: { sku: 'THUNHUN', name: 'Thú nhún', unit: 'Con', barcode: '8930000000185', tax: 'R08', price: '60000', stock: '3' },
  MATGIA_THUE: { sku: 'GHEAN', name: 'Ghế ăn dặm', unit: 'Cái', barcode: '8930000000192', tax: 'R08', price: '60000', stock: '3' },
  MATGIA_GIA: { sku: 'CHAOTUOI', name: 'Cháo tươi', unit: 'Hộp', barcode: '8930000000208', tax: 'R08', price: '8000', stock: '10', loc: { unit: 'Lốc', ratio: 4, price: '30000' } },
  VCMA: { sku: 'KHANSUA', name: 'Khăn sữa', unit: 'Gói', barcode: '8930000000222', tax: 'R08', price: '30000', stock: '500' },
  BILLZ: { sku: 'TATLEN', name: 'Tất len', unit: 'Đôi', barcode: '8930000000215', tax: 'R08', price: '40000', stock: '500' },
  // ca có chương trình khuyến mại: chương trình còn sót lại chỉ chạm mặt hàng của chính ca đó
  KMGIAM: { sku: 'DAMXOE', name: 'Đầm xoè', unit: 'Cái', barcode: '8931000000016', tax: 'R08', price: '100000', stock: '500' },
  KMQUA_1: { sku: 'GOIOM', name: 'Gối ôm', unit: 'Cái', barcode: '8931000000023', tax: 'R08', price: '100000', stock: '500' },
  KMQUA_2: { sku: 'NOKEP', name: 'Nơ kẹp', unit: 'Cái', barcode: '8931000000030', tax: 'R08', price: '40000', stock: '500' },
  KMQUA_3: { sku: 'LATDAT', name: 'Lật đật', unit: 'Con', barcode: '8931000000047', tax: 'R08', price: '60000', stock: '3' },
  KMQUA_4: { sku: 'XUCXAC', name: 'Xúc xắc', unit: 'Gói', barcode: '8931000000054', tax: 'R08', price: '35000', stock: '500' },
  KMDOI: { sku: 'PHAOBOI', name: 'Phao bơi', unit: 'Cái', barcode: '8931000000061', tax: 'R08', price: '100000', stock: '500' },
  KMENTER: { sku: 'DENNGU', name: 'Đèn ngủ', unit: 'Cái', barcode: '8931000000078', tax: 'R08', price: '100000', stock: '500' },
  BILLBO_1: { sku: 'BOTGIAT', name: 'Bột giặt', unit: 'Gói', barcode: '8931000000085', tax: 'R08', price: '35000', stock: '500' },
  BILLBO_2: { sku: 'MAYSAY', name: 'Máy sấy', unit: 'Cái', barcode: '8931000000092', tax: 'R10', price: '189000', stock: '500' },
  TRAQUA_1: { sku: 'DEPTREEM', name: 'Dép trẻ em', unit: 'Cái', barcode: '8931000000108', tax: 'R08', price: '100000', stock: '500' },
  TRAQUA_2: { sku: 'QUATNAN', name: 'Quạt nan', unit: 'Cái', barcode: '8931000000115', tax: 'R08', price: '40000', stock: '500' },
  CTKM_1: { sku: 'BONTAM', name: 'Bồn tắm', unit: 'Cái', barcode: '8931000000122', tax: 'R08', price: '100000', stock: '500' },
  CTKM_2: { sku: 'VITNHUA', name: 'Vịt nhựa', unit: 'Cái', barcode: '8931000000139', tax: 'R08', price: '40000', stock: '500' },
  KMKENH: { sku: 'BANGDO', name: 'Bảng đồ chơi', unit: 'Cái', barcode: '8931000000146', tax: 'R08', price: '100000', stock: '500' },
  KMKHACH: { sku: 'NONVANH', name: 'Nón vành', unit: 'Cái', barcode: '8931000000153', tax: 'R08', price: '100000', stock: '500' },
  KMKHOA: { sku: 'MUBAOHIEM', name: 'Mũ bảo hiểm bé', unit: 'Cái', barcode: '8931000000160', tax: 'R08', price: '100000', stock: '500' },
  TONZ: { sku: 'SUAHAT', name: 'Sữa hạt', unit: 'Hộp', barcode: '8931000009927', tax: 'R08', price: '8000', stock: '10', loc: { unit: 'Lốc', ratio: 4, price: '30000' } },
  TONA: { sku: 'SUACHUA', name: 'Sữa chua uống', unit: 'Hộp', barcode: '8931000000177', tax: 'R08', price: '8000', stock: '10', loc: { unit: 'Lốc', ratio: 4, price: '30000' } },
  SOLE: { sku: 'CAROT', name: 'Cà rốt hữu cơ', unit: 'Gam', barcode: '8931000000184', tax: 'R08', price: '36', stock: '5000', loc: { unit: 'Kg', ratio: 1000, price: '36000' } },
  KHAITHUE_A: { sku: 'GOICHONG', name: 'Gối chống bẹt đầu', unit: 'Cái', barcode: '8931000000191', tax: 'R08', price: '70000', stock: '50' },
  KHAITHUE_B: { sku: 'TUIDEO', name: 'Túi đeo mẹ bé', unit: 'Cái', barcode: '8931000000207', tax: 'R08', price: '90000', stock: '50' },
  HANMUC_1: { sku: 'AOMUA', name: 'Áo mưa bé', unit: 'Cái', barcode: '8931000000214', tax: 'R08', price: '100000', stock: '500' },
  HANMUC_2: { sku: 'OBE', name: 'Ô bé', unit: 'Cái', barcode: '8931000000221', tax: 'R08', price: '40000', stock: '500' },
  HANMUC_3: { sku: 'UNGBE', name: 'Ủng bé', unit: 'Đôi', barcode: '8931000000238', tax: 'R08', price: '60000', stock: '500' },
  HAQUA_1: { sku: 'GHERUNG', name: 'Ghế rung', unit: 'Cái', barcode: '8931000000245', tax: 'R08', price: '300000', stock: '500' },
  HAQUA_2: { sku: 'GACMIENG', name: 'Gạc miệng', unit: 'Cái', barcode: '8931000000252', tax: 'R08', price: '50000', stock: '500' },
  BANGKM_1: { sku: 'YEMSILICON', name: 'Yếm ăn silicon', unit: 'Cái', barcode: '8931000000269', tax: 'R08', price: '100000', stock: '500' },
  BANGKM_2: { sku: 'KEPTOC', name: 'Kẹp tóc nơ', unit: 'Cái', barcode: '8931000000276', tax: 'R08', price: '15000', stock: '20' },
  CHONQUA_1: { sku: 'LUCLAC', name: 'Lục lạc gỗ', unit: 'Cái', barcode: '8931000000320', tax: 'R08', price: '15000', stock: '500' },
  KHOQUA_1: { sku: 'NONTAI', name: 'Nón tai bèo', unit: 'Cái', barcode: '8931000000986', tax: 'R08', price: '100000', stock: '5' },
  KHOQUA_2: { sku: 'BONGTAY', name: 'Bóng cầm tay', unit: 'Quả', barcode: '8931000000993', tax: 'R08', price: '20000', stock: '5' },
  THUECT: { sku: 'CHUONGGO', name: 'Chuông gỗ', unit: 'Cái', barcode: '8932000000022', tax: 'R08', price: '40000', stock: '500' },
  DUOI24: { sku: 'SUASO1', name: 'Sữa số 1', unit: 'Lon', barcode: '8932000000015', tax: 'R08', price: '400000', stock: '500' },
  QUETLO: { sku: 'BOTGAO', name: 'Bột gạo sữa', unit: 'Hộp', barcode: '8931000000283', tax: 'R08', price: '55000', stock: '20' },
  KHONGBAN: { sku: 'KETRUNGBAY', name: 'Kệ trưng bày', unit: 'Cái', barcode: '8931000000290', tax: 'R08', price: '500000', stock: '5' },
  DUYET_1: { sku: 'XEPGO', name: 'Bộ xếp gỗ', unit: 'Bộ', barcode: '8931000000306', tax: 'R08', price: '120000', stock: '30' },
  MATKM: { sku: 'GANGTAY', name: 'Găng tay len', unit: 'Đôi', barcode: '8932000000039', tax: 'R08', price: '33333', stock: '50' },
  DUYET_2: { sku: 'GHEPHINH', name: 'Tranh ghép hình', unit: 'Bộ', barcode: '8931000000313', tax: 'R08', price: '90000', stock: '1' },
  // [2027-01-01 12:17 PM Johnny Chu - Chu Hoàng Anh] L2-DON-DAY-DU
  DAYDU_1: { sku: 'AOLIEN', name: 'Áo liền quần', unit: 'Cái', barcode: '8932000000107', tax: 'R08', price: '100000', stock: '500' },
  DAYDU_2: { sku: 'QUAGAU', name: 'Gấu tặng kèm', unit: 'Con', barcode: '8932000000114', tax: 'R08', price: '40000', stock: '500' },
  DAYDU_3: { sku: 'QUABIA', name: 'Sổ tay bìa cứng', unit: 'Cuốn', barcode: '8932000000121', tax: 'R08', price: '30000', stock: '500' },
  KMLO: { sku: 'VANGSUA', name: 'Váng sữa', unit: 'Hộp', barcode: '8932000000138', tax: 'R08', price: '100000', stock: '10' },
} as const;

export const search = (p: Page) => p.getByRole('combobox', { name: 'Tìm sản phẩm' });
export const dialog = (p: Page) => p.getByRole('dialog');
export const confirm = (p: Page) => dialog(p).getByRole('button', { name: 'Xác nhận (Enter)' });
export const receipt = (p: Page) => p.getByTestId('receipt');

/** Lõi cho 50 lần đăng nhập / IP / 15 phút (R-USER-26). Cả bộ E2E chạy một IP trong vài phút nên vượt mức đó; xoá bộ đếm ở CSDL E2E, giới hạn của lõi giữ nguyên. */
export async function signIn(p: Page, email = 'lan@vi-du.test') {
  await query('DELETE FROM auth_throttle');
  await p.goto('/#/ban-hang');
  await p.locator('input[type="email"], input[name="email"]').first().fill(email);
  await p.locator('input[type="password"]').first().fill(MAT_KHAU);
  await p.keyboard.press('Enter');
}
export async function open(p: Page, quay: (typeof QUAY)[number], email?: string) {
  await signIn(p, email);
  await p.getByRole('combobox', { name: 'Quầy', exact: true }).selectOption(quay);
  await expect(search(p)).toBeFocused();
}
/** Màn theo chi nhánh: máy chưa nhớ thì chọn một lần. */
export async function vaoChiNhanh(p: Page, chiNhanh: string, xong: Locator) {
  const pick = p.getByRole('button', { name: chiNhanh, exact: true });
  await expect(pick.or(xong)).toBeVisible();
  if (await pick.isVisible()) await pick.click();
  await expect(xong).toBeVisible();
}
/** Máy quét: gõ mã rồi Enter ngay, không chờ gợi ý. */
export async function scan(p: Page, ...codes: string[]) {
  for (const c of codes) { await search(p).fill(c); await p.keyboard.press('Enter'); }
}
export const row = (p: Page, name: string) => p.locator('.ks-lines tbody tr').filter({ hasText: name });

const isConfirm = (r: Request) => r.method() === 'POST' && new URL(r.url()).pathname === '/api/v1/kiot/ban-hang';
export interface Sent { key: string; body: string }
/** Ghi khoá + nội dung mọi lần gửi đơn. */
export function spy(p: Page): Sent[] {
  const sent: Sent[] = [];
  p.on('request', (r) => { if (isConfirm(r)) sent.push({ key: r.headers()['idempotency-key'] ?? '', body: r.postData() ?? '' }); });
  return sent;
}
/** Máy chủ NHẬN và xử lý đơn nhưng trả lời không về tới máy bán, `times` lần đầu. `hang`: treo thay vì báo đứt. */
export async function loseReplies(p: Page, times: number, hang = false) {
  let n = 0;
  const state = { processed: 0 };
  await p.route('**/api/v1/kiot/ban-hang', async (route) => {
    if (!isConfirm(route.request()) || n >= times) return route.continue();
    n++;
    const r = await route.fetch();
    if (r.status() < 300) state.processed++;
    if (!hang) await route.abort('connectionreset');
  });
  return state;
}
/** Ghi lại trang in thay cho hộp in của trình duyệt (chạy trong cả khung ẩn). */
export async function spyPrint(p: Page) {
  const printed: { page: string; text: string; width: number }[] = [];
  await p.exposeFunction('ghiTrangIn', (x: (typeof printed)[number]) => { printed.push(x); });
  await p.addInitScript(() => {
    window.print = function print(this: Window) {
      const w = this ?? window, d = w.document;
      void (window.top as unknown as { ghiTrangIn: (x: unknown) => void }).ghiTrangIn({ page: d.getElementById('bill-page')?.textContent ?? '', text: d.body.innerText || d.body.textContent || '', width: d.querySelector('.bill')?.getBoundingClientRect().width ?? 0 });
      w.dispatchEvent(new Event('afterprint'));
    };
  });
  return printed;
}
/** Gọi API thật, mặc định bằng tài khoản quản lý, để dựng dữ liệu nhanh. */
let n = 0;
const luot = Date.now().toString(36); // tiến trình chạy lại sau một ca hỏng thì khoá không trùng lượt trước
export async function client(request: APIRequestContext, email = 'quan-ly@vi-du.test') {
  const login = await request.post('/api/v1/auth/login', { data: { email, password: MAT_KHAU, tenantCode: 'e2e', refreshTransport: 'body' } });
  const token = (await login.json()).data.accessToken as string;
  return async (path: string, data: object) => {
    const r = await request.post(path, { data, headers: { authorization: `Bearer ${token}`, 'idempotency-key': `e2e-ds-${luot}-${++n}` } });
    if (!r.ok()) throw new Error(`${path}: ${r.status()} ${await r.text()}`);
    return (await r.json()).data as Record<string, string>;
  };
}
export const itemId = async (sku: string) => String((await query('SELECT id FROM cc_items WHERE code = $1', [sku]))[0]!.id);
