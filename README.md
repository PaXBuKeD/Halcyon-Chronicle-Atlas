# Halcyon Atlas

แผนที่โลก Telluria และ The Thundermere Reach สำหรับผู้เล่น The Halcyon Chronicles ไม่มีขั้นตอน build เปิด GitHub Pages จาก main / (root) ได้เลย

- `data/places.js` ชื่อ คำอธิบาย และลิงก์จาก Notion (ฐานข้อมูลเมืองและสถานที่, ดินแดนและอารยธรรม) พิกัดจากไฟล์ .map ของ Azgaar
- `img/world`, `img/reach` ภาพพื้นหลังจาก Azgaar สไตล์ light ชื่อไฟล์ = `พิกเซลต่อหน่วย_คอลัมน์_แถว.webp` พื้นที่ 1600×900 หน่วยต่อแผนที่
- เปลี่ยนภาพพื้นหลัง: ใช้ภาพกรอบเดิม สัดส่วน 16:9 ตัดเป็นช่องตาม `levels` ใน `js/app.js` หมุดไม่เลื่อน
- ลิงก์ตรงถึงสถานที่: `#automarath`, `#the-cradle`, `#reach`
- `vendor/` Leaflet 1.9.4 (BSD-2-Clause)

## แก้ข้อมูล
- เว็บ: https://paxbuked.github.io/Halcyon-Chronicle-Atlas/ (push ขึ้น main = ขึ้นเว็บเอง) แก้ไฟล์แล้วเพิ่มเลข `?v=` ใน `index.html`
- สถานที่อัปเดตจาก Notion เอง ข้อมูลดินแดนยังไม่สด: แก้ `tools/regions.tsv` แล้วรัน `python3 build_data.py` ในโฟลเดอร์ `tools` (`places1.tsv`, `places2.tsv` คือสำเนาสำรองตอนดึงข้อมูลสดไม่ได้)
- `tools/*.json` คือพิกัดที่ดึงจากไฟล์ .map ของ Azgaar (โลก 12-11-20-24, ภูมิภาค 12-16-17-19)
- `tools/render.py` ถ่ายภาพพื้นหลังใหม่ ต้องรัน Azgaar's Fantasy Map Generator ในเครื่องก่อน

## ข้อมูลสดและการแก้โดย DM
- ตอนเปิดหน้า เว็บวาดจาก `data/places.js` ก่อน แล้วดึงข้อมูลล่าสุดของฐานข้อมูล "เมืองและสถานที่" ใน Notion ผ่าน Worker ของ halcyon-desk (`worker/atlas.js`) มาทับ ถ้าดึงไม่ได้จะใช้สำเนาใน `places.js`
- DM (role Halcyon DM) เข้าสู่ระบบด้วย Discord แล้วเพิ่มหรือแก้สถานที่ได้ ข้อมูลลง Notion ส่วนโน้ตของ DM มาจากสมุดบันทึก DM ใน halcyon-dmtools (D1 ตาราง `codex_`) และประวัติการแก้อยู่ใน `atlas_log`
- ช่อง "แผนที่โลก" และ "แผนที่ภูมิภาค" ใน Notion เก็บพิกัด `x, y` / ว่าง = ใช้พิกัดใน `places.js` / `-` = ไม่มีหมุด
- 26 หมุดที่มีแค่ในไฟล์แผนที่จับคู่กับ Notion ด้วยชื่ออังกฤษ ถ้าเปลี่ยนชื่อแถวใน Notion จะขึ้นสองที่
