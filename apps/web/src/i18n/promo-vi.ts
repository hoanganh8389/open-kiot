// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:59 PM Johnny Chu - Chu Hoàng Anh] L1-KM — chữ khuyến mại, tiếng Việt (gộp vào vùng kiot-sale; tiếng Anh ở promo-en.ts phải đủ khoá).
export const promoVi = {
  promo: 'Khuyến mãi', promo_button: 'Khuyến mãi ({n})', promo_need_lines: 'Thêm hàng vào giỏ trước', promo_table: 'Chọn quà / giá KM', promo_none: 'Giỏ hiện chưa đủ điều kiện chương trình nào.',
  promo_cheapest: 'Tặng món rẻ nhất', promo_out: 'HẾT TỒN', promo_discount: 'GIÁ KM', promo_gift: 'TẶNG {qty}', promo_block_out_of_stock: 'Quà đã hết tồn', promo_block_conflict: 'Trùng sản phẩm với chương trình đã chọn',
  coupon: 'Mã giảm giá', coupon_ph: 'Nhập mã giảm giá', coupon_add: 'Áp mã', coupon_drop: 'Bỏ mã {code}', tag_promo: 'KM',
  promo_from_cart: 'tính trong số đã chọn mua', promo_cut_stock: 'Tồn quà chỉ đủ {qty}/{max}', promo_cut_pool: 'Kho quà chung còn {qty}/{max}', promo_cut_limit: 'Hết hạn mức chương trình, còn tặng {qty}/{max}', promo_lowered: 'Đã hạ {qty}/{max}', promo_gift_qty: 'Số lượng quà {name}',
  promo_title: 'Chọn quà tặng / giá khuyến mãi', promo_extras: 'Mã giảm giá · điểm', promo_go: 'Tiến hành thanh toán (Enter)', promo_check: 'Kiểm tra khuyến mãi trước khi thanh toán', promo_sum: '{rows} dòng khuyến mãi, {on} đã chọn', promo_filtered: 'đang lọc {n} dòng',
  promo_locked: 'Hoá đơn đang chờ máy chủ xác nhận, không sửa khuyến mãi được.', promo_cannot: 'Không chọn được dòng này:', promo_removed: 'Đã bỏ khuyến mãi:', promo_applied: 'Đã áp khuyến mãi:', promo_again: 'Chọn lại',
  promo_filter: 'Lọc khuyến mãi', promo_filter_ph: 'Lọc theo mã hàng hoặc tên hàng...', promo_pick: 'Chọn', promo_pick_of: 'Chọn {name}, {item}', promo_kind: 'Loại', promo_qty: 'SL tặng', promo_n_of: 'khách chọn {n} quà', promo_one_of: 'chọn 1 trong nhóm',
  promo_nothing: 'Không có lựa chọn khuyến mãi cần xác nhận.', promo_no_match: 'Không có dòng nào khớp "{text}".', promo_pending: 'Cần chọn đủ quà (mỗi nhóm đủ số quà khách được chọn; quà hết tồn thì bỏ chọn) thì mới cho thanh toán.',
  promo_off: 'GIẢM {pct}%', promo_stock: 'SL tồn', promo_list: 'Giá bán lẻ', promo_price: 'Giá KM', promo_picked: 'Đã chọn', promo_skipped: 'KHÔNG ÁP', promo_skip_show: 'Xem {n} chương trình không áp', promo_skip_hide: 'Ẩn {n} chương trình không áp',
  'err.PROMO_CHANGED': 'Khuyến mãi vừa thay đổi', 'err.PROMO_CHANGED.hint': 'Đơn chưa được tạo. Đã tính lại, xem khuyến mãi và tổng tiền rồi thanh toán lại.',
  need_title: 'Chương trình yêu cầu đủ thông tin khách', need_of: '{name} cần {fields}', need_f_phone: 'SĐT', need_f_name: 'Tên khách', need_f_address: 'Địa chỉ', need_f_tax_code: 'MST', need_f_email: 'Email', need_f_birthday: 'Ngày sinh',
  need_pick: 'Chọn khách (F4)', need_pick_hint: 'Chọn khách rồi thanh toán lại.', need_edit: 'Bổ sung thông tin khách', need_edit_hint: 'Bổ sung cho khách này rồi thanh toán lại.', need_add: 'Bổ sung thông tin khách', need_add_hint: 'Bổ sung cho khách này rồi thanh toán lại.',
  need_other: 'Chọn khách khác', need_other_hint: 'Không bổ sung được cho khách này ở quầy: chọn khách khác, hoặc bỏ chọn chương trình.', need_off: 'Không đổi được khách của hoá đơn này: bỏ chọn chương trình để bán giá thường.',
  'err.PROMO_NEED_CUSTOMER': 'Chương trình khuyến mãi cần thêm thông tin khách', 'err.PROMO_NEED_CUSTOMER.hint': 'Đơn chưa được tạo. Bổ sung khách hoặc bỏ chọn chương trình rồi thanh toán lại.',
  lower_title: 'Hạ quà: {name}', lower_note: 'Tặng {qty}/{max} (chương trình cho {max}). Đơn hàng ghi lại số tặng thiếu kèm lý do này.', lower_save: 'Hạ quà', blocked_gift_reason: 'Đã hạ quà chương trình mà chưa nhập lý do. Sửa lại số quà để nhập lý do.',
  o_short: 'Quà tặng thiếu', o_short_of: 'Tặng {given}/{entitled}: {reason}',
} as const;
