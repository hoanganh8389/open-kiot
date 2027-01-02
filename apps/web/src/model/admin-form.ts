// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-02 05:26 PM Johnny Chu - Chu Hoàng Anh] GIA-GO-TAY, MAT-HANG-SUA, MAT-HANG-HOI — MODEL thuần: chỉnh metadata màn của lõi trước khi đưa cho ScreenRenderer. Ba chỗ lõi 0.9.18 còn thiếu, sửa ở lõi xong thì gỡ:
//   1. ô tiền gửi nguyên chữ gõ, "55.000" hợp khuôn số lẻ nên thành 55 (web-shell/field-kinds checkDecimalField);
//   2. thực thể lớp master không khai permissions.write nên mọi ô thành chỉ đọc, dù lệnh thêm / sửa có và người dùng có quyền (platform/entity/screen fieldUi);
//   3. nút ngoài thêm / sửa / lưu trữ gọi thẳng với { id }, thiếu giá trị mới (web-shell/components DetailScreen).
import { fieldKind, registerFieldKind } from '@bizcity/web-shell/field-kinds';
import type { ActionMeta, FieldMeta, ScreenMeta } from '@bizcity/web-shell/model';
import { vi } from '../i18n/vi';
import { readAmount } from './amount';

/** Ô tiền đọc kiểu Việt Nam. Số từ máy chủ là kiểu number: giữ nguyên, không đọc lại như chữ gõ. */
const MONEY = 'kiot-tien', core = fieldKind('money');
const scaleOf = (f: { scale?: number }) => f.scale ?? 4;
registerFieldKind(MONEY, {
  display: core.display, input: 'decimal',
  check: (v, f, t) => {
    const read = typeof v === 'string' ? readAmount(v, scaleOf(f)) : v;
    return read === null ? vi.amountUnclear.replace('{label}', f.label) : core.check!(read, f, t);
  },
});

/** Ô mà lệnh thêm / sửa của @bizcity/catalog nhận (input của action). Ô ngoài danh sách vẫn chỉ đọc. */
const OPEN: Record<string, { create: string[]; update: string[] }> = {
  'catalog.item': { create: ['code', 'name', 'category_id', 'brand_id', 'uom', 'status', 'parent_item_id', 'type_key'], update: ['name', 'category_id', 'brand_id', 'uom', 'type_key'] },
  'catalog.category': { create: ['kind', 'code', 'name', 'parent_id'], update: ['code', 'name', 'parent_id'] },
  'catalog.org-unit': { create: ['kind', 'code', 'name', 'parent_id'], update: ['name', 'parent_id'] },
  'catalog.partner': { create: ['code', 'name', 'kind', 'tax_code', 'phone', 'email', 'address'], update: ['name', 'kind', 'tax_code', 'phone', 'email', 'address'] },
  'catalog.warehouse': { create: ['code', 'name', 'org_unit_id', 'parent_id', 'address', 'is_default'], update: ['name', 'org_unit_id', 'address', 'is_default'] },
};
const ASKS = ['recode', 'status'];
const NEXT: Record<string, string[]> = { draft: ['active', 'retired'], active: ['retired'] };
/** Màn có nút phải hỏi giá trị mới. */
export const ASK_SCREENS = Object.keys(OPEN);
export const statusName = (s: string): string => (vi.status as Record<string, string>)[s] ?? s;
/** Trạng thái đi tiếp được của mặt hàng (catalog.item.status); máy chủ vẫn kiểm lại. */
export const nextStatuses = (now: string): string[] => NEXT[now] ?? [];

const isAsk = (m: ScreenMeta, a: ActionMeta) => m.entity in OPEN && ASKS.includes(a.verb);
/** Lệnh phải hỏi giá trị mới trước khi gửi. Máy chủ đã bỏ lệnh người xem không có quyền. */
export const asksOf = (m: ScreenMeta): ActionMeta[] => m.actions.filter((a) => isAsk(m, a));

export function adminMeta(m: ScreenMeta, editing: boolean): ScreenMeta {
  const verb = editing ? 'update' : 'create', open = m.actions.some((a) => a.verb === verb) ? OPEN[m.entity]?.[verb] ?? [] : [];
  const field = (f: FieldMeta): FieldMeta => ({
    ...f, ...(f.kind === 'money' ? { kind: MONEY as FieldMeta['kind'] } : {}),
    ...(open.includes(f.name) && !f.masked ? { readOnly: false, ...(f.kind === 'bool' ? { required: false } : {}) } : {}), // ô tích bỏ trống là Không
    ...(m.entity === 'catalog.item' && f.name === 'status' ? { valueLabels: vi.status, ...(editing ? {} : { values: ['draft', 'active'] }) } : {}),
  });
  return { ...m, actions: m.actions.filter((a) => !isAsk(m, a)), form: m.form && { ...m.form, fields: m.form.fields.map(field) } };
}

/** Chữ gõ ở ô tiền ⇒ chuỗi thập phân chuẩn, chỉ với lệnh thêm / sửa của màn. Ô không đọc được đã bị form chặn. */
export function moneyInput(m: ScreenMeta | null | undefined, action: string, input: Record<string, unknown>): Record<string, unknown> {
  if (!m?.form || !m.actions.some((a) => a.id === action && (a.verb === 'create' || a.verb === 'update'))) return input;
  const typed = m.form.fields.filter((f) => f.kind === 'money' && typeof input[f.name] === 'string');
  return typed.length ? { ...input, ...Object.fromEntries(typed.map((f) => [f.name, readAmount(input[f.name] as string, scaleOf(f)) ?? input[f.name]])) } : input;
}
