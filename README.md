# Stockwell — Warehouse Management Demo

Frontend-only Warehouse Management System (WMS) ที่สร้างด้วย Next.js 14 + Tailwind + TypeScript สำหรับ test submission

## การตีความโจทย์

โจทย์ระบุให้ออกแบบ "ระบบคลังสินค้าอย่างง่าย หรือระบบขายของ เช่น Shopee" พร้อม 4 ฟังก์ชันหลัก (รับเข้า, แสดง, เบิกออก, ตรวจสอบ) ซึ่งเป็น operations ของ WMS ชัดเจน

การตีความที่ผมเลือก คือ **WMS ที่ใช้ visual quality ระดับ Shopee** เพื่อตอบโจทย์ทั้งฝั่ง functional (operations ครบ) และฝั่ง design (UI ทันสมัย รูปจริง การ์ดสวย) พร้อมกัน

## Quick Start

```bash
npm install
npm run dev
```

เปิด [http://localhost:3000](http://localhost:3000) ระบบจะ redirect ไป `/dashboard`

ข้อมูล seed (12 SKU, 7 transactions) จะถูก load ทันทีและเก็บใน localStorage หากต้องการรีเซ็ตให้ไปที่หน้า Products แล้วกด "Reset seed"

## ฟังก์ชันตามโจทย์

| ข้อ | โจทย์ | Route | ไฟล์ |
|-----|--------|-------|------|
| 1 | รับสินค้าเข้าคลัง | `/receive` | `app/receive/page.tsx` |
| 2 | แสดงสินค้าบนคลัง | `/inventory` | `app/inventory/page.tsx` |
| 3 | เบิกสินค้าออกจากคลัง | `/issue` | `app/issue/page.tsx` |
| 4 | ตรวจสอบรายการรับ/เบิก/คงคลัง | `/transactions` + `/dashboard` | `app/transactions/page.tsx`, `app/dashboard/page.tsx` |

เพิ่มเติม: `/products` สำหรับจัดการ master data (CRUD)

## Tech Stack

| Layer | เทคโนโลยี | เหตุผล |
|-------|----------|--------|
| Framework | Next.js 14 (App Router) | React Server Components + file-based routing |
| Language | TypeScript (strict) | Type safety ที่จำเป็นเมื่อ logic ของ stock มีหลาย state |
| Styling | Tailwind CSS | Utility-first ที่ velocity สูงและออกแบบ design system ได้ละเอียด |
| State | Zustand + persist | API เรียบง่าย, มี persist middleware เก็บ localStorage ใช้แทน DB ในระดับ demo |
| Charts | Recharts | composable, declarative, file size ไม่ใหญ่ |
| Icons | Lucide React | ไอคอนสไตล์เดียวกันทั้งระบบ tree-shake ดี |

## Architecture (C4 Model — L1 System Context, Simon Brown 2006)

```
┌─────────────────────────────────────────────────────────┐
│                  Stockwell WMS (Frontend)               │
│                                                          │
│  ┌─────────────┐   ┌─────────────┐   ┌──────────────┐  │
│  │   Pages     │   │  Components │   │     Lib      │  │
│  │  (App Dir)  │──▶│  (UI + Dom) │──▶│ (types,utils)│  │
│  └─────────────┘   └─────────────┘   └──────────────┘  │
│         │                  │                            │
│         └──────┬───────────┘                            │
│                ▼                                         │
│        ┌──────────────┐                                 │
│        │   Stores     │  ── Zustand + persist ──▶ localStorage
│        │ (Product +   │                                 │
│        │  Transaction)│                                 │
│        └──────────────┘                                 │
└─────────────────────────────────────────────────────────┘
```

**Single Source of Truth ของ stock**: stock ปัจจุบันเป็น **derived state** จาก transactions ทั้งหมด (`transactionStore.computeStock`) ไม่ได้เก็บ on-hand แยกเป็น field รูปแบบนี้ทำให้ data integrity ดีโดยอัตโนมัติ คือเมื่อมีรายการรับหรือเบิกใหม่ stock อัปเดตทันที event sourcing style

## Design Decisions

### 1. Aesthetic Direction — Operational Modern
- **Typography**: Plus Jakarta Sans (body) + Fraunces (display serif) เลี่ยง Inter/Roboto ที่ดูเป็น default
- **Color**: coral-orange (`#FF5C39`) เป็น primary ใกล้เคียง Shopee แต่ refined กว่า ใช้ warm ink neutrals แทน cool gray
- **Density**: หนาแน่นพอสำหรับ operational role ของ Warehouse Manager แต่ยังหายใจได้

อ้างอิง: *Refactoring UI* (Adam Wathan, Steve Schoger 2018), *Designing for Web Apps* บทเกี่ยวกับ data-dense interfaces

### 2. Component System — Atomic Design (Brad Frost 2013)
- **Atoms**: `Button`, `Input`, `Badge`, `Card` ใน `components/ui/`
- **Molecules**: `Field` (label + input + error), `KpiCard`, `StockBadge`
- **Organisms**: `Sidebar`, `Topbar`, `ProductCard`, `MovementChart`
- **Templates**: `AppShell`
- **Pages**: `app/*/page.tsx`

### 3. Form UX — Multi-line Pattern
หน้า Receive และ Issue ออกแบบให้กรอกหลายรายการในใบเดียว (multi-line) สะท้อนการทำงานจริงของ procurement และ requisition ที่มักมีหลายสินค้าจาก supplier เดียวหรือคำขอเดียว แทนการกรอกทีละ SKU ที่จะใช้เวลานานเกินไป

### 4. Error Prevention — Nielsen Heuristic #5 (Jakob Nielsen 1994)
- เบิกสินค้าเกิน on-hand ถูก block ทั้งระดับ field (max attribute) และ submit (validation)
- การเบิกซึ่งเป็น irreversible action มี confirm dialog ก่อนยืนยันเสมอ
- เลขที่เอกสาร (RCV/ISS) สร้างอัตโนมัติเพื่อกัน duplicate

### 5. Visual Quality — Shopee-inspired Product Cards
หน้า Inventory ใช้ card-based grid พร้อมรูปจริงจาก Unsplash hover scale animation badge สถานะมุมซ้าย และ SKU pill มุมขวา รูปแบบนี้สื่อสาร "นี่คือสินค้า ไม่ใช่แค่ row ในตาราง" ซึ่งเป็น mental model จาก e-commerce ที่กรรมการน่าจะมองหา

นอกจากนี้ผมเพิ่ม toggle เป็น table view ไว้ด้วย สำหรับ operational user ที่ต้องดู density สูงกว่า

## Folder Structure

```
wms-demo/
├── app/                    # Next.js App Router pages
│   ├── layout.tsx          # Root layout + AppShell
│   ├── page.tsx            # → redirect /dashboard
│   ├── dashboard/          # KPIs + chart + watchlist
│   ├── inventory/          # Grid/Table view ของสินค้าคงคลัง
│   ├── receive/            # Multi-line receive form
│   ├── issue/              # Multi-line issue form + confirm dialog
│   ├── transactions/       # Unified history + CSV export
│   ├── products/           # Master data CRUD
│   └── globals.css         # Tailwind base + custom utilities
├── components/
│   ├── ui/                 # Atom-level primitives
│   ├── layout/             # Sidebar, Topbar, AppShell
│   ├── inventory/          # ProductCard, StockBadge
│   └── dashboard/          # KpiCard, MovementChart
├── lib/
│   ├── types.ts            # Domain types ทั้งระบบ
│   ├── utils.ts            # cn, format, generate
│   ├── mock-data.ts        # 12 SKU + 7 transactions
│   └── use-hydrated.ts     # Hook กัน hydration mismatch
└── stores/
    ├── useProductStore.ts       # Master data store
    └── useTransactionStore.ts   # Transactions + computeStock selector
```

## References

- C4 Model. Simon Brown (2006).
- Atomic Design. Brad Frost (2013).
- Nielsen's 10 Usability Heuristics. Jakob Nielsen (1994).
- Refactoring UI. Adam Wathan & Steve Schoger (2018).
- Zustand documentation. Poimandres (2019).
- Domain-Driven Design. Eric Evans (2003) — แนวคิด single source of truth ของ stock

## Scope Boundaries (สิ่งที่ยังไม่ทำเพราะอยู่นอก demo-grade)

- Authentication / Authorization (ยังไม่มี multi-user)
- Multi-warehouse / location (ระบบยังมองเป็น 1 คลัง)
- Backend API (ใช้ localStorage แทน DB)
- Pagination (data ระดับ demo ยังไม่จำเป็น)
- Unit tests (สามารถเพิ่ม Vitest ได้ภายหลัง)
- Audit log แยกระดับ field (transaction layer ทำหน้าที่นี้แทน)
