# Copyright (c) 2026 Johnny Chu (Chu Hoàng Anh) / BizCity. GPL-2.0-or-later. See LICENSE.
# [2026-12-02 12:05 AM Johnny Chu - Chu Hoàng Anh] P1-6 — ảnh API open-kiot: cài đúng pnpm-lock. Cùng ảnh dùng cho job db-migrate (lệnh khác).
# [2026-12-15 01:42 PM Johnny Chu - Chu Hoàng Anh] P1-6b — hai tầng: tầng build cài đủ phụ thuộc rồi biên dịch retail-kernel, module và API ra JS;
#   tầng chạy chỉ cài phụ thuộc production (không typescript, không tsx) và chạy `node --conditions=kiot-dist` (gói nội bộ trỏ về dist/). Trả nợ N-6.
FROM node:22-alpine AS build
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
RUN pnpm --filter "@open-kiot/api..." run build

FROM node:22-alpine
WORKDIR /app
RUN corepack enable pnpm
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml opensilk.lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/retail-kernel/package.json packages/retail-kernel/
COPY modules/quay/package.json modules/quay/
COPY modules/ban-hang/package.json modules/ban-hang/
RUN pnpm install --frozen-lockfile --prod --filter "@open-kiot/api..." && pnpm store prune
COPY --from=build /app/apps/api/dist apps/api/dist
COPY --from=build /app/packages/retail-kernel/dist packages/retail-kernel/dist
COPY --from=build /app/modules/quay/dist modules/quay/dist
COPY --from=build /app/modules/ban-hang/dist modules/ban-hang/dist
COPY modules/bizcity.module.json modules/
COPY db db
COPY bizcity.app.json bizcity.authz.json ./
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8130
EXPOSE 8130
USER node
WORKDIR /app/apps/api
CMD ["node", "--conditions=kiot-dist", "dist/main.js"]
