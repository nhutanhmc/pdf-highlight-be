// index.js
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { findTextInPdf } = require('./services/pdfService');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Cấu hình Multer lưu file tạm trên RAM (Buffer) thay vì ghi ra ổ cứng
const upload = multer({ storage: multer.memoryStorage() });

// API Endpoint: Nhận File PDF và Text Query
app.post('/api/find-related', upload.single('pdfFile'), async (req, res) => {
    try {
        const { query } = req.body;
        const fileBuffer = req.file?.buffer;

        if (!query || !fileBuffer) {
            return res.status(400).json({ 
                error: "Thiếu dữ liệu! Cần cung cấp text query và file PDF." 
            });
        }

        // Đẩy xuống tầng Service để xử lý logic PDF
        const results = await findTextInPdf(fileBuffer, query);
        
        // Trả kết quả chuẩn JSON cho Frontend
        return res.status(200).json({ results });

    } catch (error) {
        console.error("Lỗi Server:", error);
        return res.status(500).json({ error: "Lỗi xử lý PDF nội bộ." });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Backend Express đang chạy tại http://localhost:${PORT}`);
});