// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-27 01:50 PM Johnny Chu - Chu Hoàng Anh] L1-TRA — chữ màn hoàn hàng, tiếng Việt (gộp vào vùng kiot-sale; tiếng Anh ở returns-en.ts phải đủ khoá).
export const returnsVi = {
  returns: 'Hoàn hàng', return_more: 'Hoàn tiếp', return_find: 'Hoàn / đổi', return_loading: 'Đang tải phiếu hoàn…', return_failed: 'Không tải được danh sách phiếu hoàn', return_none: 'Không có phiếu hoàn nào trong khoảng lọc.',
  return_cut: 'Khoảng ngày có nhiều phiếu, mới tải {n} trên {all} phiếu. Thu hẹp khoảng ngày để xem đủ.', return_count: '{n} phiếu', return_no: 'Mã hoàn', return_sale: 'Đơn gốc', return_items: 'Số món', return_date: 'Ngày tạo', return_late_tag: 'quá hạn',
  return_title: 'Hoàn hàng đơn {no}', return_paid: 'tổng đơn {amount}', return_deadline: 'hạn đổi trả {date}', return_sold: 'Đã bán', return_before: 'Đã hoàn', return_now: 'Hoàn lần này', return_money: 'Tiền hoàn',
  return_qty_of: 'Hoàn {name}', return_out: 'Hết', return_only_left: 'Chỉ còn trả được {qty}, đã lấy {qty}.', return_gift_too: 'quà trả theo', return_by: 'Hoàn bằng', return_reason: 'Lý do', return_refund: 'Trả khách', return_submit: 'Xác nhận hoàn', return_sending: 'Đang gửi…', return_done: 'Đã hoàn {no}, trả khách',
  return_need_qty: 'Chọn số lượng cần hoàn.', return_need_reason: 'Nhập lý do hoàn.', return_all_done: 'Đơn này đã hoàn hết hàng.',
  return_denied: 'Tài khoản này không lập được phiếu hoàn, nhờ quản lý.', return_blocked_voided: 'Đơn đã huỷ, không hoàn hàng được.', return_blocked_awaiting_payment: 'Đơn còn chờ chuyển khoản, chưa hoàn hàng được.',
  'method.DOI_TRU': 'Đối trừ (đổi hàng)',
  'err.SALE_NOT_RETURNABLE': 'Đơn đã huỷ hoặc còn chờ tiền, không hoàn hàng được', 'err.RETURN_EXPIRED': 'Quá hạn đổi trả', 'err.RETURN_EXPIRED.hint': 'Đóng hộp rồi mở lại để gửi yêu cầu duyệt.', 'err.RETURN_APPROVAL_NOTE': 'Quá hạn đổi trả: cần yêu cầu đã duyệt',
  'err.RETURN_REASON': 'Nhập lý do hoàn', 'err.RETURN_EMPTY': 'Chọn số lượng cần hoàn', 'err.RETURN_QTY': 'Số lượng hoàn vượt số còn trả được', 'err.RETURN_QTY.hint': 'Đơn có thể vừa được hoàn ở máy khác: đóng hộp rồi mở lại.', 'err.RETURN_GIFT_REQUIRED': 'Trả hàng mua thì phải trả kèm quà tặng theo hàng đó',
  // [2026-12-28 12:55 AM Johnny Chu - Chu Hoàng Anh] L3-TRA-QL — lịch sử, chi tiết phiếu, câu lỗi
  return_customer: 'Khách hàng', return_phone: 'SĐT', return_goods: 'Hàng hoàn', return_sum: 'Tổng {n} phiếu', return_excel: 'Xuất Excel', return_nothing_out: 'Không có phiếu hoàn nào để xuất.', return_offline: 'Mất kết nối: hoàn và đổi hàng phải chờ có mạng lại.', return_points_short: 'còn thiếu {n} điểm', return_doc: 'Phiếu hoàn {no}', return_doc_failed: 'Không mở được phiếu hoàn', return_open_sale: 'Xem đơn gốc', return_who: 'Người lập', return_sold_at: 'Nơi bán đơn gốc', return_approval: 'Ghi chú duyệt', return_to_kho: 'về kho {kho}', return_paid_out: 'Đã trả khách {amount} bằng {by} lúc {at}, mã khoản {ref}.', return_offset_into: 'Đối trừ {amount} vào đơn {no}.', return_point_gift: 'Quà đổi điểm, không trả',
  'err.RETURN_TAX_INVOICE': 'Đơn đã lên hoá đơn cho mã số thuế người mua: chuyển kế toán lập phiếu trả',
  'err.RETURN_NO_BAD_KHO': 'Chi nhánh chưa khai kho hàng trả lại cho hàng lỗi, hết hạn: nhờ người cài đặt khai kho, hoặc chọn Nguyên vẹn',
  'err.RETURN_BAD_KHO_SELLS': 'Kho hàng trả lại đang là kho bán của một quầy: nhờ người cài đặt chọn kho khác',
  'err.RETURN_CONDITION': 'Mỗi dòng chỉ một tình trạng: phần hàng lỗi lập phiếu hoàn riêng',
  'err.RETURN_REQUEST_MISMATCH': 'Phiếu hoàn khác hàng, số lượng hoặc tình trạng đã duyệt: hoàn đúng nội dung đã duyệt hoặc gửi yêu cầu mới',
  'err.RETURN_REQUEST_NOT_NEEDED': 'Đơn còn trong hạn: hoàn luôn, không cần duyệt',
  'err.RETURN_REQUEST_REASON': 'Từ chối thì phải ghi lý do',
  'err.RETURN_OTHER_SHOP.OFF': 'Đơn mua ở cửa hàng {shop}, cửa hàng này không nhận: mời khách ra cửa hàng đã bán, hoặc gửi yêu cầu duyệt',
  'err.RETURN_OTHER_SHOP.TAX_CODE_MISSING': 'Đơn mua ở cửa hàng {shop} mà chưa khai đủ mã số thuế: chỉ hoàn khác cửa hàng khi hai nơi cùng mã số thuế',
  'err.RETURN_OTHER_SHOP.TAX_CODE_DIFFERENT': 'Đơn mua ở cửa hàng {shop}, khác mã số thuế: khách mang về hoàn ở cửa hàng cùng mã số thuế',
  'err.RETURN_REQUEST_STATE.pending': 'Yêu cầu chưa được duyệt',
  'err.RETURN_REQUEST_STATE.approved': 'Yêu cầu này đã được duyệt rồi',
  'err.RETURN_REQUEST_STATE.rejected': 'Yêu cầu này đã bị từ chối',
  'err.RETURN_REQUEST_STATE.used': 'Yêu cầu này đã dùng cho một phiếu hoàn khác',
  'err.RETURN_REQUEST_OPEN.pending': 'Đơn đã có yêu cầu đang chờ duyệt: đóng hộp rồi mở lại',
  'err.RETURN_REQUEST_OPEN.approved': 'Đơn đã có yêu cầu được duyệt: đóng hộp rồi mở lại để lập phiếu theo yêu cầu đó',
} as const;
