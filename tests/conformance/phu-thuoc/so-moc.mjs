// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer app
// [2027-01-01 05:15 PM Johnny Chu - Chu Hoàng Anh] P9-DO — so nợ đo được với mốc đã khoá (moc-no.json): từng khoá chỉ được giảm, khoá mới là nợ mới.

/** Tên và cách sửa của từng loại nợ. */
export const LOAI = {
  vong: ['Vòng phụ thuộc', 'bỏ chiều gọi này: đưa phần dùng chung xuống lớp nền, hoặc để khoang lớp trên truyền giá trị / hàm vào'],
  goiNguoc: ['Gọi ngược lớp', 'khoang lớp dưới không gọi khoang lớp trên: nhận giá trị qua tham số, hoặc dời hàm về khoang làm chủ nó'],
  ghiCheo: ['Ghi bảng của khoang khác', 'gọi hàm ghi của khoang làm chủ bảng, truyền cùng giao dịch (tx)'],
  docCheo: ['Đọc thẳng bảng của khoang khác', 'dùng hàm đọc hoặc khung nhìn của khoang làm chủ bảng'],
  nhieuNoiGhi: ['Bảng có nhiều thư mục ghi', 'gom lệnh ghi về hàm đã có ở một nơi'],
  ghiBangLoi: ['Ghi thẳng bảng của lõi', 'gọi hàm hoặc cổng của lõi'],
  bangGhepDong: ['Tên bảng ghép lúc chạy', 'viết thẳng tên bảng trong câu SQL; ghép động thì phép đo không biết ai ghi bảng nào'],
};

/** Gộp kết quả đo thành mốc: loại → khoá → số chỗ, sắp theo chữ để tệp ít đổi. */
export function toBaseline(no) {
  return Object.fromEntries(Object.keys(LOAI).map((k) => [k, Object.fromEntries([...no[k]].map(([key, at]) => [key, at.length]).sort(([a], [b]) => (a < b ? -1 : 1)))]));
}
export const total = (m) => Object.values(m ?? {}).reduce((s, n) => s + n, 0);

/** Nợ mới (`tang`) và nợ đã giảm mà mốc chưa hạ (`giam`) của một loại. */
export function compare(kind, no, moc) {
  const now = toBaseline(no)[kind], old = moc[kind] ?? {};
  const tang = Object.keys(now).filter((k) => now[k] > (old[k] ?? 0)).map((k) => ({ key: k, now: now[k], old: old[k] ?? 0, at: no[kind].get(k) }));
  const giam = Object.keys(old).filter((k) => old[k] > (now[k] ?? 0)).map((k) => ({ key: k, now: now[k] ?? 0, old: old[k] }));
  return { tang, giam, now: total(now), old: total(old) };
}
