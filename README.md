# New TR Sign Ops

หน้าเว็บติดตามงานและลูกค้าของ New TR Sign ข้อมูลอยู่ใน Google Sheet และดึงผ่าน Apps Script ต้องใช้รหัสส่วนตัวถึงจะเห็นข้อมูล

## หน้าออกแบบป้าย 3D

`sign3d/` — หน้าให้ลูกค้าออกแบบป้ายตัวอักษร วางบนรูปหน้างาน เลือกสี TOA และขอภาพเสมือนจริงทาง LINE @newtr.sign
เปิดที่ https://newrujipard.github.io/ntr-ops/sign3d/

## N7 Locker Room (ย้ายแล้ว)

ย้ายไป repo `newrujipard/n7-locker-room` แล้ว (7 ธ.ค. 2026) เปิดที่ https://n7sportwear.com/
โฟลเดอร์ `n7-locker-room/` ที่นี่เหลือแค่หน้าพาไปลิงก์ใหม่ (ลิงก์เดิมที่เคยแชร์ยังใช้ได้ รวมถึง `?admin=` และ `admin/`)

## Kashima Camp เม.ย. 2027 (dashboard แคมป์)

`kashima/` — dashboard แคมป์ Kashima: ผู้สมัคร การจ่ายเงิน ประวัติ ตั๋ว ชุด การเงิน 2 บัญชี และต้นทุน ข้อมูลอยู่ใน Google Sheet ของ newtr.sport7 ดึงและบันทึกผ่าน Apps Script ต้องใช้รหัสผ่านถึงจะเห็นข้อมูล (หน้าเว็บนี้ไม่มีข้อมูลผู้สมัครฝังอยู่)
เปิดที่ https://newrujipard.github.io/ntr-ops/kashima/

## DayOps ระบบขาย-ซื้อ-สต็อก (เทมเพลตเดโม)

`dayops-stock/` — ต้นแบบระบบร้านซื้อมาขายไปของ DayOps: ใบกำกับภาษี ใบส่งของ ใบลดหนี้ รับของเข้า สต็อก ลูกหนี้ รายงานภาษีขาย/ซื้อ/สินค้าและวัตถุดิบ ถ่ายรูปเอกสารให้ AI กรอก และเปิด-ปิดฟีเจอร์ได้ ข้อมูลเป็นของจำลองทั้งหมด (เก็บในเบราว์เซอร์) หลังบ้านใช้จริงอยู่ใน `dayops-stock/Code.gs`
เปิดที่ https://newrujipard.github.io/ntr-ops/dayops-stock/
