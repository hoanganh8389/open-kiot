# Migration của open-kiot

<!-- [2026-12-01 10:05 PM Johnny Chu - Chu Hoàng Anh] P1-2 — dải số 02xx (lõi 00xx, open-cake 01xx, @bizcity/catalog 09xx); chạy SAU lõi theo tên tệp (L-06). -->

- Tên tệp `02NN_kiot_<mo-ta>.sql`, chỉ thêm, không sửa tệp đã áp.
- Mọi bảng có `tenant_id` phải `ENABLE` + `FORCE ROW LEVEL SECURITY` + policy `bizcity_tenant_visible(tenant_id)`.
- Bảng sổ (bán, chuyển động kho) chỉ thêm: trigger chặn UPDATE / DELETE.
- Thứ tự áp: lõi `00xx` → Kiot `02xx` → gói `@bizcity/catalog` `09xx`. Bảng Kiot tham chiếu hàng bằng `item_id` (text ULID), **không** khoá ngoại sang bảng catalog (bản sao / ràng buộc muộn, SPINE R-SPINE-9).
- Số kế tiếp: `node tools/so-migration.mjs <ten-ngan>`.
