// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-01 12:24 AM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN-2 — tên nhóm và cột của menu đầu trang.
// [2026-12-31 09:29 PM Johnny Chu - Chu Hoàng Anh] L1-GIAO-DIEN — tên nhóm menu Quản trị.
// [2026-12-27 07:40 PM Johnny Chu - Chu Hoàng Anh] L1-KHUNG — chữ khung ứng dụng và đầu trang, tiếng Việt (câu theo RouteError, PosHeader, ChangePasswordDialog của OpenPOS).
export const shellVi = {
  crash_title: 'Không mở được màn này', crash_text: 'Có lỗi khi mở màn. Bấm Tải lại để thử lại; vẫn lỗi thì báo người hỗ trợ.', crash_stale: 'POS vừa được cập nhật. Bấm Tải lại để dùng bản mới.',
  crash_reloading: 'Đã có bản POS mới, đang tải lại…', crash_reload: 'Tải lại', to_sale: 'Về màn bán', crash_detail: 'Chi tiết cho người hỗ trợ', page_404: '404 - Không có trang này',
  account: 'Nhân viên phụ trách', account_title: 'Tài khoản: đổi mật khẩu, đăng xuất',
  shift_btn_open_title: 'Mở ca: đếm tiền đầu ca trong két rồi mở ca để bán', shift_btn_close_title: 'Chốt ca: đếm két theo mệnh giá, xem việc còn dở, in phiếu chốt ca',
  menu_new: 'Mới', menu_new_in: 'Có mục mới', admin_open: 'Mở trang quản trị', admin_loading: 'Đang tải…',
  mn_menu: 'Menu', mn_overview: 'Tổng quan', mn_stock: 'Kho', mn_fund: 'Quỹ - Ngân hàng', mn_reports: 'Báo cáo', mn_setup: 'Thiết lập',
  mn_move: 'Chuyển kho', mn_onhand: 'Tồn kho', mn_cash: 'Quỹ tiền mặt', mn_bank: 'Ngân hàng', mn_shop: 'Cửa hàng', mn_catalog: 'Danh mục', mn_other: 'Khác', mn_settings: 'Cài đặt',
  pw_title: 'Đổi mật khẩu', pw_hint: 'Mật khẩu dùng chung cho mọi cửa hàng và trang quản trị.', pw_current: 'Mật khẩu hiện tại', pw_next: 'Mật khẩu mới', pw_confirm: 'Nhập lại mật khẩu mới',
  pw_need_current: 'Nhập mật khẩu hiện tại', pw_too_short: 'Mật khẩu mới cần ít nhất {min} ký tự', pw_same: 'Mật khẩu mới phải khác mật khẩu hiện tại', pw_need_confirm: 'Nhập lại mật khẩu mới', pw_mismatch: 'Hai ô mật khẩu mới không khớp',
  pw_wrong: 'Mật khẩu hiện tại không đúng', pw_failed: 'Không đổi được mật khẩu', pw_busy: 'Đang đổi…', pw_done: 'Đã đổi mật khẩu.', pw_cancel: 'Huỷ',
  tabs_title: 'Trang đang mở', tabs_fixed: '{name} (tab cố định)', tabs_drag: '{name} — kéo để đổi chỗ', tabs_close: 'Đóng trang {name}', tabs_close_all: 'Đóng tất cả', tabs_close_all_title: 'Đóng mọi trang, giữ lại Bán hàng và tab cố định',
  tabs_online: '{n} đơn online đang chờ', tabs_news: 'Khách vừa phản hồi {n} đơn online (sửa, huỷ, nhắn, khiếu nại).', tabs_news_see: 'Xem', tabs_news_hide: 'Ẩn',
  tabs_waiting: '{receipts} phiếu chờ nhận · {approvals} đề nghị chờ duyệt', tabs_ask_one: 'Đóng {name}?', tabs_ask_all: 'Đóng tất cả trang?', tabs_lose_yes: 'Đóng, bỏ thay đổi',
  tabs_lose_one: 'Trang này đang có thay đổi chưa lưu. Đóng sẽ bỏ các thay đổi đó.', tabs_lose_all: '{n} trang đang có thay đổi chưa lưu. Đóng sẽ bỏ các thay đổi đó.',
  mq_logo: 'Logo cửa hàng', mq_title: 'Menu Quỹ - Ngân hàng', mq_off: 'Ẩn nhóm này', mq_on: 'Hiện nhóm này',
  mq_intro: 'Ẩn thì menu ở quầy không còn nhóm Quỹ - Ngân hàng. Số liệu và quyền không đổi, vẫn mở được bằng liên kết dưới đây. Riêng mục Quản lý quỹ tự ẩn ở chi nhánh đang tắt sổ quỹ.',
} as const;
