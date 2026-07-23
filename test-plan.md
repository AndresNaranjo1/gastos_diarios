# Test Plan — Gastos Diarios (localhost:5173)

Today: Thu 2026-07-23. Week = Mon 2026-07-20 – Sun 2026-07-26.

## 1. Initial load
- Open http://localhost:5173 (clear localStorage first).
- PASS: header "Mis gastos"; form fields Monto, Descripción, category select, date input; tabs Hoy/Esta semana/Este mes; total card shows "$ 0"; empty-list message visible.

## 2. Add expense today
- Monto 25000, Descripción "Almuerzo", categoría Comida, fecha today; submit.
- PASS: list shows "Almuerzo" with "$ 25.000" (es-CO COP), total "$ 25.000", category bar for Comida appears.

## 3. Add expense earlier this week (2026-07-20)
- Monto 12000, "Taxi", categoría Transporte, fecha 2026-07-20.
- PASS: "Hoy" tab shows only Almuerzo, total $ 25.000; "Esta semana" and "Este mes" show both, total $ 37.000 with two category bars.

## 4. Delete
- On "Esta semana", click ✕ on "Taxi".
- PASS: Taxi removed, total back to $ 25.000.

## 5. Persistence
- Reload page.
- PASS: Almuerzo still listed, total $ 25.000.
