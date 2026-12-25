# Halcyon Atlas

แผนที่โลก Telluria และ The Thundermere Reach สำหรับผู้เล่น The Halcyon Chronicles ไม่มีขั้นตอน build เปิด GitHub Pages จาก main / (root) ได้เลย

- `data/places.js` ชื่อ คำอธิบาย และลิงก์จาก Notion (ฐานข้อมูลเมืองและสถานที่, ดินแดนและอารยธรรม) พิกัดจากไฟล์ .map ของ Azgaar
- `img/world`, `img/reach` ภาพพื้นหลังจาก Azgaar สไตล์ light ชื่อไฟล์ = `พิกเซลต่อหน่วย_คอลัมน์_แถว.webp` พื้นที่ 1600×900 หน่วยต่อแผนที่
- เปลี่ยนภาพพื้นหลัง: ใช้ภาพกรอบเดิม สัดส่วน 16:9 ตัดเป็นช่องตาม `levels` ใน `js/app.js` หมุดไม่เลื่อน
- ลิงก์ตรงถึงสถานที่: `#automarath`, `#the-cradle`, `#reach`
- `vendor/` Leaflet 1.9.4 (BSD-2-Clause)

## แก้ข้อมูล
- เว็บ: https://paxbuked.github.io/Halcyon-Chronicle-Atlas/ (push ขึ้น main = ขึ้นเว็บเอง) แก้ไฟล์แล้วเพิ่มเลข `?v=` ใน `index.html`
- ชื่อหรือคำอธิบายเปลี่ยนใน Notion: แก้ `tools/places1.tsv`, `tools/places2.tsv` หรือ `tools/regions.tsv` แล้วรัน `python3 build_data.py` ในโฟลเดอร์ `tools`
- `tools/*.json` คือพิกัดที่ดึงจากไฟล์ .map ของ Azgaar (โลก 12-11-20-24, ภูมิภาค 12-16-17-19)
- `tools/render.py` ถ่ายภาพพื้นหลังใหม่ ต้องรัน Azgaar's Fantasy Map Generator ในเครื่องก่อน
