# New TR Sign Ops

หน้าเว็บติดตามงานและลูกค้าของ New TR Sign ข้อมูลอยู่ใน Google Sheet และดึงผ่าน Apps Script ต้องใช้รหัสส่วนตัวถึงจะเห็นข้อมูล

## หน้าออกแบบป้าย 3D

`sign3d/` — หน้าให้ลูกค้าออกแบบป้ายตัวอักษร วางบนรูปหน้างาน เลือกสี TOA และขอภาพเสมือนจริงทาง LINE @newtr.sign
เปิดที่ https://newrujipard.github.io/ntr-ops/sign3d/

## N7 Locker Room (โชว์รูมเสื้อ 3D ของ N7 Sportwear)

`n7-locker-room/` — โชว์รูมเสื้อ 3D ให้ลูกค้าเลือกแบบ ออกแบบเสื้อเอง ดูราคา บันทึกรูปสรุปแบบ และส่งแบบให้แอดมินทาง LINE ของ N7
เปิดที่ https://newrujipard.github.io/ntr-ops/n7-locker-room/
ซอร์สสำหรับแก้ไขอยู่ในเครื่องคุณนิว: `NEW TR/N7 UNIFORM/web-3d/src/` (`src.html` + `build.py`)

## Kashima Camp เม.ย. 2027 (dashboard แคมป์)

`kashima/` — dashboard แคมป์ Kashima: ผู้สมัคร การจ่ายเงิน ประวัติ ตั๋ว ชุด การเงิน 2 บัญชี และต้นทุน ข้อมูลอยู่ใน Google Sheet ของ newtr.sport7 ดึงและบันทึกผ่าน Apps Script ต้องใช้รหัสผ่านถึงจะเห็นข้อมูล (หน้าเว็บนี้ไม่มีข้อมูลผู้สมัครฝังอยู่)
เปิดที่ https://newrujipard.github.io/ntr-ops/kashima/
