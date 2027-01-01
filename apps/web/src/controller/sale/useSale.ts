// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2026-12-31 10:02 PM Johnny Chu - Chu Hoàng Anh] MM-7, L1-CA-CHO — còn mã quét chưa tìm được thì không mở thanh toán; hộp trả tiền mở lúc chưa đọc được công tắc bắt buộc mở ca thì nhường cho hộp Mở ca khi đọc xong.
// [2026-12-27 01:17 PM Johnny Chu - Chu Hoàng Anh] L1-QUET — món quét, quà, lý do giảm, khách, hộp trả tiền đều gắn với hoá đơn lúc ra lệnh; hoá đơn đó không nhận được nữa thì báo, không ghi vào hoá đơn khác.
// [2026-12-27 11:16 AM Johnny Chu - Chu Hoàng Anh] P3-2 — CONTROLLER màn bán: ghép danh tính, quầy, ca, giỏ, tìm hàng, báo giá, trả tiền, phím tắt. View chỉ nhận kết quả của hook này.
//   Luồng theo open-pos@104b3075:react/src/features/sale/SaleScreen.tsx (openPayment, requirePayMethod, F2 / F7 / F8 / F9).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyedCall } from '../../model/http';
import { customersApi } from '../../model/customers/api';
import { ordersApi } from '../../model/orders/api';
import type { Identity, SaleRule } from '../../model/sale/api';
import { NO_PAPERS, offlineBlock, useOffline, useOfflineAt, type OfflineBlock } from '../offline/useOffline';
import { activeTab, addItem, cartScope, choosePay, isLocked, tabById, tabOfLine, type FoundItem } from '../../model/sale/cart';
import { addGift, setDiscount, type ManualDiscount } from '../../model/sale/manual';
import { confirmAsk } from '../../model/sale/promo';
import { chosenPay, payLocked, transferChoice, type PayChoice } from '../../model/sale/split';
import { voucherPay } from '../../model/sale/vouchers';
import { errorCode } from '../../model/sale/attempt';
import { addBlock, type AddBlock } from '../../model/sale/stock-guard';
import { useCart } from './useCart';
import { useCheckout } from './useCheckout';
import { useCounter } from './useCounter';
import { useCustomer } from './useCustomer';
import { useCustomerCare } from './useCustomerCare';
import { useExchange } from './useExchange';
import { useExtras } from './useExtras';
import { useNeed } from './useNeed';
import { useNextCustomer } from './useNextCustomer';
import { useMinSale } from './useMinSale';
import { usePaperVouchers } from './usePaperVouchers';
import { usePoints } from './usePoints';
import { usePromo } from './usePromo';
import { useQuote } from './useQuote';
import { useReprice } from './useReprice';
import { useSaleKeys } from './useSaleKeys';
import { useSearch, type Target } from './useSearch';
import { useShift } from './useShift';
import { useUntaxed } from './useUntaxed';
import { useVerify } from './useVerify';

/** Vì sao nút Thanh toán đang tắt. */
export type PayBlocked = 'pending' | 'empty' | 'no_quote' | 'zero' | 'min_total' | 'exchange_low' | 'redeem' | 'gift_reason' | 'verifying' | 'shift_none' | 'shift_loading' | null;

