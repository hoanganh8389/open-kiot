// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-28 11:31 PM Johnny Chu - Chu Hoàng Anh] P-OFF-DUYET-MAN — chữ tiếng Việt của màn duyệt đơn bán lúc mất mạng và công tắc ở Thiết lập.
export const offlineReviewVi = {
  mm_title: 'Bán khi mất mạng', mm_intro: 'Bật thì máy bán vẫn chốt đơn và in bill khi mất kết nối, có mạng lại thì tự gửi đơn về.', mm_off: 'Tắt: mất mạng thì chờ có mạng mới bán', mm_on: 'Bật: được bán khi mất mạng',
  mm_rule_limit: 'Lúc mất mạng chỉ nhận tiền mặt, chuyển khoản và quẹt thẻ, thu đủ tiền. Không ghi nợ, không dùng voucher, không đổi điểm, không trả hàng.',
  mm_rule_review: 'Đơn lệch giá, lệch khuyến mại hoặc bán quá tồn thì chờ quản lý duyệt rồi mới sang Kế toán.',
  mm_rule_off: 'Tắt lại thì các đơn đã bán lúc mất mạng vẫn được nhận.',
  mm_views: 'Loại đơn', mm_view_all: 'Đơn của quầy', mm_view_offline: 'Bán lúc mất mạng',
  mm_todo: '{n} đơn mất mạng chờ duyệt', mm_todo_hint: 'Xem và duyệt các đơn bán lúc mất mạng bị lệch',
  mm_status: 'Trạng thái đơn', 'mm_show.pending': 'Chờ duyệt', 'mm_show.approved': 'Đã duyệt', 'mm_show.all': 'Tất cả', 'mm_st.pending': 'Chờ duyệt', 'mm_st.approved': 'Đã duyệt', 'mm_st.matched': 'Khớp, không cần duyệt',
  mm_unverified_only: 'Chỉ đơn chưa kiểm được mật khẩu', mm_unverified: 'Chưa kiểm mật khẩu',
  mm_unverified_note: 'Đơn lập sau khi tải lại trang lúc mất mạng nên chưa kiểm được mật khẩu. Hỏi lại {name} xem có đúng là người bán không.',
  mm_loading: 'Đang tải đơn bán lúc mất mạng…', mm_failed: 'Không tải được đơn bán lúc mất mạng', mm_none_pending: 'Không có đơn nào chờ duyệt', mm_none: 'Không có đơn nào khớp bộ lọc',
  mm_truncated: 'Chỉ hiện {n} đơn mới nhất. Chọn khoảng ngày ngắn hơn để xem đủ.',
  mm_no: 'Số phiếu', mm_order: 'Đơn {no}', mm_printed: 'Số in trên bill', mm_created: 'Giờ bán', mm_received: 'Giờ máy chủ nhận', mm_counter: 'Quầy bán', mm_cashier: 'Người bán', mm_sent_by: 'Người gửi về',
  mm_collected: 'Đã thu', mm_recomputed: 'Máy chủ tính lại', mm_no_recompute: 'Không tính lại được', mm_gap: 'Chênh lệch', mm_same: 'Bằng nhau', mm_less: 'Thu thiếu {amount}', mm_more: 'Thu thừa {amount}',
  mm_why_title: 'Vì sao phải duyệt', mm_decided: 'Người duyệt', mm_note: 'Ghi chú duyệt', mm_note_input: 'Ghi chú (không bắt buộc)',
  mm_approve: 'Duyệt', mm_approving: 'Đang duyệt…', mm_approve_hint: 'Duyệt là nhận đúng số đã thu và gửi đơn sang Kế toán. Cần sửa thì lập phiếu trả hàng sau khi duyệt.',
  mm_approved: 'Đã duyệt đơn {no}.', mm_need_manager: 'Chờ quản lý cửa hàng duyệt.', mm_open_order: 'Xem chi tiết đơn', mm_close: 'Đóng',
  'mm_why.PRICE_MISMATCH': 'Giá bán khác giá của cửa hàng lúc lập đơn', 'mm_why.TOTAL_MISMATCH': 'Tổng tiền khác số máy chủ tính', 'mm_why.TAX_MISMATCH': 'Thuế của mặt hàng khác trên máy chủ', 'mm_why.UNIT_MISMATCH': 'Quy đổi đơn vị tính khác trên máy chủ',
  'mm_why.PROMO_VERSION_STALE': 'Máy bán dùng bản khuyến mại cũ', 'mm_why.PROMO_MISMATCH': 'Tiền giảm hoặc quà khác số máy chủ tính', 'mm_why.PROMO_QUOTA': 'Khuyến mại đã hết lượt hoặc hết số lượng', 'mm_why.STOCK_SHORT': 'Bán quá số hàng còn trong kho',
  'mm_why.QTY_DECIMAL': 'Bán số lượng lẻ mà cửa hàng chưa cho phép', 'mm_why.MANUAL_NO_RIGHT': 'Giảm giá tay hoặc tặng quà tay cần xem lại', 'mm_why.ITEM_NOT_SELLABLE': 'Mặt hàng không được bán hoặc chưa có giá lúc lập đơn', 'mm_why.HISTORY_MISSING': 'Không còn giá cũ để so',
  'mm_why.SALE_NO_INVALID': 'Số phiếu in trên bill không dùng được, đã cấp số mới', 'mm_why.CLOCK_SKEW': 'Đồng hồ máy bán lệch nhiều so với máy chủ', 'mm_why.CASHIER_NO_RIGHT': 'Người bán không còn được đứng quầy này', 'mm_why.COUNTER_CLOSED': 'Quầy đang không được bán',
  'mm_why.SALE_RULE': 'Trái quy định bán hàng', 'mm_why.BOOK_CLOSED': 'Đơn thuộc kỳ đã khoá sổ',
};
