// Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
// @bizcity-layer web
// [2027-01-02 05:26 PM Johnny Chu - Chu Hoàng Anh] GIA-GO-TAY, MAT-HANG-SUA, MAT-HANG-HOI — form khung quản trị: ô tiền đọc kiểu Việt Nam, danh mục của lõi mở đúng ô sửa được, đổi mã / trạng thái phải hỏi giá trị.
import { describe, expect, it } from 'vitest';
import { validateForm, type ScreenMeta } from '@bizcity/web-shell/model';
import { adminMeta, asksOf, moneyInput, nextStatuses } from '../src/model/admin-form';

const act = (entity: string, verb: string) => ({ verb, id: `${entity}.${verb}`, label: verb, effect: 'write', permission: 'x' });
const meta = (entity: string, cls: string, fields: object[], verbs: string[]) => ({ key: entity, entity, class: cls, label: 'X', views: ['list', 'form', 'detail'], list: null, form: { fields }, detail: { action: `${entity}.get`, activities: false }, actions: verbs.map((v) => act(entity, v)), bulk: [], import: null, export: null }) as unknown as ScreenMeta;
const gia = meta('kiot.gia', 'record', [{ name: 'unit', kind: 'text', label: 'ĐVT', required: true }, { name: 'gia', kind: 'money', label: 'Giá', required: true, min: 0, scale: 4 }], ['create', 'update']);
const locked = (name: string, kind = 'text') => ({ name, kind, label: name, required: false, readOnly: true });
const item = (verbs: string[]) => meta('catalog.item', 'master', [locked('code', 'code'), locked('name'), locked('uom'), { ...locked('status', 'enum'), values: ['draft', 'active', 'retired'] }, locked('version', 'number'), { ...locked('brand_id'), masked: true }], verbs);
const open = (m: ScreenMeta) => m.form!.fields.filter((f) => !f.readOnly).map((f) => f.name);

describe('GIA-GO-TAY ô tiền của form quản trị', () => {
  const fields = adminMeta(gia, true).form!.fields, check = (v: unknown) => validateForm(fields, { unit: 'Lon', gia: v }).gia ?? null;
  it('55.000 lưu thành 55000, không phải 55', () => {
    expect(['55.000', '1.250.000', '55000', '55,5', 55000, 12.345].map(check)).toEqual([null, null, null, null, null, null]);
    expect(['55.000', '1.250.000', '55000', '55,5', 12.345].map((v) => moneyInput(gia, 'kiot.gia.create', { unit: '1.000', gia: v }))).toEqual(['55000', '1250000', '55000', '55.5', 12.345].map((v) => ({ unit: '1.000', gia: v })));
  });
  it('gõ mơ hồ thì báo cách gõ, không gửi', () => {
    for (const v of ['55,000', '12.34.56', '55k', '-5']) expect(check(v), v).toMatch(/Giá/);
    expect(check('55,000')).toContain('55.000');
  });
  it('chỉ đổi số ở lệnh thêm, sửa của chính màn đó', () => {
    expect(moneyInput(gia, 'kiot.gia.list', { gia: '55.000' })).toEqual({ gia: '55.000' });
  });
});

describe('MAT-HANG-SUA danh mục của lõi', () => {
  it('có quyền ghi thì thêm, sửa được đúng các ô mà lệnh nhận', () => {
    const m = item(['create', 'update', 'recode', 'status']);
    expect(open(adminMeta(m, false))).toEqual(['code', 'name', 'uom', 'status']);
    expect(open(adminMeta(m, true))).toEqual(['name', 'uom']);
    expect(adminMeta(m, false).form!.fields.find((f) => f.name === 'status')!.values).toEqual(['draft', 'active']);
  });
  it('không có quyền ghi (máy chủ không trả nút) thì vẫn khoá; màn khác không đổi', () => {
    expect(open(adminMeta(item([]), false))).toEqual([]);
    expect(open(adminMeta(meta('kiot.x', 'record', [locked('a')], ['create']), false))).toEqual([]);
  });
});

describe('MAT-HANG-HOI đổi mã và đổi trạng thái', () => {
  it('hai nút rời khỏi danh sách nút chạy thẳng, thành nút có hỏi giá trị', () => {
    const m = item(['create', 'update', 'recode', 'status']);
    expect(adminMeta(m, true).actions.map((a) => a.verb)).toEqual(['create', 'update']);
    expect(asksOf(m).map((a) => a.verb)).toEqual(['recode', 'status']);
    expect(asksOf(gia)).toEqual([]);
  });
  it('chỉ mời trạng thái đi tiếp được', () => {
    expect(['draft', 'active', 'retired'].map(nextStatuses)).toEqual([['active', 'retired'], ['retired'], []]);
  });
});
