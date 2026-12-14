# Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
# [2026-12-02 12:05 AM Johnny Chu - Chu Hoàng Anh] P1-6 — ảnh API open-kiot: cài đúng pnpm-lock (gói lõi tgz v0.7.7), chạy bằng tsx.
#   Nợ: biên dịch ra JS trước khi chạy (NO-CHUAN-NEN N-6). Cùng ảnh dùng cho job db-migrate (lệnh khác).
FROM node:22-alpine
WORKDIR /app
RUN corepack enable pnpm
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json opensilk.lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/retail-kernel/package.json packages/retail-kernel/
COPY modules/quay/package.json modules/quay/
# [2026-12-14 08:42 PM Johnny Chu - Chu Hoàng Anh] CLL-06 — thiếu package.json của ban-hang thì pnpm không cài phụ thuộc cho module này ⇒ API trong ảnh dừng ngay: ERR_MODULE_NOT_FOUND @bizcity/platform.
COPY modules/ban-hang/package.json modules/ban-hang/
RUN pnpm install --frozen-lockfile --filter "@open-kiot/api..."
COPY apps/api apps/api
COPY packages packages
COPY modules modules
COPY db db
COPY bizcity.app.json ./
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8130
EXPOSE 8130
USER node
CMD ["pnpm", "--filter", "@open-kiot/api", "run", "start"]