/** no = số phiếu, refund = tiền phải trả lại khách khi huỷ. */
export type QrNotice = { kind: 'next_found' | 'next_new' | 'next_unsure' | 'open' | 'cancelled' | 'busy' | 'exchange' | 'exchange_full' | 'exchange_qr' | 'qr_off' | 'ship_qr' | `off_${OfflineBlock}`; no: string; refund: string };
/** Món không vào được hoá đơn đã nhắm: đã đóng, đã bán xong, đang chờ xác nhận hoặc đã đổi quầy. */
export interface Lost { code: 'gone'; items: { name: string; no: number }[] }
export type NotAdded = AddBlock | { code: 'locked' } | Lost;
export type ManualAsk = { kind: 'gift'; to: Target } | { kind: 'discount'; key: string; d: ManualDiscount };
export function useSale(call: KeyedCall, known?: Identity, nextFor: string | null = null, nextCode: string | null = null) {
  const { api, net } = useOffline(call);
  const orders = useMemo(() => ordersApi(call), [call]), customers = useMemo(() => customersApi(call), [call]);
  const counter = useCounter(api, known);
  const { who, quay } = counter;
  const [dialogOf, setDialogOf] = useState<{ tabId: string; choice: PayChoice } | null>(null);
  const [payNext, setPayNext] = useState<{ tabId: string; choice: PayChoice } | null>(null);
  const [payMissing, setPayMissing] = useState(0), [notAdded, setNotAdded] = useState<NotAdded | null>(null);
  const [rule, setRule] = useState<SaleRule | null>(null);
  const { setShiftOpen, ...till } = useShift(api, quay, rule?.require_shift === true), { shiftOpen, shiftBlocks } = till, qrReady = net.active ? false : till.qrReady;
  /** Hộp giảm tay (chờ lý do) hoặc quà tay đang mở. */
  const [manual, setManual] = useState<ManualAsk | null>(null);
  /** Câu báo sau khi rời hộp chuyển khoản; mất khi thêm hàng cho đơn kế. */
  const [notice, setNotice] = useState<QrNotice | null>(null);
  const enforceStock = useRef(true); // chưa đọc được chính sách ⇒ chặn như OpenPOS
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => { api.saleRule().then(setRule, () => undefined); /* chưa đọc được công tắc ⇒ coi như tắt */ api.blocksStock().then((v) => { enforceStock.current = v; }, () => undefined); }, [api]);

  const scope = who && quay ? cartScope({ ...who, quay }) : null;
  const cart = useCart(scope);
  const tab = activeTab(cart.state);
  const extras = useExtras(api, cart, tab, rule?.ship_collect === true), { reloadSources } = extras;
  const { quote, requote } = useQuote(api, cart.phase === 'ready' ? quay : null, tab, extras.source);
  useOfflineAt(net, who, quay, requote);
  const { repriced, hideRepriced } = useReprice(cart, tab, quote);
  const gate = useVerify(api, quay, cart, enforceStock, requote), { verify } = gate;
  const promo = usePromo(cart, tab, quote), { due, openSheet } = promo;
  const swap = useExchange(cart, quay, tab, quote, setNotice, extras.ship);
  /** Hộp trả tiền thuộc về hoá đơn đã mở nó; sang hoá đơn khác là hết. Khuyến mại chưa xem thì bảng khuyến mại mở trước (SaleScreen.tsx:216 của OpenPOS). */
  const asked = dialogOf?.tabId === tab.id ? dialogOf.choice : null;
  const noShift = shiftBlocks === 'shift_none' && !isLocked(tab); // đơn đã gửi thì giữ hộp: phải theo tới khi rõ kết quả
  const dialog = noShift || promo.due || promo.open || promo.lacks || promo.spent || swap.low ? null : asked && swap.covered ? 'TM' : asked; // đổi ngang giá, voucher hãng trả hết: không còn gì để chia hay chuyển khoản
  useEffect(() => { if (asked && noShift) { setDialogOf(null); setShiftOpen(true); } }, [asked, noShift, setShiftOpen]);
  useEffect(() => { if (asked && due && !noShift) { setDialogOf(null); openSheet(asked); } }, [asked, due, noShift]); // eslint-disable-line react-hooks/exhaustive-deps -- openSheet đổi theo tab đang mở
  useEffect(() => { if (asked && (swap.low || (promo.spent && !due))) setDialogOf(null); }, [asked, swap.low, promo.spent, due]); // bấm F7 lúc còn đang tính tiền, tính xong mới biết hàng mới chưa đủ bù
  const shown = useRef(quote);
  shown.current = quote;
  const checkout = useCheckout(api, quay, cart, requote, useCallback((x) => (shown.current.status === 'ok' && shown.current.quote.promo ? confirmAsk(x, shown.current.quote.promo) : undefined), []), extras.sourceFor,
    useCallback((x) => (shown.current.status === 'ok' ? voucherPay(x, shown.current.quote.vouchers) : undefined), []), extras.shipFor, useCallback(() => (net.allowed && shown.current.status === 'ok' ? shown.current.quote : undefined), [net.allowed]));
  const { apply, current } = cart, closePay = useCallback(() => setDialogOf(null), []);
  const lost = useCallback((name: string, no: number) => setNotAdded((x) => ({ code: 'gone', items: [...(x?.code === 'gone' ? x.items : []), { name, no }] })), []);
  const targetNow = useCallback((): Target => { const { id, no } = activeTab(current()); return { id, no }; }, [current]);
  const customer = useCustomer(customers, cart, lost, net);
  const care = useCustomerCare(customers, cart, { credit: rule?.sell_on_credit === true, edit: rule?.customer_edit === true, sold: checkout.receipt?.receipt.sale_id ?? null, lost, changed: requote });
  const need = useNeed(quote, tab, care, customer, asked !== null && !due && promo.lacks, closePay);
  const points = usePoints(customers, cart, tab, quote, care.code, checkout.receipt?.receipt.sale_id ?? null);
  useNextCustomer(cart, orders, customers, nextFor, nextCode, useCallback((how, no) => setNotice({ kind: how === 'busy' ? how : `next_${how}`, no, refund: '0' }), []));
  const canManual = Boolean(rule?.manual_promo_me || rule?.manual_promo_all || who?.permissions?.includes('kiot:chiet-khau-sua'));
  const { clearFailure, failure } = checkout, wrong = quote.status === 'error' ? quote.error : failure?.error;
  // Cửa hàng bắt buộc mở ca mà quầy chưa mở ⇒ bật luôn hộp Mở ca; đơn vẫn giữ trong giỏ
  useEffect(() => { if (failure && errorCode(failure.error) === 'SHIFT_REQUIRED') setShiftOpen(true); }, [failure, setShiftOpen]);
  useEffect(() => { if (wrong && errorCode(wrong) === 'SALE_SOURCE') reloadSources(wrong); }, [wrong, reloadSources]); // nguồn vừa ngừng dùng ⇒ lấy danh sách mới
  const onPick = useCallback((list: FoundItem[], to: Target) => {
    for (const it of list) {
      const s = current();
      const at = tabById(s, to.id);
      if (at && isLocked(at) && s.activeId === to.id) { setNotAdded({ code: 'locked' }); continue; }
      const no = at && !isLocked(at) ? addBlock(s, it, enforceStock.current) : null;
      if (no) setNotAdded(no);
      else if (!at || isLocked(at) || !apply((c, e) => addItem(c, it, e, to.id))) lost(it.name, to.no);
      else { clearFailure(); setNotice(null); hideRepriced(); }
    }
  }, [apply, current, clearFailure, lost, hideRepriced]);
  const search = useSearch(api, quay, scope, targetNow, onPick, useCallback(() => setNotAdded(null), []));
  // Không thấy mã ⇒ chữ vẫn nằm trong ô và được bôi đen: gõ hoặc quét tiếp là thay luôn (useProductSearch.ts của OpenPOS)
  useEffect(() => { if (search.note?.kind === 'not-found') searchRef.current?.select(); }, [search.note]);
  useEffect(() => { setNotAdded((x) => (x?.code === 'gone' ? x : null)); setPayMissing(0); }, [tab.id]);
  const minSale = useMinSale(api, quay, quote.status === 'ok' ? quote.quote.totals.total : null, wrong);
  const payBlocked: PayBlocked = isLocked(tab) ? 'pending' : quote.status === 'empty' ? 'empty' : shiftBlocks ? shiftBlocks : quote.status === 'error' ? 'no_quote'
    : quote.status === 'ok' && Number(quote.quote.totals.total) === 0 ? 'zero' : minSale.low ? 'min_total' : swap.low ? 'exchange_low' : points.problems.length ? 'redeem' : promo.noReason.length ? 'gift_reason' : gate.verifying ? 'verifying' : null;
  const choose = useCallback((c: PayChoice) => { setPayMissing(0); setNotice((n) => (n?.kind === 'qr_off' || n?.kind === 'ship_qr' ? null : n)); apply((s) => choosePay(s, c)); }, [apply]);
  /** F7 / F8 / F9: chọn thẳng hình thức rồi mở hộp thanh toán. Quét xong bấm liền tay thì chờ mã vừa quét vào giỏ đã. */
  const payWith = (c: PayChoice) => {
    const off = net.active && offlineBlock({ tab, ship: extras.ship, methods: [c] }); if (off) return setNotice({ kind: `off_${off}`, no: '', refund: '0' });
    if (c === 'QR' && tab.exchange) return setNotice({ kind: 'exchange_qr', no: '', refund: '0' }); // SaleScreen.tsx:239 của OpenPOS
    if (c === 'QR' && extras.ship !== '0') return setNotice({ kind: 'ship_qr', no: '', refund: '0' }); // SaleScreen.tsx:241 của OpenPOS
    if (payLocked(c, qrReady)) return setNotice({ kind: 'qr_off', no: '', refund: '0' }); // SaleScreen.tsx:193 của OpenPOS
    choose(c);
    if (payBlocked === 'shift_none') return setShiftOpen(true);
    if (payBlocked === 'min_total') return void minSale.load(); // mức có thể vừa hạ: hỏi lại, được thì nút tự mở
    if (search.waiting > 0) setPayNext({ tabId: tab.id, choice: c });
    else if (!payBlocked && !checkout.receipt) { setNotAdded(null); void verify(() => setDialogOf({ tabId: tab.id, choice: c })); }
  };
  useEffect(() => {
    if (!payNext) return;
    if (payNext.tabId !== tab.id) return setPayNext(null); // đã sang hoá đơn khác: không mở hộp tiền ở đó
    if (search.waiting > 0) return;
    setPayNext(null);
    if (!payBlocked && !notAdded && !search.note && !search.failed) void verify(() => setDialogOf(payNext)); // có mã không vào giỏ ⇒ để thu ngân xem câu báo trước
  }, [payNext, search.waiting, search.note, search.failed, payBlocked, notAdded, tab.id, verify]);
  /** Nút Thanh toán: chưa chọn hình thức ⇒ ô nháy đỏ và nhận con trỏ (SaleToolbar vẽ lại ô theo payMissing). */
  const pay = () => {
    const c = chosenPay(tab.payMethod, qrReady, Boolean(tab.exchange));
    if (c) return payWith(c);
    if (tab.payMethod && payLocked(tab.payMethod, qrReady)) setNotice({ kind: 'qr_off', no: '', refund: '0' }); // chọn QR rồi mới bị khoá: nói lý do
    setPayMissing((n) => n + 1);
  };
  // QR: không có hộp nhập, có báo giá đúng giỏ này thì lập đơn chờ ngay (SaleScreen.tsx:238 của OpenPOS)
  const { pay: send } = checkout;
  useEffect(() => {
    if (dialog !== 'QR' || quote.status === 'loading') return;
    setDialogOf(null);
    if (quote.status === 'ok') { const total = quote.quote.vouchers?.due ?? quote.quote.totals.total; send([{ method: 'QR', amount: total }], total); }
  }, [dialog, quote, send]);
  /** Dòng đang chờ lý do giảm, dù thu ngân đã sang hoá đơn khác; dòng không còn thì thôi hỏi. */
  const discounting = manual?.kind === 'discount' ? tabOfLine(cart.state, manual.key)?.lines.find((l) => l.key === manual.key) : undefined;
  useEffect(() => { if (manual?.kind === 'discount' && !discounting) setManual(null); }, [manual, discounting]);
  const focusSearch = useCallback(() => searchRef.current?.focus(), []);
  useSaleKeys((c) => {
    if (document.querySelector('[data-shell-sheet]') || checkout.receipt || manual || care.ask || shiftOpen || promo.open || promo.lowering || points.open || extras.noteOpen || gate.report) return;
    if (c.do === 'pay') payWith(c.choice === 'CK' ? transferChoice(qrReady, Boolean(tab.exchange)) : c.choice);
    else if (dialog) return;
    else if (c.do === 'customer') customer.ref.current?.focus();
    else focusSearch();
  }, cart.phase === 'ready');
  useEffect(() => { if (cart.phase === 'ready' && !dialog && !promo.open && !promo.lowering && !points.open && !manual && !care.ask && !shiftOpen && !gate.report && !checkout.receipt) focusSearch(); }, [cart.phase, care.ask, gate.report, tab.id, tab.customer, dialog, promo.open, promo.lowering, points.open, manual, shiftOpen, checkout.receipt, focusSearch]);

  const papers = usePaperVouchers(api, quay, checkout.receipt?.receipt.sale_id ?? null, wrong);

  return {
    ...counter, net, minTotal: minSale.min, papers: net.active ? NO_PAPERS : papers, ...till, qrReady, orders, cart, tab, quote, requote, checkout, search, searchRef, dialog, payBlocked, payMissing, notAdded, choose, pay, payWith,
    promo, repriced, ...swap, ...extras, ...gate,
    /** Xem xong bảng khuyến mại ⇒ đi tiếp hình thức đang chờ. */
    payReviewed: () => { const c = promo.next; promo.closeSheet(); if (c) payWith(c); else pay(); },
    customer, care, need, points, customers,
    /** Voucher của khách theo báo giá; trống khi không chọn mã và khách không có voucher. */
    voucherQuote: (quote.status === 'ok' ? quote.quote : quote.status === 'loading' ? quote.last : undefined)?.vouchers ?? null,
    /** Dòng quà đổi điểm máy chủ thêm vào báo giá. */
    redeemLines: (quote.status === 'ok' ? quote.quote : quote.status === 'loading' ? quote.last : undefined)?.lines.filter((l) => l.line_key.startsWith('lp-')) ?? [], canManual, manual,
    sellOnCredit: rule?.sell_on_credit === true && !net.active, methodAsk: rule?.method_ask ?? {},
    /** Số vừa gõ chỉ vào giỏ sau khi có lý do; bỏ giảm thì không cần. */
    discount: (key: string, d: ManualDiscount | null) => { if (d) setManual({ kind: 'discount', key, d }); else apply((c, e) => setDiscount(c, key, null, undefined, e)); },
    saveDiscount: (reason: string) => { if (manual?.kind === 'discount') apply((c, e) => setDiscount(c, manual.key, manual.d, reason, e)); setManual(null); },
    discounting,
    openGift: () => setManual({ kind: 'gift', to: targetNow() }),
    findItems: (q: string) => api.search(quay ?? '', q.trim(), 20),
    addGift: (it: FoundItem, g: { unit: string; qty: string; reason: string }) => {
      const to = manual?.kind === 'gift' ? manual.to : targetNow();
      const at = tabById(current(), to.id);
      if (!at || isLocked(at) || !apply((c, e) => addGift(c, it, g, e, to.id))) lost(it.name, to.no);
      setManual(null);
    },
    closeManual: useCallback(() => setManual(null), []),
    notice, untaxed: useUntaxed(api, quay, tab, quote),
    leaveQr: (n: QrNotice) => { setNotice(n); checkout.nextReceipt(); },
    closePay,
  };
}
export type Sale = ReturnType<typeof useSale>;
